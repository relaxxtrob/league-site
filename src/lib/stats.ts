import "server-only";
import { getMatchups, type SleeperLeague, type SleeperMatchup } from "./sleeper";

export type TeamWeek = {
  week: number;
  rosterId: number;
  points: number;
  bench: number;
  oppId: number | null;
  oppPoints: number | null;
};

export type Game = { week: number; a: number; b: number; aPts: number; bPts: number };

/** Regular-season weeks that are fully scored. */
export function completedRegularWeeks(league: SleeperLeague): number[] {
  const lastScored = league.settings.last_scored_leg ?? Math.max(0, (league.settings.leg ?? 1) - 1);
  const last = Math.min(lastScored, league.settings.playoff_week_start - 1);
  return Array.from({ length: Math.max(0, last) }, (_, i) => i + 1);
}

function benchPoints(m: SleeperMatchup): number {
  if (!m.players_points || !m.players) return 0;
  const starters = new Set(m.starters ?? []);
  return m.players.filter((p) => !starters.has(p)).reduce((s, p) => s + (m.players_points?.[p] ?? 0), 0);
}

export function weekRows(week: number, raw: SleeperMatchup[]): { rows: TeamWeek[]; games: Game[] } {
  const rows: TeamWeek[] = raw.map((m) => ({ week, rosterId: m.roster_id, points: m.points ?? 0, bench: benchPoints(m), oppId: null, oppPoints: null }));
  const games: Game[] = [];
  const byMatch = new Map<number, SleeperMatchup[]>();
  for (const m of raw) if (m.matchup_id != null) byMatch.set(m.matchup_id, [...(byMatch.get(m.matchup_id) ?? []), m]);
  for (const pair of byMatch.values()) {
    if (pair.length !== 2) continue;
    const [x, y] = pair;
    const rx = rows.find((r) => r.rosterId === x.roster_id)!;
    const ry = rows.find((r) => r.rosterId === y.roster_id)!;
    rx.oppId = y.roster_id;
    rx.oppPoints = ry.points;
    ry.oppId = x.roster_id;
    ry.oppPoints = rx.points;
    games.push({ week, a: x.roster_id, b: y.roster_id, aPts: rx.points, bPts: ry.points });
  }
  return { rows, games };
}

export async function getSeasonWeeks(league: SleeperLeague) {
  const weeks = completedRegularWeeks(league);
  const raw = await Promise.all(weeks.map((w) => getMatchups(w)));
  const rows: TeamWeek[] = [];
  const games: Game[] = [];
  weeks.forEach((w, i) => {
    const r = weekRows(w, raw[i]);
    rows.push(...r.rows);
    games.push(...r.games);
  });
  return { weeks, rows, games };
}

export type TeamStats = {
  rosterId: number;
  allPlayW: number;
  allPlayL: number;
  allPlayPct: number;
  expectedWins: number;
  actualWins: number;
  luck: number;
  avg: number;
  best: TeamWeek | null;
  worst: TeamWeek | null;
  benchTotal: number;
  power: number;
};

export function computeStats(weeks: number[], rows: TeamWeek[], games: Game[]) {
  const rosterIds = [...new Set(rows.map((r) => r.rosterId))];
  const stats = new Map<number, TeamStats>();
  const lastWeeks = new Set(weeks.slice(-4));
  const recent = new Map<number, { w: number; l: number }>();

  for (const id of rosterIds) {
    stats.set(id, { rosterId: id, allPlayW: 0, allPlayL: 0, allPlayPct: 0, expectedWins: 0, actualWins: 0, luck: 0, avg: 0, best: null, worst: null, benchTotal: 0, power: 0 });
    recent.set(id, { w: 0, l: 0 });
  }

  for (const w of weeks) {
    const wk = rows.filter((r) => r.week === w);
    for (const r of wk) {
      const s = stats.get(r.rosterId)!;
      const beat = wk.filter((o) => o.rosterId !== r.rosterId && o.points < r.points).length;
      const lost = wk.filter((o) => o.rosterId !== r.rosterId && o.points > r.points).length;
      s.allPlayW += beat;
      s.allPlayL += lost;
      const n = wk.length - 1;
      if (n > 0) s.expectedWins += beat / n;
      if (lastWeeks.has(w)) {
        const rc = recent.get(r.rosterId)!;
        rc.w += beat;
        rc.l += lost;
      }
      if (r.oppPoints != null && r.points > r.oppPoints) s.actualWins += 1;
      s.benchTotal += r.bench;
      if (!s.best || r.points > s.best.points) s.best = r;
      if (!s.worst || r.points < s.worst.points) s.worst = r;
      s.avg += r.points;
    }
  }
  for (const s of stats.values()) {
    const played = rows.filter((r) => r.rosterId === s.rosterId).length || 1;
    s.avg /= played;
    s.allPlayPct = s.allPlayW / Math.max(1, s.allPlayW + s.allPlayL);
    s.luck = s.actualWins - s.expectedWins;
    const rc = recent.get(s.rosterId)!;
    const recentPct = rc.w / Math.max(1, rc.w + rc.l);
    s.power = Math.round((0.5 * s.allPlayPct + 0.5 * recentPct) * 100);
  }

  const sortedScores = [...rows].sort((a, b) => b.points - a.points);
  const margins = games.map((g) => ({ ...g, margin: Math.abs(g.aPts - g.bPts) }));
  const h2h = new Map<string, { w: number; l: number }>();
  for (const g of games) {
    if (g.aPts === g.bPts) continue;
    const [win, lose] = g.aPts > g.bPts ? [g.a, g.b] : [g.b, g.a];
    const k1 = `${win}-${lose}`;
    const k2 = `${lose}-${win}`;
    h2h.set(k1, { w: (h2h.get(k1)?.w ?? 0) + 1, l: h2h.get(k1)?.l ?? 0 });
    h2h.set(k2, { w: h2h.get(k2)?.w ?? 0, l: (h2h.get(k2)?.l ?? 0) + 1 });
  }
  const worstBench = [...rows].sort((a, b) => b.bench - a.bench)[0] ?? null;

  return {
    teams: stats,
    highs: sortedScores.slice(0, 5),
    lows: sortedScores.slice(-5).reverse(),
    blowouts: [...margins].sort((a, b) => b.margin - a.margin).slice(0, 5),
    closest: [...margins].sort((a, b) => a.margin - b.margin).slice(0, 5),
    h2h,
    worstBench,
    hasBench: rows.some((r) => r.bench > 0),
  };
}

export type SeasonStats = ReturnType<typeof computeStats>;
