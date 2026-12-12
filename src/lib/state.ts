import "server-only";
import { AWARDS_REVEAL_AT, PICKS_LOCK_AT, PICKS_OPEN_AT } from "./config";
import { db } from "./db";

export type AwardsStatus = "closed" | "open" | "revealed";

export async function picksState(now = new Date()) {
  const forced = (await db().getSetting("picks_open").catch(() => null)) === "yes";
  const locked = now >= PICKS_LOCK_AT;
  const open = !locked && (forced || now >= PICKS_OPEN_AT);
  return { open, locked, forced, opensAt: PICKS_OPEN_AT, locksAt: PICKS_LOCK_AT };
}

/**
 * Awards follow a schedule unless the commissioner picked a status by hand:
 * closed until bracket picks open, open until AWARDS_REVEAL_AT, then revealed.
 */
export async function awardsStatus(now = new Date()): Promise<AwardsStatus> {
  const v = await db().getSetting("awards_status").catch(() => null);
  if (v === "closed" || v === "open" || v === "revealed") return v;
  if (now >= AWARDS_REVEAL_AT) return "revealed";
  return (await picksState(now)).open || now >= PICKS_OPEN_AT ? "open" : "closed";
}

export async function awardsIsAuto() {
  const v = await db().getSetting("awards_status").catch(() => null);
  return !(v === "closed" || v === "open" || v === "revealed");
}
