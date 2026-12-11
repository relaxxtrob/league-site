import { getLeagueData } from "@/lib/league";
import { TeamChip } from "@/components/TeamChip";

export const dynamic = "force-dynamic";
export const metadata = { title: "Standings" };

export default async function StandingsPage() {
  const { league, teams } = await getLeagueData();
  const cut = league.settings.playoff_teams;
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-black">Standings</h1>
      <div className="card overflow-x-auto">
        <table className="tbl min-w-[520px]">
          <thead>
            <tr>
              <th>#</th><th>Team</th><th className="text-right">Record</th><th className="text-right">PF</th><th className="text-right">PA</th><th className="text-right">Diff</th><th className="text-right">Streak</th>
            </tr>
          </thead>
          <tbody>
            {teams.map((t) => (
              <tr key={t.rosterId} className={t.rank === cut ? "[&>td]:border-b-2 [&>td]:border-b-accent" : ""}>
                <td className="num text-muted">{t.rank}</td>
                <td><TeamChip team={t} /></td>
                <td className="num text-right font-semibold">{t.wins}-{t.losses}{t.ties ? `-${t.ties}` : ""}</td>
                <td className="num text-right">{t.pf.toFixed(2)}</td>
                <td className="num text-right text-muted">{t.pa.toFixed(2)}</td>
                <td className={`num text-right ${t.pf - t.pa >= 0 ? "text-good" : "text-bad"}`}>{(t.pf - t.pa > 0 ? "+" : "") + (t.pf - t.pa).toFixed(1)}</td>
                <td className={`num text-right ${t.streak.endsWith("W") ? "text-good" : t.streak.endsWith("L") ? "text-bad" : "text-muted"}`}>{t.streak || "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-muted">Top {cut} make the playoffs (gold line). Ties broken by points for. Seeds 1 and 2 get a first-round bye.</p>
      </div>
    </div>
  );
}
