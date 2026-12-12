import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";
import { db } from "./db";

// Login = pick your name + 4-digit PIN that the commissioner DMs you.
// PINs are stored only as salted scrypt hashes. Sessions are signed, httpOnly cookies.

const SESSION_COOKIE = "league_session";
const ADMIN_COOKIE = "league_admin";
const MAX_FAILS = 5;
const LOCK_MINUTES = 15;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV !== "production") return "dev-only-secret-change-me";
  throw new Error("SESSION_SECRET is missing or too short. Add a long random value in Vercel's environment variables.");
}

const sign = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

function makeToken(payload: Record<string, unknown>) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${sign(body)}`;
}

function readToken<T>(token: string | undefined): T | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString()) as T & { exp: number };
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

export function hashPin(rawPin: string): string {
  const pin = normalizeCode(rawPin) ?? rawPin;
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pin, salt, 32).toString("hex")}`;
}

function pinMatches(pin: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = scryptSync(pin, salt, 32);
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

// Login codes: 8 characters from an alphabet without look-alikes (no 0/O, 1/I/L).
// 31^8 ≈ 850 billion combinations, so guessing is hopeless even before the lockout.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function newPin(): string {
  let s = "";
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  return `${s.slice(0, 4)}-${s.slice(4)}`;
}
/** Uppercase, drop spaces and dashes. Returns null if it can't be a code. */
export function normalizeCode(raw: string): string | null {
  const c = raw.toUpperCase().replace(/[\s-]/g, "");
  return /^[2-9A-HJKMNP-Z]{8}$/.test(c) ? c : null;
}
/** The salt of a stored hash: changes every time a code is reset, so old logins stop working. */
const pinVersion = (stored: string | null | undefined) => (stored ?? "").split(":")[0].slice(0, 12);

export type LoginResult = { ok: true; version: string } | { ok: false; error: string };

export async function checkPin(userId: string, rawPin: string): Promise<LoginResult> {
  const pin = normalizeCode(rawPin) ?? "";
  const store = db();
  const row = await store.getManager(userId);
  if (!row?.pin_hash) return { ok: false, error: "You don't have a PIN yet. Ask the commissioner for one." };
  if (row.locked_until && new Date(row.locked_until) > new Date()) {
    return { ok: false, error: `Too many wrong tries. Try again in ${LOCK_MINUTES} minutes.` };
  }
  if (!pin || !pinMatches(pin, row.pin_hash)) {
    const fails = (row.failed_attempts ?? 0) + 1;
    const locked = fails >= MAX_FAILS;
    await store.upsertManager({
      ...row,
      failed_attempts: locked ? 0 : fails,
      locked_until: locked ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : row.locked_until,
    });
    return { ok: false, error: locked ? `Too many wrong tries. Locked for ${LOCK_MINUTES} minutes.` : "That code doesn't match. Check the link or code the commissioner sent you." };
  }
  if (row.failed_attempts || row.locked_until) await store.upsertManager({ ...row, failed_attempts: 0, locked_until: null });
  return { ok: true, version: pinVersion(row.pin_hash) };
}

const cookieOpts = (maxAgeSec: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: maxAgeSec,
});

export async function startSession(userId: string, version: string) {
  const days = 60;
  (await cookies()).set(SESSION_COOKIE, makeToken({ uid: userId, v: version, exp: Date.now() + days * 86400_000 }), cookieOpts(days * 86400));
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in manager's Sleeper user id, or null. A login stops working once their code is reset. */
export const currentUserId = cache(async (): Promise<string | null> => {
  const data = readToken<{ uid: string; v?: string }>((await cookies()).get(SESSION_COOKIE)?.value);
  if (!data?.uid) return null;
  const row = await db().getManager(data.uid).catch(() => null);
  if (!row?.pin_hash || pinVersion(row.pin_hash) !== data.v) return null;
  return data.uid;
});

const ADMIN_MAX_FAILS = 5;
const ADMIN_LOCK_MINUTES = 30;

/** Checks the admin password with a lockout: 5 wrong tries locks admin login for 30 minutes. */
export async function checkAdminPassword(password: string): Promise<LoginResult> {
  const store = db();
  const lockedUntil = await store.getSetting("admin_locked_until");
  if (lockedUntil && new Date(lockedUntil) > new Date()) {
    return { ok: false, error: `Too many wrong tries. Admin login is locked until ${new Date(lockedUntil).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" })} ET.` };
  }
  if (adminPasswordOk(password)) {
    await store.setSetting("admin_fails", "0");
    return { ok: true, version: "admin" };
  }
  const fails = Number((await store.getSetting("admin_fails")) ?? 0) + 1;
  if (fails >= ADMIN_MAX_FAILS) {
    await store.setSetting("admin_fails", "0");
    await store.setSetting("admin_locked_until", new Date(Date.now() + ADMIN_LOCK_MINUTES * 60_000).toISOString());
    return { ok: false, error: `Too many wrong tries. Admin login is locked for ${ADMIN_LOCK_MINUTES} minutes.` };
  }
  await store.setSetting("admin_fails", String(fails));
  return { ok: false, error: "Wrong password." };
}

function adminPasswordOk(password: string): boolean {
  const real = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV !== "production" ? "admin" : "");
  if (!real) return false;
  const a = createHmac("sha256", "cmp").update(password).digest();
  const b = createHmac("sha256", "cmp").update(real).digest();
  return timingSafeEqual(a, b);
}

export async function startAdminSession() {
  const hours = 12;
  (await cookies()).set(ADMIN_COOKIE, makeToken({ admin: true, exp: Date.now() + hours * 3600_000 }), cookieOpts(hours * 3600));
}

export async function endAdminSession() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  return !!readToken<{ admin: boolean }>((await cookies()).get(ADMIN_COOKIE)?.value)?.admin;
}
