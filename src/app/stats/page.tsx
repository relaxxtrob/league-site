import { getLeagueData, type Team } from "@/lib/league";
import { computeStats, getSeasonWeeks, type TeamWeek } from "@/lib/stats";
import { Avatar, TeamChip } from "@/components/TeamChip";

export const dynamic = "force-dynamic";
export const metadata = { title: "Season stats" };

// One-hue blue ramp, dark (low) to light (high) so low scores recede into the dark page.
const RAMP = ["#0e3d7e", "#0f4a96", "#1757ac", "#1b64be", "#2370cd", "#257de0", "#338ced", "#519ced", "#6aabf1", "#84b9f3", "#9dc8f7", "#b6d5f8", "#cce3fd"];

export default async function StatsPage() {
  const { league, teams, teamByRoster } = await getLeagueData();
  const { weeks, rows, games } = await getSeasonWeeks(league);
  if (!weeks.length) return <p className="card text-muted">No completed weeks yet.</p>;
  const s = computeStats(weeks, rows, games);
  const t = (rid: number) => teamByRoster.get(rid);

  const pts = rows.map((r) => r.points);
  const lo = Math.min(...pts);
  const hi = Math.max(...pts);
  const cellColor = (v: number) => {
    const i = Math.round(((v - lo) / Math.max(1, hi - lo)) * (RAMP.length - 1));
    return { background: RAMP[i], color: i >= 8 ? "#0b1220" : "#e8edf7" };
  };

  const byPF = [...teams].sort((a, b) => b.pf - a.pf);
  const maxPF = byPF[0]?.pf || 1;
  const luckRows = [...s.teams.values()].sort((a, b) => b.luck - a.luck);
  const powerRows = [...s.teams.values()].sort((a, b) => b.power - a.power);
  const benchRows = [...s.teams.values()].sort((a, b) => b.benchTotal - a.benchTotal);
  const order = teams.map((x) => x.rosterId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black">Season stats</h1>
        <p className="text-sm text-muted">Regular season, weeks 1–{weeks[weeks.length - 1]}.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="h2">⚡ Power rankings</h2>
          <ol className="space-y-2">
            {powerRows.map((p, i) => (
              <li key={p.rosterId} className="flex items-center gap-3">
                <span className="num w-5 text-right text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1"><TeamChip team={t(p.rosterId)} sub={false} /></span>
                <span className="num font-bold">{p.power}</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-muted">Score = half season-long all-play win %, half all-play win % over the last 4 weeks. 100 = beat everyone every week.</p>
        </section>

        <section className="card">
          <h2 className="h2">Points for</h2>
          <ul className="space-y-2">
            {byPF.map((x) => (
              <li key={x.rosterId} className="flex items-center gap-2 text-sm" title={`${x.teamName}: ${x.pf.toFixed(2)} for, ${x.pa.toFixed(2)} against`}>
                <span className="w-28 shrink-0 truncate sm:w-36">{x.teamName}</span>
                <div className="relative h-5 flex-1">
                  <div className="h-5 rounded-r bg-[#338ced]" style={{ width: `${(x.pf / maxPF) * 100}%` }} />
                </div>
                <span className="num w-16 text-right">{x.pf.toFixed(1)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card">
        <h2 className="h2">Weekly scores</h2>
        <div className="overflow-x-auto">
          <table className="num w-full border-separate border-spacing-0.5 text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 bg-panel px-2 text-left text-muted">Team</th>
                {weeks.map((w) => <th key={w} className="px-1 text-muted">W{w}</th>)}
                <th className="px-2 text-muted">Avg</th>
              </tr>
            </thead>
            <tbody>
              {order.map((rid) => (
                <tr key={rid}>
                  <td className="sticky left-0 max-w-32 truncate bg-panel px-2 py-1 font-semibold">{t(rid)?.teamName}</td>
                  {weeks.map((w) => {
                    const r = rows.find((x) => x.week === w && x.rosterId === rid);
                    if (!r) return <td key={w} />;
                    const won = r.oppPoints != null && r.points > r.oppPoints;
                    return (
                      <td key={w} className="rounded px-1.5 py-1 text-center" style={cellColor(r.points)} title={`Week ${w}: ${r.points.toFixed(2)}${r.oppId ? ` vs ${t(r.oppId)?.teamName} ${r.oppPoints?.toFixed(2)} (${won ? "W" : "L"})` : ""}`}>
                        {r.points.toFixed(0)}{won ? "" : "·"}
                      </td>
                    );
                  })}
                  <td className="px-2 text-center font-bold">{s.teams.get(rid)?.avg.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">Lighter = more points. A dot means that week was a loss. Hover or tap a cell for the opponent.</p>
      </section>

      <section className="card overflow-x-auto">
        <h2 className="h2">🍀 Luck index</h2>
        <table className="tbl min-w-[480px]">
          <thead><tr><th>Team</th><th className="text-right">Real wins</th><th className="text-right">All-play</th><th className="text-right">Expected wins</th><th className="text-right">Luck</th></tr></thead>
          <tbody>
            {luckRows.map((x) => (
              <tr key={x.rosterId}>
                <td><TeamChip team={t(x.rosterId)} sub={false} size={22} /></td>
                <td className="num text-right">{x.actualWins}</td>
                <td className="num text-right text-muted">{x.allPlayW}-{x.allPlayL}</td>
                <td className="num text-right">{x.expectedWins.toFixed(1)}</td>
                <td className={`num text-right font-bold ${x.luck >= 0 ? "text-good" : "text-bad"}`}>{x.luck >= 0 ? "+" : ""}{x.luck.toFixed(1)} {x.luck > 1 ? "🍀" : x.luck < -1 ? "🌧️" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">All-play = your record if you played every team every week. Luck = real wins minus expected wins.</p>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <ScoreList title="🔥 Highest scores" rows={s.highs} t={t} />
        <ScoreList title="🧊 Lowest scores" rows={s.lows} t={t} />
        <GameList title="💥 Biggest blowouts" games={s.blowouts} t={t} />
        <GameList title="😬 Closest games" games={s.closest} t={t} />
      </div>

      {s.hasBench && (
        <section className="card">
          <h2 className="h2">🪑 Points left on the bench</h2>
          <ul className="space-y-1.5">
            {benchRows.map((x) => (
              <li key={x.rosterId} className="flex items-center justify-between text-sm">
                <TeamChip team={t(x.rosterId)} sub={false} size={22} />
                <span className="num">{x.benchTotal.toFixed(1)}</span>
              </li>
            ))}
          </ul>
          {s.worstBench && (
            <p className="mt-3 text-sm text-muted">Worst single week: <b className="text-ink">{t(s.worstBench.rosterId)?.teamName}</b> left {s.worstBench.bench.toFixed(1)} on the bench in week {s.worstBench.week}.</p>
          )}
        </section>
      )}

      <section className="card">
        <h2 className="h2">Head to head</h2>
        <div className="overflow-x-auto">
          <table className="num border-separate border-spacing-0.5 text-xs">
            <thead>
              <tr>
                <th />
                {order.map((rid) => <th key={rid} className="px-1"><span className="inline-block" title={t(rid)?.teamName}><Avatar team={t(rid)} size={22} /></span></th>)}
              </tr>
            </thead>
            <tbody>
              {order.map((a) => (
                <tr key={a}>
                  <td className="max-w-28 truncate pr-2 font-semibold">{t(a)?.manager}</td>
                  {order.map((b) => {
                    if (a === b) return <td key={b} className="bg-field" />;
                    const r = s.h2h.get(`${a}-${b}`);
                    if (!r) return <td key={b} className="px-1.5 py-1 text-center text-muted">·</td>;
                    const tone = r.w > r.l ? "bg-good/20 text-good" : r.w < r.l ? "bg-bad/15 text-bad" : "bg-panel2";
                    return <td key={b} className={`rounded px-1.5 py-1 text-center ${tone}`} title={`${t(a)?.teamName} vs ${t(b)?.teamName}`}>{r.w}-{r.l}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">Read across: the row team&apos;s record against each column team.</p>
      </section>
    </div>
  );
}

function ScoreList({ title, rows, t }: { title: string; rows: TeamWeek[]; t: (r: number) => Team | undefined }) {
  return (
    <section className="card">
      <h2 className="h2">{title}</h2>
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={`${r.week}-${r.rosterId}`} className="flex items-center justify-between gap-2 text-sm">
            <TeamChip team={t(r.rosterId)} sub={false} size={22} />
            <span className="text-muted">W{r.week}</span>
            <span className="num font-bold">{r.points.toFixed(2)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function GameList({ title, games, t }: { title: string; games: { week: number; a: number; b: number; aPts: number; bPts: number; margin: number }[]; t: (r: number) => Team | undefined }) {
  return (
    <section className="card">
      <h2 className="h2">{title}</h2>
      <ul className="space-y-2">
        {games.map((g) => {
          const [w, l, wp, lp] = g.aPts >= g.bPts ? [g.a, g.b, g.aPts, g.bPts] : [g.b, g.a, g.bPts, g.aPts];
          return (
            <li key={`${g.week}-${g.a}`} className="text-sm">
              <span className="text-muted">W{g.week}</span> <b>{t(w)?.teamName}</b> <span className="num">{wp.toFixed(1)}</span> beat <b>{t(l)?.teamName}</b> <span className="num">{lp.toFixed(1)}</span>
              <span className="num text-muted"> (by {g.margin.toFixed(2)})</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
