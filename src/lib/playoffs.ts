import "server-only";
import { PLAYOFFS_START_AT } from "./config";
import { getMatchups, type BracketMatch, type SleeperLeague } from "./sleeper";

const WEEK_MS = 7 * 86400_000;

/** Points by roster id, by week. */
export type WeekScores = Map<number, Map<number, number>>;

export type PlayoffClock = {
  firstWeek: number;
  /** The week to show right now, never past the championship. */
  week: number;
  /** 1-based playoff round of `week`; 0 or less before the playoffs. */
  round: number;
  /** All of this week's NFL games are over. */
  isOver: (week: number) => boolean;
};

/**
 * Which week it is. A week turns over Tuesday at 6 AM ET, once Monday night is done.
 * Sleeper itself waits another day or so, which used to leave last week's games up as "live".
 */
export function playoffClock(league: SleeperLeague, rounds = 3, now = new Date()): PlayoffClock {
  const firstWeek = league.settings.playoff_week_start;
  const leg = league.settings.leg ?? 1;
  const since = now.getTime() - PLAYOFFS_START_AT.getTime();
  const byCalendar = since < 0 ? 0 : firstWeek + Math.floor(since / WEEK_MS);
  const actual = Math.max(1, leg, byCalendar);
  const week = Math.min(actual, firstWeek + Math.max(1, rounds) - 1);
  return { firstWeek, week, round: week - firstWeek + 1, isOver: (w) => w < actual };
}

/** Scores for every playoff week that has started. */
export async function playoffScores(clock: PlayoffClock): Promise<WeekScores> {
  const weeks = Array.from({ length: Math.max(0, clock.round) }, (_, i) => clock.firstWeek + i);
  const raw = await Promise.all(weeks.map((w) => getMatchups(w).catch(() => [])));
  return new Map(weeks.map((w, i) => [w, new Map(raw[i].map((r) => [r.roster_id, r.points ?? 0]))]));
}

/**
 * Fill in winners for weeks that are over but that Sleeper hasn't made official yet, and move
 * those teams into their next game. Anything Sleeper has already decided is left alone.
 */
export function resolveBracket(bracket: BracketMatch[], scores: WeekScores, clock: PlayoffClock): BracketMatch[] {
  const done = new Map<number, BracketMatch>();
  const from = (ref?: { w?: number; l?: number }) =>
    ref?.w !== undefined ? (done.get(ref.w)?.w ?? null) : ref?.l !== undefined ? (done.get(ref.l)?.l ?? null) : null;
  for (const g of [...bracket].sort((a, b) => a.r - b.r || a.m - b.m)) {
    const out: BracketMatch = { ...g, t1: g.t1 ?? from(g.t1_from), t2: g.t2 ?? from(g.t2_from) };
    const week = clock.firstWeek + g.r - 1;
    if (out.w == null && out.t1 != null && out.t2 != null && clock.isOver(week)) {
      const p1 = scores.get(week)?.get(out.t1) ?? 0;
      const p2 = scores.get(week)?.get(out.t2) ?? 0;
      if (p1 > 0 && p2 > 0 && p1 !== p2) {
        out.w = p1 > p2 ? out.t1 : out.t2;
        out.l = p1 > p2 ? out.t2 : out.t1;
        out.unofficial = true;
      }
    }
    done.set(g.m, out);
  }
  return bracket.map((g) => done.get(g.m)!);
}

/** "🏆 Championship", "3rd place game" and so on, for a game in the winners bracket. */
export function placeLabel(g: BracketMatch): string | null {
  if (g.p === undefined) return null;
  return g.p === 1 ? "🏆 Championship" : `${g.p}${g.p === 3 ? "rd" : "th"} place game`;
}
