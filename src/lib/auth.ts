import "server-only";
import { cookies } from "next/headers";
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

export function hashPin(pin: string): string {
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

export const newPin = () => String(randomInt(0, 10000)).padStart(4, "0");

export type LoginResult = { ok: true } | { ok: false; error: string };

export async function checkPin(userId: string, pin: string): Promise<LoginResult> {
  const store = db();
  const row = await store.getManager(userId);
  if (!row?.pin_hash) return { ok: false, error: "You don't have a PIN yet. Ask the commissioner for one." };
  if (row.locked_until && new Date(row.locked_until) > new Date()) {
    return { ok: false, error: `Too many wrong tries. Try again in ${LOCK_MINUTES} minutes.` };
  }
  if (!/^\d{4}$/.test(pin) || !pinMatches(pin, row.pin_hash)) {
    const fails = (row.failed_attempts ?? 0) + 1;
    const locked = fails >= MAX_FAILS;
    await store.upsertManager({
      ...row,
      failed_attempts: locked ? 0 : fails,
      locked_until: locked ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : row.locked_until,
    });
    return { ok: false, error: locked ? `Too many wrong tries. Locked for ${LOCK_MINUTES} minutes.` : "Wrong PIN." };
  }
  if (row.failed_attempts || row.locked_until) await store.upsertManager({ ...row, failed_attempts: 0, locked_until: null });
  return { ok: true };
}

const cookieOpts = (maxAgeSec: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: maxAgeSec,
});

export async function startSession(userId: string) {
  const days = 60;
  (await cookies()).set(SESSION_COOKIE, makeToken({ uid: userId, exp: Date.now() + days * 86400_000 }), cookieOpts(days * 86400));
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in manager's Sleeper user id, or null. */
export async function currentUserId(): Promise<string | null> {
  const data = readToken<{ uid: string }>((await cookies()).get(SESSION_COOKIE)?.value);
  return data?.uid ?? null;
}

export function adminPasswordOk(password: string): boolean {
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
