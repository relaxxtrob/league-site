"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { AWARD_CATEGORIES } from "@/lib/config";
import { db } from "@/lib/db";
import {
  checkAdminPassword, checkPin, currentUserId, endAdminSession, endSession,
  hashPin, isAdmin, newPin, startAdminSession, startSession,
} from "@/lib/auth";
import { getLeagueData, managersFrom } from "@/lib/league";
import { getWinnersBracket } from "@/lib/sleeper";
import { challengeGames, cleanPicks, type Picks } from "@/lib/bracket";
import { awardsStatus, picksState } from "@/lib/state";

export type FormState = { ok?: boolean; error?: string; message?: string; pins?: { name: string; pin: string; link: string }[] };

async function leagueManagers() {
  const { teams } = await getLeagueData();
  return managersFrom(teams);
}

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "/";
  return s.startsWith("/") && !s.startsWith("//") ? s : "/";
};

// ---------- Manager login ----------
export async function login(_: FormState, form: FormData): Promise<FormState> {
  const userId = String(form.get("userId") ?? "");
  const pin = String(form.get("pin") ?? "").trim();
  if (!(await leagueManagers()).some((m) => m.userId === userId)) return { error: "Pick your name from the list." };
  const res = await checkPin(userId, pin);
  if (!res.ok) return { error: res.error };
  await startSession(userId, res.version);
  redirect(safeNext(form.get("next")));
}

export async function logout() {
  await endSession();
  redirect("/");
}

// ---------- Bracket picks ----------
export async function savePicks(_: FormState, form: FormData): Promise<FormState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Your login expired. Log in again." };
  const state = await picksState();
  if (state.locked) return { error: "Picks are locked. Good luck!" };
  if (!state.open) return { error: "Picks aren't open yet." };
  if (!(await leagueManagers()).some((m) => m.userId === userId)) return { error: "You're not in this league." };

  let raw: Picks;
  try {
    raw = JSON.parse(String(form.get("picks") ?? "{}"));
  } catch {
    return { error: "Couldn't read your picks. Refresh and try again." };
  }
  const games = challengeGames(await getWinnersBracket());
  if (!games.length) return { error: "The bracket isn't set yet." };
  const picks = cleanPicks(games, raw);

  const tbRaw = String(form.get("tiebreaker") ?? "").trim();
  let tiebreaker: number | null = null;
  if (tbRaw) {
    tiebreaker = Number(tbRaw);
    if (!Number.isInteger(tiebreaker) || tiebreaker < 0 || tiebreaker > 600) return { error: "Tiebreaker should be a whole number like 245." };
  }
  await db().savePicks(userId, picks, tiebreaker);
  revalidatePath("/");
  const missing = games.length - Object.keys(picks).length;
  return {
    ok: true,
    message: missing || tiebreaker == null
      ? `Saved. You still have ${missing ? `${missing} game${missing > 1 ? "s" : ""}` : ""}${missing && tiebreaker == null ? " and " : ""}${tiebreaker == null ? "the tiebreaker" : ""} left.`
      : "Saved! Your bracket is complete. You can change it until picks lock.",
  };
}

// ---------- Award votes ----------
export async function saveVotes(_: FormState, form: FormData): Promise<FormState> {
  const userId = await currentUserId();
  if (!userId) return { error: "Your login expired. Log in again." };
  if ((await awardsStatus()) !== "open") return { error: "Voting is closed." };
  const managers = await leagueManagers();
  if (!managers.some((m) => m.userId === userId)) return { error: "You're not in this league." };
  const valid = new Set(managers.map((m) => m.userId));
  const votes: { category: string; nominee_id: string }[] = [];
  for (const c of AWARD_CATEGORIES) {
    const v = String(form.get(c.id) ?? "");
    if (!v) continue;
    if (!valid.has(v)) return { error: "Unknown nominee." };
    if (v === userId) return { error: `Nice try. You can't vote for yourself (${c.name}).` };
    votes.push({ category: c.id, nominee_id: v });
  }
  await db().saveVotes(userId, votes);
  revalidatePath("/awards");
  return { ok: true, message: `Saved ${votes.length} of ${AWARD_CATEGORIES.length} votes. You can change them until voting closes.` };
}

// ---------- Admin ----------
export async function adminLogin(_: FormState, form: FormData): Promise<FormState> {
  const res = await checkAdminPassword(String(form.get("password") ?? ""));
  if (!res.ok) return { error: res.error };
  await startAdminSession();
  redirect("/admin");
}

export async function adminLogout() {
  await endAdminSession();
  redirect("/");
}

async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

async function requireAdmin() {
  if (!(await isAdmin())) throw new Error("Not allowed");
}

/** Makes a new PIN for one manager, or for every manager without one. Shows PINs once. */
export async function adminMakePins(_: FormState, form: FormData): Promise<FormState> {
  await requireAdmin();
  const target = String(form.get("userId") ?? "");
  const managers = await leagueManagers();
  const store = db();
  const existing = new Map((await store.listManagers()).map((m) => [m.user_id, m]));
  const who = target === "__missing__" ? managers.filter((m) => !existing.get(m.userId)?.pin_hash) : managers.filter((m) => m.userId === target);
  if (!who.length) return { message: "Everyone already has a PIN." };
  const origin = await siteOrigin();
  const pins: { name: string; pin: string; link: string }[] = [];
  for (const m of who) {
    const pin = newPin();
    await store.upsertManager({ user_id: m.userId, pin_hash: hashPin(pin), failed_attempts: 0, locked_until: null });
    pins.push({ name: m.name, pin, link: `${origin}/go/${m.userId}-${pin.replace("-", "")}` });
  }
  revalidatePath("/admin");
  return { ok: true, pins };
}

export async function adminSetSetting(form: FormData) {
  await requireAdmin();
  const key = String(form.get("key"));
  const value = String(form.get("value"));
  const allowed: Record<string, string[]> = { picks_open: ["yes", "no"], awards_status: ["auto", "closed", "open", "revealed"] };
  if (!allowed[key]?.includes(value)) throw new Error("Bad setting");
  await db().setSetting(key, value);
  revalidatePath("/", "layout");
}

export async function adminClearPicks(form: FormData) {
  await requireAdmin();
  await db().deletePicks(String(form.get("userId")));
  revalidatePath("/", "layout");
}
