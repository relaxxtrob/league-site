import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { SEASON } from "./config";
import type { Picks } from "./bracket";

// Storage for the few things Sleeper doesn't know: PINs, bracket picks, award votes, settings.
// Production uses Supabase (tables in supabase/schema.sql). Local dev without Supabase keys
// falls back to a JSON file in .local-db/ so the site can be tried out on any computer.

export type ManagerRow = { user_id: string; pin_hash: string | null; failed_attempts: number; locked_until: string | null };
export type PickRow = { user_id: string; picks: Picks; tiebreaker: number | null; updated_at: string };
export type VoteRow = { user_id: string; category: string; nominee_id: string };

interface Store {
  getManager(userId: string): Promise<ManagerRow | null>;
  listManagers(): Promise<ManagerRow[]>;
  upsertManager(row: ManagerRow): Promise<void>;
  getPicks(userId: string): Promise<PickRow | null>;
  allPicks(): Promise<PickRow[]>;
  savePicks(userId: string, picks: Picks, tiebreaker: number | null): Promise<void>;
  deletePicks(userId: string): Promise<void>;
  votesBy(userId: string): Promise<VoteRow[]>;
  allVotes(): Promise<VoteRow[]>;
  saveVotes(userId: string, votes: { category: string; nominee_id: string }[]): Promise<void>;
  getSetting(key: string): Promise<string | null>;
  setSetting(key: string, value: string): Promise<void>;
}

// ---------- Supabase ----------
class SupabaseStore implements Store {
  constructor(private db: SupabaseClient) {}
  private check<T>(r: { data: T; error: { message: string } | null }): T {
    if (r.error) throw new Error("Database error: " + r.error.message);
    return r.data;
  }
  async getManager(userId: string) {
    return this.check(await this.db.from("managers").select("*").eq("user_id", userId).maybeSingle()) as ManagerRow | null;
  }
  async listManagers() {
    return (this.check(await this.db.from("managers").select("*")) ?? []) as ManagerRow[];
  }
  async upsertManager(row: ManagerRow) {
    this.check(await this.db.from("managers").upsert(row));
  }
  async getPicks(userId: string) {
    return this.check(
      await this.db.from("bracket_picks").select("user_id,picks,tiebreaker,updated_at").eq("season", SEASON).eq("user_id", userId).maybeSingle(),
    ) as PickRow | null;
  }
  async allPicks() {
    return (this.check(await this.db.from("bracket_picks").select("user_id,picks,tiebreaker,updated_at").eq("season", SEASON)) ?? []) as PickRow[];
  }
  async savePicks(userId: string, picks: Picks, tiebreaker: number | null) {
    this.check(
      await this.db.from("bracket_picks").upsert({ season: SEASON, user_id: userId, picks, tiebreaker, updated_at: new Date().toISOString() }),
    );
  }
  async deletePicks(userId: string) {
    this.check(await this.db.from("bracket_picks").delete().eq("season", SEASON).eq("user_id", userId));
  }
  async votesBy(userId: string) {
    return (this.check(await this.db.from("award_votes").select("user_id,category,nominee_id").eq("season", SEASON).eq("user_id", userId)) ?? []) as VoteRow[];
  }
  async allVotes() {
    return (this.check(await this.db.from("award_votes").select("user_id,category,nominee_id").eq("season", SEASON)) ?? []) as VoteRow[];
  }
  async saveVotes(userId: string, votes: { category: string; nominee_id: string }[]) {
    if (!votes.length) return;
    const now = new Date().toISOString();
    this.check(await this.db.from("award_votes").upsert(votes.map((v) => ({ season: SEASON, user_id: userId, ...v, updated_at: now }))));
  }
  async getSetting(key: string) {
    const row = this.check(await this.db.from("settings").select("value").eq("key", `${SEASON}:${key}`).maybeSingle()) as { value: string } | null;
    return row?.value ?? null;
  }
  async setSetting(key: string, value: string) {
    this.check(await this.db.from("settings").upsert({ key: `${SEASON}:${key}`, value }));
  }
}

// ---------- Local JSON file (dev only) ----------
type FileData = {
  managers: ManagerRow[];
  picks: PickRow[];
  votes: VoteRow[];
  settings: Record<string, string>;
};
const FILE = path.join(process.cwd(), ".local-db", "db.json");
class FileStore implements Store {
  private async load(): Promise<FileData> {
    try {
      return JSON.parse(await readFile(FILE, "utf8"));
    } catch {
      return { managers: [], picks: [], votes: [], settings: {} };
    }
  }
  private async save(d: FileData) {
    await mkdir(path.dirname(FILE), { recursive: true });
    await writeFile(FILE, JSON.stringify(d, null, 2));
  }
  async getManager(userId: string) {
    return (await this.load()).managers.find((m) => m.user_id === userId) ?? null;
  }
  async listManagers() {
    return (await this.load()).managers;
  }
  async upsertManager(row: ManagerRow) {
    const d = await this.load();
    d.managers = [...d.managers.filter((m) => m.user_id !== row.user_id), row];
    await this.save(d);
  }
  async getPicks(userId: string) {
    return (await this.load()).picks.find((p) => p.user_id === userId) ?? null;
  }
  async allPicks() {
    return (await this.load()).picks;
  }
  async savePicks(userId: string, picks: Picks, tiebreaker: number | null) {
    const d = await this.load();
    d.picks = [...d.picks.filter((p) => p.user_id !== userId), { user_id: userId, picks, tiebreaker, updated_at: new Date().toISOString() }];
    await this.save(d);
  }
  async deletePicks(userId: string) {
    const d = await this.load();
    d.picks = d.picks.filter((p) => p.user_id !== userId);
    await this.save(d);
  }
  async votesBy(userId: string) {
    return (await this.load()).votes.filter((v) => v.user_id === userId);
  }
  async allVotes() {
    return (await this.load()).votes;
  }
  async saveVotes(userId: string, votes: { category: string; nominee_id: string }[]) {
    const d = await this.load();
    const cats = new Set(votes.map((v) => v.category));
    d.votes = [...d.votes.filter((v) => !(v.user_id === userId && cats.has(v.category))), ...votes.map((v) => ({ user_id: userId, ...v }))];
    await this.save(d);
  }
  async getSetting(key: string) {
    return (await this.load()).settings[key] ?? null;
  }
  async setSetting(key: string, value: string) {
    const d = await this.load();
    d.settings[key] = value;
    await this.save(d);
  }
}

let store: Store | null = null;
export function db(): Store {
  if (store) return store;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    store = new SupabaseStore(createClient(url, key, { auth: { persistSession: false } }));
  } else if (process.env.NODE_ENV !== "production" || process.env.LOCAL_DB === "1") {
    store = new FileStore();
  } else {
    throw new Error("Database not set up: add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in Vercel's environment variables.");
  }
  return store;
}
