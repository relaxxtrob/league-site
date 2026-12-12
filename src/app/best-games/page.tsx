import { getLeagueData, type Team } from "@/lib/league";
import { computeStats, getSeasonWeeks, type Game } from "@/lib/stats";
import { GAME_NOTES, gameKey } from "@/lib/profiles";
import { Avatar, TeamChip } from "@/components/TeamChip";

export const dynamic = "force-dynamic";
export const metadata = { title: "Best Games" };

const f1 = (n: number) => n.toFixed(1);
const f2 = (n: number) => n.toFixed(2);

export default async function BestGamesPage() {
  const { league, teams, teamByRoster } = await getLeagueData();
  const { weeks, rows, games } = await getSeasonWeeks(league);
  if (!weeks.length) return <p className="card text-muted">No completed weeks yet.</p>;
  const s = computeStats(weeks, rows, games);
  const t = (rid: number) => teamByRoster.get(rid) as Team;
  const leagueAvg = rows.reduce((a, r) => a + r.points, 0) / rows.length;

  // Record going into a given week.
  const recordBefore = (rid: number, week: number) => {
    const prior = rows.filter((r) => r.rosterId === rid && r.week < week && r.oppPoints != null);
    const w = prior.filter((r) => r.points > (r.oppPoints as number)).length;
    return `${w}-${prior.length - w}`;
  };

  // "Game score": lots of points, and close. Every point of margin costs 3 points of combined score.
  const score = (g: Game) => g.aPts + g.bPts - 3 * Math.abs(g.aPts - g.bPts);
  const best = [...games].sort((x, y) => score(y) - score(x)).slice(0, 5);

  const sdOf = (rid: number) => {
    const p = rows.filter((r) => r.rosterId === rid).map((r) => r.points);
    const m = p.reduce((a, b) => a + b, 0) / p.length;
    return { m, sd: Math.sqrt(p.reduce((a, x) => a + (x - m) ** 2, 0) / p.length) };
  };
  const performances = [...rows]
    .map((r) => ({ r, z: r.points - sdOf(r.rosterId).m }))
    .sort((a, b) => b.r.points - a.r.points)
    .slice(0, 5);
  const duds = s.lows.slice(0, 3);

  const autoNote = (g: Game) => {
    const [w, l] = g.aPts >= g.bPts ? [g.a, g.b] : [g.b, g.a];
    const [wp, lp] = g.aPts >= g.bPts ? [g.aPts, g.bPts] : [g.bPts, g.aPts];
    const margin = wp - lp;
    const lines: string[] = [];
    lines.push(`${t(w).manager} beat ${t(l).manager} ${f2(wp)} to ${f2(lp)}, a combined ${f1(wp + lp)} points, ${f1(wp + lp - 2 * leagueAvg)} more than an average game in this league.`);
    const aboveW = wp - sdOf(w).m;
    const aboveL = lp - sdOf(l).m;
    if (aboveL > 10) lines.push(`${t(l).manager} scored ${f1(aboveL)} above their season average and still lost.`);
    if (margin < 5) lines.push(`Decided by ${f2(margin)}. One kicker, one garbage-time catch.`);
    else if (aboveW > 20) lines.push(`${t(w).manager} needed a season-type game to win it: ${f1(aboveW)} over their own average.`);
    const otherWeek = rows.filter((r) => r.week === g.week).sort((x, y) => y.points - x.points);
    const rankL = otherWeek.findIndex((r) => r.rosterId === l) + 1;
    if (rankL <= 3) lines.push(`${t(l).manager}'s score was the ${rankL === 1 ? "highest" : rankL === 2 ? "second-highest" : "third-highest"} of the week. Wrong opponent, wrong week.`);
    return lines.join(" ");
  };

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-line bg-[linear-gradient(135deg,#0d1a2e,#0f1420_55%,#1a1205)] p-5 sm:p-8">
        <div className="stripes pointer-events-none absolute inset-0" />
        <div className="relative">
          <p className="display text-sm tracking-[0.25em] text-accent">{league.season} regular season</p>
          <h1 className="display mt-2 text-5xl sm:text-7xl">Best Games</h1>
          <p className="mt-3 max-w-xl text-ink/80">The five best games of the year, ranked by a simple formula: lots of points, decided by very little (every point of margin costs three points of combined score). Plus the biggest single-week performances and the worst duds.</p>
        </div>
      </section>

      {best.map((g, i) => {
        const [w, l] = g.aPts >= g.bPts ? [g.a, g.b] : [g.b, g.a];
        const [wp, lp] = g.aPts >= g.bPts ? [g.aPts, g.bPts] : [g.bPts, g.aPts];
        const note = GAME_NOTES[gameKey(g.week, g.a, g.b)];
        return (
          <article key={`${g.week}-${g.a}`} className="card relative overflow-hidden">
            <div className="pointer-events-none absolute inset-0" style={{ background: `linear-gradient(100deg, ${t(w).color}26, transparent 50%, ${t(l).color}26)` }} />
            <div className="relative">
              <div className="flex items-baseline justify-between">
                <span className="display text-5xl text-accent">#{i + 1}</span>
                <span className="display text-sm tracking-widest text-muted">Week {g.week} · margin {f2(wp - lp)}</span>
              </div>
              <div className="mt-3 grid grid-cols-2 items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
                <div className="flex min-w-0 flex-col items-start gap-1">
                  <TeamChip team={t(w)} />
                  <span className="text-xs text-muted">{recordBefore(w, g.week)} going in · won</span>
                </div>
                <div className="display order-first col-span-2 text-center text-4xl sm:order-none sm:col-span-1 sm:text-5xl">
                  <span className="text-good">{f1(wp)}</span><span className="mx-2 text-muted">–</span><span>{f1(lp)}</span>
                </div>
                <div className="flex min-w-0 flex-col items-end gap-1 text-right">
                  <TeamChip team={t(l)} />
                  <span className="text-xs text-muted">{recordBefore(l, g.week)} going in · lost</span>
                </div>
              </div>
              {note && <p className="mt-4 rounded-xl border-l-4 border-accent bg-field/60 p-3 text-ink/90">{note}</p>}
              <p className="mt-3 text-sm leading-relaxed text-ink/75">{autoNote(g)}</p>
            </div>
          </article>
        );
      })}

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="h2">🚀 Biggest performances</h2>
          <ol className="space-y-2">
            {performances.map(({ r, z }, i) => (
              <li key={`${r.week}-${r.rosterId}`} className="flex items-center gap-3">
                <span className="display w-6 text-xl text-muted">{i + 1}</span>
                <Avatar team={t(r.rosterId)} />
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="truncate font-bold">{t(r.rosterId).teamName}</div>
                  <div className="text-xs text-muted">Week {r.week} · +{f1(z)} over their season average{r.oppPoints != null && r.points < r.oppPoints ? " · and LOST" : ""}</div>
                </div>
                <span className="display text-2xl">{f1(r.points)}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="card">
          <h2 className="h2">🪦 The duds</h2>
          <ol className="space-y-2">
            {duds.map((r, i) => (
              <li key={`${r.week}-${r.rosterId}`} className="flex items-center gap-3">
                <span className="display w-6 text-xl text-muted">{i + 1}</span>
                <Avatar team={t(r.rosterId)} />
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="truncate font-bold">{t(r.rosterId).teamName}</div>
                  <div className="text-xs text-muted">Week {r.week}{r.oppPoints != null ? ` · ${r.points > r.oppPoints ? "somehow won" : `lost by ${f1(r.oppPoints - r.points)}`}` : ""}</div>
                </div>
                <span className="display text-2xl text-bad">{f1(r.points)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
