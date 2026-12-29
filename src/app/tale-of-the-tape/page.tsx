import { getLeagueData, type Team } from "@/lib/league";
import { getLosersBracket, getWinnersBracket, type BracketMatch } from "@/lib/sleeper";
import { challengeGames, roundName } from "@/lib/bracket";
import { placeLabel, playoffClock, playoffScores, resolveBracket } from "@/lib/playoffs";
import { computeStats, getSeasonWeeks, type Game as SeasonGame, type TeamStats } from "@/lib/stats";
import { MATCHUP_STORIES, PROFILES, storyKey } from "@/lib/profiles";
import { FightCard, type Fighter } from "@/components/FightCard";
import { SoundToggle } from "@/components/SoundToggle";
import { WalkoutMusic } from "@/components/WalkoutMusic";
import { ToiletDivider } from "@/components/ToiletDivider";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tale of the Tape" };

const f1 = (n: number) => n.toFixed(1);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** An auto-written preview from the season's numbers, used when there's no hand-written one. */
function autoStory(a: Team, b: Team, sa: TeamStats, sb: TeamStats, meetings: SeasonGame[], toilet = false) {
  const lines: string[] = [];
  const fav = sa.power >= sb.power ? a : b;
  const dog = fav === a ? b : a;
  if (meetings.length) {
    const winsA = meetings.filter((g) => (g.a === a.rosterId ? g.aPts > g.bPts : g.bPts > g.aPts)).length;
    const winsB = meetings.length - winsA;
    const desc = meetings
      .map((g) => {
        const [pa, pb] = g.a === a.rosterId ? [g.aPts, g.bPts] : [g.bPts, g.aPts];
        return `Week ${g.week} (${pa > pb ? a.manager : b.manager} ${f1(Math.max(pa, pb))}–${f1(Math.min(pa, pb))})`;
      })
      .join(" and ");
    lines.push(
      winsA === winsB
        ? `These two split the season series: ${desc}. This is the rubber match.`
        : `${winsA > winsB ? a.manager : b.manager} already won ${winsA > winsB ? winsA : winsB} of ${meetings.length} this year: ${desc}. ${winsA > winsB ? b.manager : a.manager} wants revenge.`,
    );
  } else {
    lines.push(`They never met in the regular season, so there's no grudge yet. That changes this week.`);
  }
  lines.push(
    `${fav.manager} comes in as the favorite with a power score of ${Math.max(sa.power, sb.power)} to ${Math.min(sa.power, sb.power)}, averaging ${f1(fav === a ? sa.avg : sb.avg)} a week against ${f1(dog === a ? sa.avg : sb.avg)} for ${dog.manager}.`,
  );
  const lucky = sa.luck > sb.luck ? { t: a, s: sa } : { t: b, s: sb };
  if (Math.abs(lucky.s.luck) >= 1) lines.push(`Watch out for ${lucky.t.manager}'s luck: about ${f1(Math.abs(lucky.s.luck))} more wins than their scores deserved. Does it hold up in December?`);
  const boom = (sa.best?.points ?? 0) > (sb.best?.points ?? 0) ? { t: a, s: sa } : { t: b, s: sb };
  if (boom.s.best) lines.push(`Biggest ceiling in the matchup: ${boom.t.manager}'s ${f1(boom.s.best.points)} in Week ${boom.s.best.week}.`);
  if (toilet) {
    const worse = sa.avg < sb.avg ? a : b;
    return {
      headline: `${a.manager} vs ${b.manager}: nobody wins, but someone loses`,
      body: `${lines.join(" ")} On paper the bigger risk of going down the drain is ${worse.manager}, who averaged ${f1(Math.min(sa.avg, sb.avg))} a week.`,
    };
  }
  const headline =
    Math.abs(sa.power - sb.power) <= 6
      ? `Coin flip: ${a.manager} vs ${b.manager}`
      : `Can ${dog.manager} pull the upset?`;
  return { headline, body: lines.join(" ") };
}

