import { getLeagueData, type Team } from "@/lib/league";
import { getLosersBracket, getMatchups, getWinnersBracket, type BracketMatch } from "@/lib/sleeper";
import { challengeGames, roundName } from "@/lib/bracket";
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
  const [{ league, teams, teamByRoster }, wb, lb] = await Promise.all([getLeagueData(), getWinnersBracket(), getLosersBracket().catch(() => [] as BracketMatch[])]);
  const games = challengeGames(wb).filter((g) => g.t1 != null && g.t2 != null);
  const maxRound = Math.max(0, ...challengeGames(wb).map((g) => g.round));
  const { weeks, rows, games: season } = await getSeasonWeeks(league);
  const stats = computeStats(weeks, rows, season);
  const firstWeek = league.settings.playoff_week_start;
  const currentWeek = league.settings.leg ?? 0;
  const playoffTeams = league.settings.playoff_teams;

  const build = async (g: { m: number; t1: number | null; t2: number | null; w: number | null }, round: number, labelText: string, toilet = false) => {
      const a = teamByRoster.get(g.t1!)!;
      const b = teamByRoster.get(g.t2!)!;
      const sa = stats.teams.get(a.rosterId)!;
      const sb = stats.teams.get(b.rosterId)!;
      if (!a || !b || !sa || !sb) return null;
      const meetings = season.filter((x) => (x.a === a.rosterId && x.b === b.rosterId) || (x.a === b.rosterId && x.b === a.rosterId));
      const h2hA = stats.h2h.get(`${a.rosterId}-${b.rosterId}`) ?? { w: 0, l: 0 };
      const week = firstWeek + round - 1;
      let live: string | undefined;
      if (week <= currentWeek) {
        const m = await getMatchups(week).catch(() => []);
        const pa = m.find((x) => x.roster_id === a.rosterId)?.points ?? 0;
        const pb = m.find((x) => x.roster_id === b.rosterId)?.points ?? 0;
        if (pa || pb) live = g.w != null ? `Final: ${f1(pa)} – ${f1(pb)}` : `Live: ${f1(pa)} – ${f1(pb)}`;
      }
      const recent = (t: Team) => rows.filter((r) => r.rosterId === t.rosterId && r.oppPoints != null).sort((x, y) => y.week - x.week).slice(0, 4);
      const form = (t: Team) => recent(t).map((r) => (r.points > (r.oppPoints ?? 0) ? "W" : "L")).reverse().join("-") || "–";
      const tape = (t: Team, s: TeamStats, o: TeamStats, h: { w: number; l: number }): Fighter["tape"] => [
        { label: "Record", value: `${t.wins}-${t.losses}${t.ties ? `-${t.ties}` : ""}` },
        { label: "Points / week", value: f1(s.avg), edge: s.avg > o.avg },
        { label: "Power score", value: String(s.power), edge: s.power > o.power },
        { label: "Best week", value: s.best ? f1(s.best.points) : "–", edge: (s.best?.points ?? 0) > (o.best?.points ?? 0) },
        { label: "Last 4", value: form(t) },
        { label: "Head to head", value: `${h.w}-${h.l}`, edge: h.w > h.l },
        { label: "Luck", value: `${s.luck >= 0 ? "+" : ""}${f1(s.luck)} W` },
      ];
      const fighter = (t: Team, s: TeamStats, o: TeamStats, h: { w: number; l: number }): Fighter => ({
        teamName: t.teamName,
        manager: t.manager,
        avatarUrl: t.avatarUrl,
        color: t.color,
        seed: t.rank <= playoffTeams ? t.rank : undefined,
        record: `${t.wins}-${t.losses}`,
        ...(t.userId ? PROFILES[t.userId] : {}),
        tape: tape(t, s, o, h),
      });
      const story = (!toilet && MATCHUP_STORIES[storyKey(a.rosterId, b.rosterId)]) || autoStory(a, b, sa, sb, meetings, toilet);
      return {
        key: `${toilet ? "t" : "w"}${g.m}`,
        label: `${labelText} · Week ${week}`,
        quiet: toilet,
        a: fighter(a, sa, sb, h2hA),
        b: fighter(b, sb, sa, { w: h2hA.l, l: h2hA.w }),
        headline: story.headline,
        story: story.body,
        live,
      };
  };
  const cards = await Promise.all(games.map((g) => build(g, g.round, `${roundName(g.round, maxRound)}${g.isFinal ? " · 🏆 Title bout" : ""}`)));
  const lbRounds = [...new Set(lb.map((g) => g.r))].sort((x, y) => x - y);
  const lbMin = lbRounds[0] ?? 1;
  const toiletCards = (
    await Promise.all(
      lb
        .filter((g) => g.t1 != null && g.t2 != null && (g.p === undefined || g.p === 1))
        .sort((x, y) => x.r - y.r || x.m - y.m)
        .map((g) => {
          const round = g.r - lbMin + 1;
          const last = g.r === lbRounds[lbRounds.length - 1];
          return build(g, round, last && g.p === 1 ? "🚽 Toilet Bowl final" : `🚽 Toilet Bowl round ${round}`, true);
        }),
    )
  ).filter((c): c is NonNullable<typeof c> => !!c);
  const lbWeeks = lbRounds.length ? `Weeks ${firstWeek}–${firstWeek + lbRounds.length - 1}` : "";

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-accent/40 bg-[linear-gradient(135deg,#1d0a12,#0f1420_55%,#1a1205)] p-5 sm:p-8">
        <div className="tott-beam tott-beam-l pointer-events-none absolute -top-1/2 left-[10%] h-[200%] w-40" />
        <div className="tott-beam tott-beam-r pointer-events-none absolute -top-1/2 right-[10%] h-[200%] w-40" />
        <div className="stripes pointer-events-none absolute inset-0" />
        <div className="relative">
          <p className="display text-sm tracking-[0.25em] text-accent2">Main event · Weeks {firstWeek}–{firstWeek + Math.max(maxRound, 1) - 1}</p>
          <h1 className="tott-title mt-2 select-none" aria-label="Tale of the Tape">
            <span className="tott-top display block -skew-x-12 text-4xl italic text-white sm:text-6xl">Tale of the</span>
            <span className="tott-big display block -skew-x-12 text-[6.5rem] italic leading-[0.85] sm:text-[10rem]">TAPE</span>
          </h1>
          <p className="mt-5 max-w-xl text-ink/80">Every playoff matchup, broken down: the numbers, the season series, and what these two have been saying in the chat. Updates by itself as the bracket moves.</p>
          <div className="mt-4 flex flex-col items-start gap-3"><WalkoutMusic videoId="zeKE0NHUtUw" /><SoundToggle /></div>
        </div>
      </section>
      {cards.filter(Boolean).length === 0 ? (
        <p className="card text-muted">The matchups show up here once Sleeper sets the playoff bracket.</p>
      ) : (
        cards.filter((c): c is NonNullable<typeof c> => !!c).map(({ key, ...c }) => <FightCard key={key} {...c} />)
      )}
      {toiletCards.length > 0 && (
        <>
          <ToiletDivider weeks={lbWeeks} />
          <div className="space-y-6 opacity-90">
            {toiletCards.map(({ key, ...c }) => <FightCard key={key} {...c} />)}
          </div>
        </>
      )}
    </div>
  );
}
