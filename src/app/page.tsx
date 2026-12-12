import Link from "next/link";
import { BRACKET_PRIZES, PICKS_LOCK_AT, ROUND_POINTS, fmtET } from "@/lib/config";
import { getLeagueData, managersFrom, type Team } from "@/lib/league";
import { getLosersBracket, getMatchups, getWinnersBracket, type BracketMatch } from "@/lib/sleeper";
import { challengeGames, roundName, scorePicks, totalPossible, type Game, type Picks } from "@/lib/bracket";
import { picksState } from "@/lib/state";
import { currentUserId } from "@/lib/auth";
import { db, type PickRow } from "@/lib/db";
import { BracketPicker } from "@/components/BracketPicker";
import { Avatar, TeamChip } from "@/components/TeamChip";

export const dynamic = "force-dynamic";

function timeLeft(to: Date) {
  const ms = to.getTime() - Date.now();
  if (ms <= 0) return "";
  const d = Math.floor(ms / 86400_000);
  const h = Math.floor((ms % 86400_000) / 3600_000);
  const m = Math.floor((ms % 3600_000) / 60_000);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

export default async function PlayoffsPage() {
  const [{ league, teams, teamByRoster }, wb, lb, state, uid] = await Promise.all([
    getLeagueData(),
    getWinnersBracket(),
    getLosersBracket(),
    picksState(),
    currentUserId(),
  ]);
  const games = challengeGames(wb);
  const maxRound = Math.max(0, ...games.map((g) => g.round));
  const playoffTeams = league.settings.playoff_teams;
  const seedOf = (t?: Team) => (t && t.rank <= playoffTeams ? t.rank : undefined);
  const chip = (rid: number | null) => (rid != null ? teamByRoster.get(rid) : undefined);

  // Live scores for playoff weeks that have started.
  const firstWeek = league.settings.playoff_week_start;
  const currentWeek = league.settings.leg ?? 0;
  const weekScores = new Map<number, Map<number, number>>();
  await Promise.all(
    Array.from({ length: maxRound }, (_, i) => firstWeek + i)
      .filter((w) => w <= currentWeek)
      .map(async (w) => {
        const rows = await getMatchups(w).catch(() => []);
        weekScores.set(w, new Map(rows.map((r) => [r.roster_id, r.points ?? 0])));
      }),
  );
  const scoreFor = (g: { round: number }, rid: number | null) => {
    if (rid == null) return null;
    const v = weekScores.get(firstWeek + g.round - 1)?.get(rid);
    return v ? v : null;
  };

  const store = db();
  const allPicks: PickRow[] = await store.allPicks().catch(() => []);
  const myPicks = uid ? allPicks.find((p) => p.user_id === uid) : undefined;
  const managers = managersFrom(teams);
  const isManager = !!uid && managers.some((m) => m.userId === uid);

  const teamProps: Record<number, { teamName: string; manager: string; avatarUrl: string | null; seed?: number }> = {};
  for (const t of teams) teamProps[t.rosterId] = { teamName: t.teamName, manager: t.manager, avatarUrl: t.avatarUrl, seed: seedOf(t) };

  // Championship total for the tiebreaker once the final is decided.
  const final = games.find((g) => g.isFinal);
  const finalTotal = final?.w != null ? (scoreFor(final, final.t1) ?? 0) + (scoreFor(final, final.t2) ?? 0) : null;

  // Ranking: points, then (1) picked the right champion, then (2) closest guess of the
  // championship game's combined score. Still tied after that = split the prize.
  const champ = final?.w ?? null;
  const tbDiff = (r?: PickRow) => (finalTotal == null || r?.tiebreaker == null ? Infinity : Math.abs(r.tiebreaker - finalTotal));
  const board = managers
    .map((m) => {
      const row = allPicks.find((p) => p.user_id === m.userId);
      const picks: Picks = row?.picks ?? {};
      const gotChamp = champ != null && final != null && picks[String(final.m)] === champ;
      return { m, row, picks, gotChamp, score: scorePicks(games, picks, ROUND_POINTS), count: Object.keys(picks).length };
    })
    .sort(
      (a, b) =>
        b.score.points - a.score.points ||
        (champ != null
          ? Number(b.gotChamp) - Number(a.gotChamp) || tbDiff(a.row) - tbDiff(b.row)
          : b.score.maxPoints - a.score.maxPoints) ||
        a.m.name.localeCompare(b.m.name),
    );

  const status = state.locked
    ? { tone: "bg-panel2 text-ink", text: `🔒 Picks locked ${fmtET(PICKS_LOCK_AT)}` }
    : state.open
      ? { tone: "bg-good/20 text-good", text: `✅ Picks are open · lock in ${timeLeft(state.locksAt)} (${fmtET(state.locksAt)})` }
      : { tone: "bg-accent/20 text-accent", text: `⏳ Picks open ${fmtET(state.opensAt)}, once seeds are final` };

  return (
    <div className="space-y-6">
      <section className="card relative overflow-hidden">
        <div className="pointer-events-none absolute -right-6 -top-10 text-[9rem] opacity-10">🏆</div>
        <p className="text-sm font-semibold uppercase tracking-widest text-accent">{league.season} playoffs · Weeks {firstWeek}–{firstWeek + Math.max(maxRound, 1) - 1}</p>
        <h1 className="mt-1 text-3xl font-black tracking-tight sm:text-4xl">Playoff Bracket Challenge</h1>
        <p className="mt-2 max-w-xl text-muted">
          Everyone plays, even if your team missed the playoffs. Pick the winner of every playoff game.
          {" "}{totalPossible(games, ROUND_POINTS) || 10} points up for grabs.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${status.tone}`}>{status.text}</span>
          {BRACKET_PRIZES.map((p) => (
            <span key={p.place} className="rounded-full border border-line px-3 py-1 text-sm">{p.place}: <b>{p.prize}</b></span>
          ))}
          <Link href="/rules" className="text-sm text-muted underline">How scoring works</Link>
        </div>
      </section>

      <section>
        <h2 className="h2">The bracket {!state.locked && !state.open && <span className="text-sm font-normal text-muted">(projected until seeds lock Monday night)</span>}</h2>
        {games.length === 0 ? (
          <p className="card text-muted">Sleeper hasn&apos;t posted the playoff bracket yet. Check back after the regular season ends.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {[...new Set(games.map((g) => g.round))].map((r) => (
              <div key={r} className="space-y-3">
                <h3 className="text-sm font-bold uppercase tracking-wide text-muted">
                  {roundName(r, maxRound)} · Week {firstWeek + r - 1}
                </h3>
                {games.filter((g) => g.round === r).map((g) => (
                  <BracketGame key={g.m} g={g} chip={chip} seedOf={seedOf} scoreFor={scoreFor} />
                ))}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="h2">Your bracket</h2>
        {!uid ? (
          <p className="text-muted">
            <Link href="/login" className="btn mr-3">Log in to make picks</Link>
            Use the PIN the commissioner sent you.
          </p>
        ) : !isManager ? (
          <p className="text-muted">You&apos;re logged in but not found in this league.</p>
        ) : state.open && games.length ? (
          <BracketPicker
            games={games}
            teams={teamProps}
            initialPicks={myPicks?.picks ?? {}}
            initialTiebreaker={myPicks?.tiebreaker ?? null}
            roundPoints={ROUND_POINTS}
          />
        ) : state.locked ? (
          <MyLockedPicks games={games} picks={myPicks?.picks ?? {}} chip={chip} tiebreaker={myPicks?.tiebreaker ?? null} />
        ) : (
          <p className="text-muted">Picks open {fmtET(state.opensAt)}, after Monday night&apos;s game sets the seeds. You&apos;ll have until {fmtET(state.locksAt)}.</p>
        )}
      </section>

      <section className="card">
        <h2 className="h2">{state.locked ? "Leaderboard" : "Who's in"}</h2>
        {!state.locked ? (
          <>
            <p className="mb-3 text-sm text-muted">Everyone&apos;s picks are revealed when picks lock.</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {board.map(({ m, count, row }) => (
                <li key={m.userId} className="flex items-center justify-between rounded-xl bg-field px-3 py-2">
                  <TeamChip team={{ teamName: m.name, manager: m.name, avatarUrl: m.avatarUrl }} sub={false} />
                  <span className={`text-sm ${count === games.length && games.length && row?.tiebreaker != null ? "text-good" : "text-muted"}`}>
                    {count === 0 ? "No picks yet" : count === games.length && row?.tiebreaker != null ? "✓ Bracket in" : `${count}/${games.length} picked`}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="overflow-x-auto">
            <table className="tbl min-w-[640px]">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Manager</th>
                  <th className="text-right">Pts</th>
                  <th className="text-right">Max</th>
                  {games.map((g) => (
                    <th key={g.m} className="text-center">{g.isFinal ? "Champ" : `${g.round === maxRound - 1 ? "Semi" : `Rd ${g.round}`} · G${g.m}`}</th>
                  ))}
                  <th className="text-right">TB</th>
                </tr>
              </thead>
              <tbody>
                {board.map(({ m, picks, score, row }, i) => (
                  <tr key={m.userId} className={m.userId === uid ? "bg-accent/10" : ""}>
                    <td className="num text-muted">{i + 1}</td>
                    <td className="font-semibold">{m.name}</td>
                    <td className="num text-right text-lg font-black">{score.points}</td>
                    <td className="num text-right text-muted">{score.maxPoints}</td>
                    {games.map((g) => {
                      const p = picks[String(g.m)];
                      const t = p != null ? teamByRoster.get(p) : undefined;
                      const mark = g.w == null ? "" : p === g.w ? "ring-2 ring-good" : "opacity-40 grayscale";
                      return (
                        <td key={g.m} className="text-center" title={t?.teamName ?? "No pick"}>
                          {t ? <span className={`inline-block rounded-full ${mark}`}><Avatar team={t} size={26} /></span> : <span className="text-muted">–</span>}
                        </td>
                      );
                    })}
                    <td className="num text-right text-muted">{row?.tiebreaker ?? "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-xs text-muted">Green ring = correct. Faded = missed. Max = the most points still possible.{finalTotal != null && ` Championship total: ${finalTotal.toFixed(2)}.`}</p>
          </div>
        )}
      </section>

      <ToiletBowl lb={lb} chip={chip} firstWeek={firstWeek} />
    </div>
  );
}

function BracketGame({
  g, chip, seedOf, scoreFor,
}: {
  g: Game;
  chip: (rid: number | null) => Team | undefined;
  seedOf: (t?: Team) => number | undefined;
  scoreFor: (g: Game, rid: number | null) => number | null;
}) {
  const side = (rid: number | null, from?: number) => {
    const t = chip(rid);
    const s = scoreFor(g, rid);
    const won = g.w != null && g.w === rid;
    const lost = g.w != null && g.l === rid;
    return (
      <div className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 ${won ? "bg-good/10" : ""} ${lost ? "opacity-50" : ""}`}>
        {t ? <TeamChip team={t} /> : <span className="text-sm text-muted">Winner of game {from}</span>}
        <span className="flex items-center gap-2">
          {t && seedOf(t) && <span className="text-xs text-muted">#{seedOf(t)}</span>}
          {s != null && <span className={`num font-bold ${won ? "text-good" : ""}`}>{s.toFixed(2)}</span>}
        </span>
      </div>
    );
  };
  return (
    <div className="rounded-xl border border-line bg-panel p-2">
      <div className="mb-1 px-2 text-[11px] uppercase tracking-wide text-muted">Game {g.m}{g.isFinal ? " · 🏆 Title" : ""}</div>
      {side(g.t1, g.t1From)}
      {side(g.t2, g.t2From)}
    </div>
  );
}

