import Link from "next/link";
import { getLeagueData } from "@/lib/league";
import { getLosersBracket, getMatchups, getWinnersBracket } from "@/lib/sleeper";
import { placeLabel, playoffClock, playoffScores, resolveBracket } from "@/lib/playoffs";
import { weekRows } from "@/lib/stats";
import { TeamChip } from "@/components/TeamChip";

export const dynamic = "force-dynamic";
export const metadata = { title: "Matchups" };

type Row = { a: number; b: number; aPts: number; bPts: number; label?: string; final?: boolean };

/** Shows the current week only. Past results live in the bracket, Best Games and Season stats. */
export default async function MatchupsPage() {
  const [{ league, teamByRoster }, rawWb, rawLb] = await Promise.all([getLeagueData(), getWinnersBracket(), getLosersBracket().catch(() => [])]);
  const clock = playoffClock(league, Math.max(0, ...rawWb.map((g) => g.r)) || 3);
  const isPlayoff = clock.round >= 1;

  let games: Row[];
  if (isPlayoff) {
    // Sleeper only pairs teams up once last week is official, so read the pairings from the bracket.
    const scores = await playoffScores(clock);
    const pts = (rid: number) => scores.get(clock.week)?.get(rid) ?? 0;
    const inWeek = (bracket: typeof rawWb, name: (g: (typeof rawWb)[number]) => string | undefined): Row[] =>
      resolveBracket(bracket, scores, clock)
        .filter((g) => g.r === clock.round && g.t1 != null && g.t2 != null)
        .sort((x, y) => (x.p ?? 0) - (y.p ?? 0) || x.m - y.m)
        .map((g) => ({ a: g.t1!, b: g.t2!, aPts: pts(g.t1!), bPts: pts(g.t2!), label: name(g), final: g.w != null }));
    games = [
      ...inWeek(rawWb, (g) => placeLabel(g) ?? "Playoffs"),
      ...inWeek(rawLb, (g) => (g.p === 1 ? "🚽 Toilet Bowl final" : "🚽 Toilet Bowl")),
    ];
  } else {
    games = weekRows(clock.week, await getMatchups(clock.week)).games;
  }

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-black">This week&apos;s matchups</h1>
      <h2 className="h2">Week {clock.week}</h2>
      {games.length === 0 ? (
        <p className="card text-muted">No matchups for this week yet.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {games.map((g) => {
            const started = g.aPts > 0 || g.bPts > 0;
            return (
              <div key={`${g.a}-${g.b}`} className={`card p-3 ${g.label?.includes("Championship") ? "border-accent/60" : ""}`}>
                <div className="mb-1 flex justify-between text-[11px] uppercase tracking-widest text-muted">
                  <span>{g.label}</span>
                  <span className={started && !g.final ? "text-accent2" : ""}>{g.final ? "Final" : started ? "● Live" : "Not started"}</span>
                </div>
                {[
                  { rid: g.a, pts: g.aPts },
                  { rid: g.b, pts: g.bPts },
                ].map((s) => {
                  const ahead = started && s.pts === Math.max(g.aPts, g.bPts) && g.aPts !== g.bPts;
                  return (
                    <div key={s.rid} className="flex items-center justify-between gap-2 py-1">
                      <TeamChip team={teamByRoster.get(s.rid)} />
                      <span className={`num text-lg font-bold ${ahead ? "text-good" : "text-muted"}`}>{started ? s.pts.toFixed(2) : "–"}</span>
                    </div>
                  );
                })}
                {started && <p className="mt-1 text-right text-xs text-muted">Margin {Math.abs(g.aPts - g.bPts).toFixed(2)}</p>}
              </div>
            );
          })}
        </div>
      )}
      {isPlayoff && (
        <p className="text-sm text-muted">
          <Link href="/tale-of-the-tape" className="underline">Tale of the Tape</Link> has the full breakdown. Earlier rounds are in <Link href="/" className="underline">the bracket</Link>.
        </p>
      )}
    </div>
  );
}
