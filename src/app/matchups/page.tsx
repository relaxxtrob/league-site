import Link from "next/link";
import { getLeagueData } from "@/lib/league";
import { getMatchups } from "@/lib/sleeper";
import { weekRows } from "@/lib/stats";
import { TeamChip } from "@/components/TeamChip";

export const dynamic = "force-dynamic";
export const metadata = { title: "Matchups" };

export default async function MatchupsPage({ searchParams }: PageProps<"/matchups">) {
  const { league, teamByRoster } = await getLeagueData();
  const current = Math.max(1, league.settings.leg ?? 1);
  const lastWeek = Math.min(current, league.settings.playoff_week_start + 2);
  const sp = await searchParams;
  const asked = Number(sp.week);
  const week = Number.isInteger(asked) && asked >= 1 && asked <= lastWeek ? asked : current;
  const { rows, games } = weekRows(week, await getMatchups(week));
  const scored = rows.filter((r) => r.points > 0);
  const high = scored.length ? scored.reduce((a, b) => (b.points > a.points ? b : a)) : null;
  const low = scored.length ? scored.reduce((a, b) => (b.points < a.points ? b : a)) : null;
  const isPlayoff = week >= league.settings.playoff_week_start;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-black">Matchups</h1>
      <div className="flex flex-wrap gap-1">
        {Array.from({ length: lastWeek }, (_, i) => i + 1).map((w) => (
          <Link key={w} href={`/matchups?week=${w}`} className={`rounded-full px-3 py-1 text-sm ${w === week ? "bg-accent font-bold text-black" : "bg-panel text-muted hover:text-ink"}`}>
            {w >= league.settings.playoff_week_start ? `P${w - league.settings.playoff_week_start + 1}` : w}
          </Link>
        ))}
      </div>
      <h2 className="h2">Week {week}{isPlayoff ? " (playoffs and consolation)" : ""}{week === current && " · live"}</h2>
      {games.length === 0 ? (
        <p className="card text-muted">No matchups for this week yet.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {games.map((g) => {
            const sides = [
              { rid: g.a, pts: g.aPts },
              { rid: g.b, pts: g.bPts },
            ];
            const done = g.aPts > 0 || g.bPts > 0;
            return (
              <div key={`${g.a}-${g.b}`} className="card p-3">
                {sides.map((s) => {
                  const won = done && s.pts === Math.max(g.aPts, g.bPts) && g.aPts !== g.bPts;
                  return (
                    <div key={s.rid} className="flex items-center justify-between gap-2 py-1">
                      <TeamChip team={teamByRoster.get(s.rid)} />
                      <span className="flex items-center gap-2">
                        {high?.rosterId === s.rid && <span title="Week high" className="text-xs">🔥</span>}
                        {low?.rosterId === s.rid && <span title="Week low" className="text-xs">🧊</span>}
                        <span className={`num text-lg font-bold ${won ? "text-good" : done ? "text-muted" : ""}`}>{s.pts.toFixed(2)}</span>
                      </span>
                    </div>
                  );
                })}
                {done && <p className="mt-1 text-right text-xs text-muted">Margin {Math.abs(g.aPts - g.bPts).toFixed(2)}</p>}
              </div>
            );
          })}
        </div>
      )}
      {high && low && (
        <p className="text-sm text-muted">🔥 Week high: <b className="text-ink">{teamByRoster.get(high.rosterId)?.teamName}</b> ({high.points.toFixed(2)}) · 🧊 Week low: <b className="text-ink">{teamByRoster.get(low.rosterId)?.teamName}</b> ({low.points.toFixed(2)})</p>
      )}
    </div>
  );
}
