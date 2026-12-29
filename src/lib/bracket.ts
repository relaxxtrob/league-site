// Bracket challenge logic. Pure functions, safe to use on the server and in the browser.
import type { BracketMatch } from "./sleeper";

export type Picks = Record<string, number>; // game id (Sleeper "m") -> picked roster_id

export type Game = {
  m: number;
  round: number; // 1-based round of the challenge
  t1: number | null;
  t2: number | null;
  t1From?: number; // winner of this game feeds side 1
  t2From?: number;
  w: number | null;
  l: number | null;
  isFinal: boolean;
  unofficial?: boolean;
};

/** The games on the road to the title (Sleeper also lists 3rd and 5th place games; we skip those). */
export function challengeGames(bracket: BracketMatch[]): Game[] {
  const sorted = [...bracket].sort((a, b) => a.r - b.r || a.m - b.m);
  const included = new Set<number>();
  const games: Game[] = [];
  const minR = sorted.length ? sorted[0].r : 1;
  for (const g of sorted) {
    if (g.p !== undefined && g.p !== 1) continue;
    if (g.t1_from?.l !== undefined || g.t2_from?.l !== undefined) continue;
    const ok1 = g.t1_from?.w !== undefined ? included.has(g.t1_from.w) : g.t1 != null;
    const ok2 = g.t2_from?.w !== undefined ? included.has(g.t2_from.w) : g.t2 != null;
    if (!ok1 || !ok2) continue;
    included.add(g.m);
    games.push({
      m: g.m,
      round: g.r - minR + 1,
      t1: g.t1,
      t2: g.t2,
      t1From: g.t1_from?.w,
      t2From: g.t2_from?.w,
      w: g.w ?? null,
      l: g.l ?? null,
      isFinal: false,
      unofficial: g.unofficial,
    });
  }
  const maxRound = Math.max(0, ...games.map((g) => g.round));
  games.forEach((g) => (g.isFinal = g.round === maxRound && games.filter((x) => x.round === maxRound).length === 1));
  return games;
}

/** The two teams a manager can choose between for a game, given their earlier picks. */
export function optionsFor(game: Game, picks: Picks): [number | null, number | null] {
  const side = (from: number | undefined, t: number | null) =>
    from !== undefined ? (picks[String(from)] ?? null) : t;
  return [side(game.t1From, game.t1), side(game.t2From, game.t2)];
}

/** Drop picks that no longer make sense (e.g. an earlier pick changed). Returns a clean copy. */
export function cleanPicks(games: Game[], picks: Picks): Picks {
  const out: Picks = {};
  for (const g of games) {
    const v = picks[String(g.m)];
    if (v === undefined || v === null) continue;
    const [a, b] = optionsFor(g, out);
    if (v === a || v === b) out[String(g.m)] = Number(v);
  }
  return out;
}

export type ScoreLine = { points: number; maxPoints: number; correct: number; decided: number };

export function scorePicks(games: Game[], picks: Picks, roundPoints: Record<number, number>): ScoreLine {
  const eliminated = new Set(games.filter((g) => g.l != null).map((g) => g.l as number));
  let points = 0;
  let maxPoints = 0;
  let correct = 0;
  let decided = 0;
  for (const g of games) {
    const value = roundPoints[g.round] ?? 1;
    const pick = picks[String(g.m)];
    if (g.w != null) {
      decided++;
      if (pick === g.w) {
        points += value;
        maxPoints += value;
        correct++;
      }
    } else if (pick !== undefined && !eliminated.has(pick)) {
      maxPoints += value;
    }
  }
  return { points, maxPoints, correct, decided };
}

export const totalPossible = (games: Game[], roundPoints: Record<number, number>) =>
  games.reduce((s, g) => s + (roundPoints[g.round] ?? 1), 0);

export const roundName = (round: number, maxRound: number) =>
  round === maxRound ? "Championship" : round === maxRound - 1 ? "Semifinals" : round === 1 ? "First round" : `Round ${round}`;
