// Admin-only: everyone's bracket picks before they're revealed at lock.
// Rendered only from /admin, after the admin check, so nothing here reaches managers early.
import { roundName, type Game } from "@/lib/bracket";
import type { PickRow } from "@/lib/db";
import type { Team } from "@/lib/league";
import { Avatar } from "./TeamChip";

type Manager = { userId: string; name: string };

export function AdminPicksPreview({
  games, managers, picks, teamByRoster,
}: {
  games: Game[];
  managers: Manager[];
  picks: PickRow[];
  teamByRoster: Map<number, Team>;
}) {
  if (!games.length) return <p className="text-sm text-muted">No bracket from Sleeper yet.</p>;
  const maxRound = Math.max(...games.map((g) => g.round));
  const rows = managers.map((m) => ({ m, row: picks.find((p) => p.user_id === m.userId) }));
  const entered = rows.filter((r) => r.row && Object.keys(r.row.picks).length > 0);
  const label = (rid: number) => {
    const t = teamByRoster.get(rid);
    return t ? `${t.manager}${t.rank ? ` (${t.rank})` : ""}` : `Team ${rid}`;
  };

  // For each game: which team each manager picked, grouped by team, most popular first.
  const tallies = games.map((g) => {
    const by = new Map<number, string[]>();
    for (const { m, row } of entered) {
      const p = row!.picks[String(g.m)];
      if (p == null) continue;
      by.set(p, [...(by.get(p) ?? []), m.name]);
    }
    const sides = [...by.entries()].sort((a, b) => b[1].length - a[1].length);
    return { g, sides, total: sides.reduce((s, [, n]) => s + n.length, 0) };
  });

  const tbs = entered.map((r) => r.row!.tiebreaker).filter((n): n is number => n != null).sort((a, b) => a - b);

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Only you can see this. Managers see everyone&apos;s picks when picks lock. {entered.length} of {managers.length} have picks in.
        {tbs.length > 0 && ` Tiebreaker guesses run ${tbs[0]} to ${tbs[tbs.length - 1]}.`}
      </p>

      <div className="grid gap-3 md:grid-cols-2">
        {tallies.map(({ g, sides, total }) => (
          <div key={g.m} className="rounded-xl bg-field p-3">
            <div className="mb-2 text-xs uppercase tracking-widest text-muted">
              {g.isFinal ? "Champion" : `${roundName(g.round, maxRound)} · game ${g.m}`}
              {g.round === 1 && g.t1 != null && g.t2 != null && ` · ${label(g.t1)} vs ${label(g.t2)}`}
            </div>
            {sides.length === 0 ? (
              <p className="text-sm text-muted">No picks yet</p>
            ) : (
              <ul className="space-y-1.5">
                {sides.map(([rid, names]) => {
                  const t = teamByRoster.get(rid);
                  const pct = Math.round((names.length / total) * 100);
                  return (
                    <li key={rid} className="flex items-start gap-2">
                      <Avatar team={t} size={22} />
                      <div className="min-w-0 flex-1">
                        <div className="flex justify-between text-sm font-semibold">
                          <span>{label(rid)}</span>
                          <span className="num">{names.length} · {pct}%</span>
                        </div>
                        <div className="text-xs text-muted">{names.join(", ")}</div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="tbl min-w-[640px]">
          <thead>
            <tr>
              <th>Manager</th>
              {games.map((g) => (
                <th key={g.m} className="text-center">{g.isFinal ? "Champ" : `${g.round === maxRound - 1 ? "Semi" : `Rd ${g.round}`} · G${g.m}`}</th>
              ))}
              <th className="text-right">TB</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ m, row }) => (
              <tr key={m.userId}>
                <td className="font-semibold">{m.name}</td>
                {games.map((g) => {
                  const p = row?.picks[String(g.m)];
                  return <td key={g.m} className="text-center text-sm">{p != null ? label(p) : <span className="text-muted">–</span>}</td>;
                })}
                <td className="num text-right text-muted">{row?.tiebreaker ?? "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted">Numbers in parentheses are seeds.</p>
    </div>
  );
}
