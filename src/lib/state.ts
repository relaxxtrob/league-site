import "server-only";
import { PICKS_LOCK_AT, PICKS_OPEN_AT } from "./config";
import { db } from "./db";

export type AwardsStatus = "closed" | "open" | "revealed";

export async function picksState(now = new Date()) {
  const forced = (await db().getSetting("picks_open").catch(() => null)) === "yes";
  const locked = now >= PICKS_LOCK_AT;
  const open = !locked && (forced || now >= PICKS_OPEN_AT);
  return { open, locked, forced, opensAt: PICKS_OPEN_AT, locksAt: PICKS_LOCK_AT };
}

export async function awardsStatus(): Promise<AwardsStatus> {
  const v = await db().getSetting("awards_status").catch(() => null);
  return v === "open" || v === "revealed" ? v : "closed";
}
