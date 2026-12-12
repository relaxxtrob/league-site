import { getLeagueData } from "@/lib/league";
import { computeStats, getSeasonWeeks } from "@/lib/stats";
import { TeamChip } from "@/components/TeamChip";

export const dynamic = "force-dynamic";
export const metadata = { title: "Standings" };

// Single-hue gold ramp for "standing after week N": 1st = brightest.
const GOLD = ["#fff1b8", "#ffe38a", "#ffd65c", "#ffc933", "#f2b600", "#c99800", "#a07a05", "#7a5d08", "#57430a", "#3a2e0b"];
const f1 = (n: number) => n.toFixed(1);

export default async function StandingsPage() {
  const { league, teams, teamByRoster } = await getLeagueData();
  const cut = league.settings.playoff_teams;
  const { weeks, rows, games } = await getSeasonWeeks(league);
  const s = weeks.length ? computeStats(weeks, rows, games) : null;
  const t = (rid: number) => teamByRoster.get(rid);

  // Per-team analytics
  const extra = new Map(
    teams.map((tm) => {
      const mine = rows.filter((r) => r.rosterId === tm.rosterId);
      const pts = mine.map((r) => r.points);
      const avg = pts.reduce((a, b) => a + b, 0) / Math.max(1, pts.length);
      const sd = Math.sqrt(pts.reduce((a, p) => a + (p - avg) ** 2, 0) / Math.max(1, pts.length));
      const opp = mine.filter((r) => r.oppPoints != null).map((r) => r.oppPoints as number);
      const sos = opp.reduce((a, b) => a + b, 0) / Math.max(1, opp.length);
      return [tm.rosterId, { avg, sd, sos, floor: Math.min(...pts), ceil: Math.max(...pts) }];
    }),
  );
  const leagueAvg = rows.reduce((a, r) => a + r.points, 0) / Math.max(1, rows.length);

  // Standing after each week: cumulative wins, ties broken by points for.
  const rankByWeek = new Map<number, Map<number, number>>();
  for (const w of weeks) {
    const tally = teams.map((tm) => {
      const upTo = rows.filter((r) => r.rosterId === tm.rosterId && r.week <= w);
      return { rid: tm.rosterId, wins: upTo.filter((r) => r.oppPoints != null && r.points > r.oppPoints).length, pf: upTo.reduce((a, r) => a + r.points, 0) };
    });
    tally.sort((a, b) => b.wins - a.wins || b.pf - a.pf);
    rankByWeek.set(w, new Map(tally.map((x, i) => [x.rid, i + 1])));
  }

  const lo = Math.min(...[...extra.values()].map((e) => e.floor));
  const hi = Math.max(...[...extra.values()].map((e) => e.ceil));
  const xPct = (v: number) => ((v - lo) / Math.max(1, hi - lo)) * 100;
  const luckRows = s ? [...s.teams.values()].sort((a, b) => b.luck - a.luck) : [];
  const weekCount = s ? weeks.length : 0;
  const steadiest = [...extra.entries()].sort((a, b) => a[1].sd - b[1].sd)[0];
  const wildest = [...extra.entries()].sort((a, b) => b[1].sd - a[1].sd)[0];
  const toughest = [...extra.entries()].sort((a, b) => b[1].sos - a[1].sos)[0];

  return (
    <div className="space-y-6">
      <h1 className="text-4xl font-bold">Standings</h1>

      <div className="card overflow-x-auto">
        <table className="tbl min-w-[760px]">
          <thead>
            <tr>
              <th>#</th><th>Team</th><th className="text-right">Record</th><th className="text-right">PF</th><th className="text-right">PA</th>
              <th className="text-right" title="Points per week">Avg</th>
              <th className="text-right" title="Your record if you played every team every week">All-play</th>
              <th className="text-right" title="Real wins minus the wins your scores deserved">Luck</th>
              <th className="text-right" title="Average score of the opponents you actually faced">Opp avg</th>
              <th className="text-right" title="Standard deviation of weekly scores. Higher = more boom or bust">Boom/bust</th>
              <th className="text-right">Streak</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((tm) => {
              const e = extra.get(tm.rosterId)!;
              const st = s?.teams.get(tm.rosterId);
              return [
                <tr key={tm.rosterId} className={tm.rank <= cut ? "" : "opacity-80"}>
                  <td className="num text-muted">{tm.rank}{tm.rank <= 2 && <span className="ml-1 text-[10px] text-accent" title="First-round bye">BYE</span>}</td>
                  <td><TeamChip team={tm} /></td>
                  <td className="num text-right font-semibold">{tm.wins}-{tm.losses}{tm.ties ? `-${tm.ties}` : ""}</td>
                  <td className="num text-right">{tm.pf.toFixed(1)}</td>
                  <td className="num text-right text-muted">{tm.pa.toFixed(1)}</td>
                  <td className="num text-right">{f1(e.avg)}</td>
                  <td className="num text-right text-muted">{st ? `${st.allPlayW}-${st.allPlayL}` : "–"}</td>
                  <td className={`num text-right font-semibold ${st && st.luck >= 0 ? "text-good" : "text-bad"}`}>{st ? `${st.luck >= 0 ? "+" : ""}${f1(st.luck)}` : "–"}</td>
                  <td className={`num text-right ${e.sos > leagueAvg ? "text-ink" : "text-muted"}`}>{f1(e.sos)}</td>
                  <td className="num text-right text-muted">{f1(e.sd)}</td>
                  <td className={`num text-right ${tm.streak.endsWith("W") ? "text-good" : tm.streak.endsWith("L") ? "text-bad" : "text-muted"}`}>{tm.streak || "–"}</td>
                </tr>,
                tm.rank === cut ? (
                  <tr key="cut" aria-hidden>
                    <td colSpan={11} className="!border-t-0 !p-0">
                      <div className="flex items-center gap-2 py-1">
                        <div className="h-0.5 flex-1 bg-accent" />
                        <span className="display text-xs tracking-widest text-accent">Playoff line</span>
                        <div className="h-0.5 flex-1 bg-accent" />
                      </div>
                    </td>
                  </tr>
                ) : null,
              ];
            })}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">Top {cut} make the playoffs. Ties broken by points for. Seeds 1 and 2 get a first-round bye. Hover a column name for what it means.</p>
      </div>

      {s && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { k: "Steadiest team", rid: steadiest[0], v: `±${f1(steadiest[1].sd)} pts a week` },
              { k: "Most boom or bust", rid: wildest[0], v: `±${f1(wildest[1].sd)} pts a week` },
              { k: "Toughest schedule", rid: toughest[0], v: `opponents averaged ${f1(toughest[1].sos)}` },
            ].map((x) => (
              <div key={x.k} className="card">
                <div className="text-[11px] uppercase tracking-widest text-muted">{x.k}</div>
                <div className="mt-2"><TeamChip team={t(x.rid)} /></div>
                <div className="mt-1 text-sm text-muted">{x.v}</div>
              </div>
            ))}
          </div>

          <section className="card">
            <h2 className="h2">The standings race</h2>
            <p className="mb-3 text-sm text-muted">Where every team stood after each week. Brighter = higher in the standings.</p>
            <div className="overflow-x-auto">
              <table className="num w-full border-separate border-spacing-0.5 text-xs">
                <thead>
                  <tr>
                    <th className="sticky left-0 bg-panel px-2 text-left text-muted">Team</th>
                    {weeks.map((w) => <th key={w} className="px-1 text-muted">W{w}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {teams.map((tm) => (
                    <tr key={tm.rosterId}>
                      <td className="sticky left-0 max-w-36 truncate bg-panel px-2 py-1 font-semibold">{tm.teamName}</td>
                      {weeks.map((w) => {
                        const r = rankByWeek.get(w)!.get(tm.rosterId)!;
                        return (
                          <td key={w} className="rounded px-1.5 py-1 text-center font-bold" style={{ background: GOLD[r - 1] ?? GOLD[9], color: r <= 5 ? "#1a1300" : "#f3f5fa" }} title={`${tm.teamName} was ${r}${["st", "nd", "rd"][r - 1] ?? "th"} after week ${w}`}>
                            {r}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="card">
              <h2 className="h2">Floor, average, ceiling</h2>
              <p className="mb-3 text-sm text-muted">Each team&apos;s worst week, average week and best week.</p>
              <ul className="space-y-3">
                {[...teams].sort((a, b) => extra.get(b.rosterId)!.avg - extra.get(a.rosterId)!.avg).map((tm) => {
                  const e = extra.get(tm.rosterId)!;
                  return (
                    <li key={tm.rosterId} className="text-sm" title={`${tm.teamName}: low ${f1(e.floor)}, avg ${f1(e.avg)}, high ${f1(e.ceil)}`}>
                      <div className="mb-1 flex justify-between"><span className="truncate font-semibold">{tm.teamName}</span><span className="num text-muted">{f1(e.floor)} · <b className="text-ink">{f1(e.avg)}</b> · {f1(e.ceil)}</span></div>
                      <div className="relative h-2.5 rounded-full bg-field">
                        <div className="absolute inset-y-0 rounded-full bg-[#338ced]/50" style={{ left: `${xPct(e.floor)}%`, width: `${xPct(e.ceil) - xPct(e.floor)}%` }} />
                        <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-panel bg-accent" style={{ left: `${xPct(e.avg)}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="card">
              <h2 className="h2">Lucky or good?</h2>
              <p className="mb-2 text-sm text-muted">
                <b className="text-ink">Deserved wins</b> = what your record would be if each week your score counted against all 9 teams, not just your opponent. Beat 7 of 9 that week and you earn 0.78 of a win. More real wins than deserved = lucky schedule.
              </p>
              <div className="mb-3 flex flex-wrap gap-4 text-xs text-muted">
                <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-full bg-ink" /> Real wins</span>
                <span className="flex items-center gap-1.5"><span className="inline-block h-3 w-3 rounded-full border-2 border-muted" /> Deserved wins</span>
              </div>
              <ul className="space-y-3">
                {luckRows.map((x) => {
                  const pos = (w: number) => `${(w / Math.max(1, weekCount)) * 100}%`;
                  const lo = Math.min(x.actualWins, x.expectedWins);
                  const hi = Math.max(x.actualWins, x.expectedWins);
                  const verdict = x.luck >= 0.75 ? { text: `Lucky +${f1(x.luck)}`, cls: "text-accent" } : x.luck <= -0.75 ? { text: `Robbed ${f1(x.luck)}`, cls: "text-[#5aa9ff]" } : { text: "Earned it", cls: "text-muted" };
                  return (
                    <li key={x.rosterId} className="text-sm" title={`${t(x.rosterId)?.teamName}: ${x.actualWins} real wins, ${f1(x.expectedWins)} deserved`}>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate font-semibold">{t(x.rosterId)?.teamName}</span>
                        <span className={`display shrink-0 text-sm ${verdict.cls}`}>{verdict.text}</span>
                      </div>
                      <div className="relative mt-1 h-4">
                        <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
                        <div className={`absolute top-1/2 h-1 -translate-y-1/2 rounded ${x.luck >= 0 ? "bg-accent" : "bg-[#338ced]"}`} style={{ left: pos(lo), width: `calc(${pos(hi)} - ${pos(lo)})` }} />
                        <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-muted bg-panel" style={{ left: pos(x.expectedWins) }} />
                        <div className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink ring-2 ring-panel" style={{ left: pos(x.actualWins) }} />
                      </div>
                      <div className="mt-0.5 text-[11px] text-muted">{x.actualWins} real · {f1(x.expectedWins)} deserved</div>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-2 flex justify-between text-[11px] text-muted"><span>0 wins</span><span>{weekCount} wins</span></div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