export default async function TaleOfTheTapePage() {
  const [{ league, teams, teamByRoster }, rawWb, rawLb] = await Promise.all([getLeagueData(), getWinnersBracket(), getLosersBracket().catch(() => [] as BracketMatch[])]);
  const clock = playoffClock(league, Math.max(0, ...rawWb.map((g) => g.r)) || 3);
  const scores = await playoffScores(clock);
  const wb = resolveBracket(rawWb, scores, clock);
  const lb = resolveBracket(rawLb, scores, clock);
  // Only the current week's games. Before the playoffs, preview the first round.
  const round = Math.max(1, clock.round);
  const ready = (g: BracketMatch) => g.r === round && g.t1 != null && g.t2 != null;
  const allGames = challengeGames(wb);
  const games = allGames.filter((g) => g.round === round && g.t1 != null && g.t2 != null);
  const undercard = wb.filter((g) => ready(g) && !allGames.some((x) => x.m === g.m)).sort((a, b) => (a.p ?? 9) - (b.p ?? 9));
  const maxRound = Math.max(0, ...allGames.map((g) => g.round));
  const { weeks, rows, games: season } = await getSeasonWeeks(league);
  const stats = computeStats(weeks, rows, season);
  const firstWeek = league.settings.playoff_week_start;
  const playoffTeams = league.settings.playoff_teams;

  const build = (g: { m: number; t1: number | null; t2: number | null; w: number | null }, labelText: string, { toilet = false, quiet = false } = {}) => {
      const a = teamByRoster.get(g.t1!)!;
      const b = teamByRoster.get(g.t2!)!;
      const sa = stats.teams.get(a.rosterId)!;
      const sb = stats.teams.get(b.rosterId)!;
      if (!a || !b || !sa || !sb) return null;
      const meetings = season.filter((x) => (x.a === a.rosterId && x.b === b.rosterId) || (x.a === b.rosterId && x.b === a.rosterId));
      const h2hA = stats.h2h.get(`${a.rosterId}-${b.rosterId}`) ?? { w: 0, l: 0 };
      const week = firstWeek + round - 1;
      let live: string | undefined;
      {
        const pa = scores.get(week)?.get(a.rosterId) ?? 0;
        const pb = scores.get(week)?.get(b.rosterId) ?? 0;
        if (pa || pb) live = g.w != null ? `Final: ${f1(pa)} – ${f1(pb)}` : `Live: ${f1(pa)} – ${f1(pb)}`;
      }
      // Playoff games already played this year, then the regular season before them.
      const playoffForm = (t: Team) =>
        [...wb, ...lb].filter((x) => x.r < round && x.w != null && (x.w === t.rosterId || x.l === t.rosterId)).sort((x, y) => x.r - y.r).map((x) => (x.w === t.rosterId ? "W" : "L"));
      const form = (t: Team) =>
        [...rows.filter((r) => r.rosterId === t.rosterId && r.oppPoints != null).sort((x, y) => x.week - y.week).map((r) => (r.points > (r.oppPoints ?? 0) ? "W" : "L")), ...playoffForm(t)].slice(-4).join("-") || "–";
      const playoffAvg = (t: Team) => {
        const p = Array.from({ length: round - 1 }, (_, i) => scores.get(firstWeek + i)?.get(t.rosterId) ?? 0).filter((x) => x > 0);
        return p.length ? p.reduce((x, y) => x + y, 0) / p.length : 0;
      };
      const tape = (t: Team, other: Team, s: TeamStats, o: TeamStats, h: { w: number; l: number }): Fighter["tape"] => [
        { label: "Record", value: `${t.wins}-${t.losses}${t.ties ? `-${t.ties}` : ""}` },
        { label: "Points / week", value: f1(s.avg), edge: s.avg > o.avg },
        ...(round > 1 ? [{ label: "Playoff avg", value: playoffAvg(t) ? f1(playoffAvg(t)) : "–", edge: playoffAvg(t) > playoffAvg(other) }] : []),
        { label: "Power score", value: String(s.power), edge: s.power > o.power },
        { label: "Best week", value: s.best ? f1(s.best.points) : "–", edge: (s.best?.points ?? 0) > (o.best?.points ?? 0) },
        { label: "Last 4", value: form(t) },
        { label: "Head to head", value: `${h.w}-${h.l}`, edge: h.w > h.l },
        { label: "Luck", value: `${s.luck >= 0 ? "+" : ""}${f1(s.luck)} W` },
      ];
      const fighter = (t: Team, other: Team, s: TeamStats, o: TeamStats, h: { w: number; l: number }): Fighter => ({
        teamName: t.teamName,
        manager: t.manager,
        avatarUrl: t.avatarUrl,
        color: t.color,
        seed: t.rank <= playoffTeams ? t.rank : undefined,
        record: `${t.wins}-${t.losses}`,
        ...(t.userId ? PROFILES[t.userId] : {}),
        tape: tape(t, other, s, o, h),
      });
      const story = (!toilet && MATCHUP_STORIES[storyKey(a.rosterId, b.rosterId)]) || autoStory(a, b, sa, sb, meetings, toilet);
      return {
        key: `${toilet ? "t" : "w"}${g.m}`,
        label: `${labelText} · Week ${week}`,
        quiet: toilet || quiet,
        a: fighter(a, b, sa, sb, h2hA),
        b: fighter(b, a, sb, sa, { w: h2hA.l, l: h2hA.w }),
        headline: story.headline,
        story: story.body,
        live,
      };
  };
  const cards = [
    ...games.map((g) => build(g, g.isFinal ? "🏆 Championship game" : roundName(g.round, maxRound))),
    ...undercard.map((g) => build(g, placeLabel(g) ?? "Consolation", { quiet: true })),
  ].filter((c): c is NonNullable<typeof c> => !!c);
  const lbLast = Math.max(0, ...lb.map((g) => g.r));
  const toiletCards = lb
    .filter((g) => ready(g) && (g.p === undefined || g.p === 1))
    .sort((x, y) => x.m - y.m)
    .map((g) => build(g, g.r === lbLast && g.p === 1 ? "🚽 Toilet Bowl final" : `🚽 Toilet Bowl round ${g.r}`, { toilet: true }))
    .filter((c): c is NonNullable<typeof c> => !!c);
  const week = firstWeek + round - 1;
  const isTitleWeek = round === maxRound;

  return (
    <div className="space-y-6">
      <WalkoutMusic videoId="zeKE0NHUtUw" />
      <section className="relative overflow-hidden rounded-3xl border border-accent/40 bg-[linear-gradient(180deg,#0b2a17,#0a1f12_60%,#07140c)] p-5 sm:p-8">
        <div className="turf-lines pointer-events-none absolute inset-0" />
        <div className="tott-beam tott-beam-l pointer-events-none absolute -top-1/2 left-[10%] h-[200%] w-40" />
        <div className="tott-beam tott-beam-r pointer-events-none absolute -top-1/2 right-[10%] h-[200%] w-40" />
        <div className="relative">
          <p className="display text-sm tracking-[0.25em] text-accent2">🏈 {isTitleWeek ? "Championship week" : roundName(round, maxRound)} · Week {week}</p>
          <h1 className="tott-title mt-2 select-none" aria-label="Tale of the Tape">
            <span className="tott-top display block -skew-x-12 text-4xl italic text-white sm:text-6xl">Tale of the</span>
            <span className="tott-big display block -skew-x-12 text-[6.5rem] italic leading-[0.85] sm:text-[10rem]">TAPE</span>
          </h1>
          <p className="mt-5 max-w-xl text-ink/80">{isTitleWeek ? "One game for the title, scouted" : "This week's playoff matchups, scouted"}: the numbers, the season series, and what these two have been saying in the chat.{isTitleWeek ? "" : " Next week's games show up here Tuesday morning."}</p>
          <div className="mt-4"><SoundToggle /></div>
        </div>
      </section>
      {cards.length === 0 ? (
        <p className="card text-muted">The matchups show up here once Sleeper sets the playoff bracket.</p>
      ) : (
        cards.map(({ key, ...c }) => <FightCard key={key} {...c} />)
      )}
      {toiletCards.length > 0 && (
        <>
          <ToiletDivider weeks={`Week ${week}`} />
          <div className="space-y-6 opacity-90">
            {toiletCards.map(({ key, ...c }) => <FightCard key={key} {...c} />)}
          </div>
        </>
      )}
    </div>
  );
}