function MyLockedPicks({ games, picks, chip, tiebreaker }: { games: Game[]; picks: Picks; chip: (r: number | null) => Team | undefined; tiebreaker: number | null }) {
  const s = scorePicks(games, picks, ROUND_POINTS);
  if (!Object.keys(picks).length) return <p className="text-muted">You didn&apos;t make picks this year. There&apos;s always next season.</p>;
  return (
    <div>
      <p className="mb-3">You have <b className="text-accent">{s.points}</b> points, with up to <b>{s.maxPoints}</b> still possible.</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {games.map((g) => {
          const p = picks[String(g.m)] ?? null;
          const res = g.w == null ? "⏳" : p === g.w ? "✅" : "❌";
          return (
            <li key={g.m} className="flex items-center justify-between rounded-xl bg-field px-3 py-2">
              <span className="text-xs text-muted">Game {g.m}</span>
              <TeamChip team={chip(p)} sub={false} />
              <span>{res}</span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-sm text-muted">Tiebreaker guess: {tiebreaker ?? "none"}</p>
    </div>
  );
}

function ToiletBowl({ lb, chip, firstWeek }: { lb: BracketMatch[]; chip: (r: number | null) => Team | undefined; firstWeek: number }) {
  if (!lb.length) return null;
  const rounds = [...new Set(lb.map((g) => g.r))].sort();
  return (
    <section className="card">
      <h2 className="h2">🚽 Toilet Bowl</h2>
      <p className="mb-3 text-sm text-muted">The consolation bracket for the teams that missed the playoffs. Nobody wants to win the last game here.</p>
      <div className="grid gap-3 md:grid-cols-3">
        {rounds.map((r) => (
          <div key={r} className="space-y-2">
            <h3 className="text-sm font-bold uppercase tracking-wide text-muted">Week {firstWeek + r - 1}</h3>
            {lb.filter((g) => g.r === r).map((g) => (
              <div key={g.m} className="rounded-xl border border-line bg-field p-2 text-sm">
                {g.p && <div className="mb-1 px-1 text-[11px] uppercase tracking-wide text-muted">{g.p === 1 ? "Toilet Bowl final" : `${ordinal(g.p)} place game`}</div>}
                {[g.t1, g.t2].map((rid, i) => (
                  <div key={i} className={`flex items-center justify-between rounded-lg px-1 py-1 ${g.w != null && g.w === rid ? "text-good" : ""}`}>
                    {chip(rid) ? <TeamChip team={chip(rid)} sub={false} size={22} /> : <span className="text-muted">TBD</span>}
                    {g.w != null && g.w === rid && <span className="text-xs">advances</span>}
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? "st" : n % 10 === 2 && n % 100 !== 12 ? "nd" : n % 10 === 3 && n % 100 !== 13 ? "rd" : "th"}`;
