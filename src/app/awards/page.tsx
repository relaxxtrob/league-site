import Link from "next/link";
import { AWARD_CATEGORIES, AWARDS_REVEAL_AT, fmtET } from "@/lib/config";
import { getLeagueData, managersFrom } from "@/lib/league";
import { computeStats, getSeasonWeeks } from "@/lib/stats";
import { awardsStatus } from "@/lib/state";
import { currentUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { VoteForm } from "@/components/VoteForm";
import { TeamChip } from "@/components/TeamChip";

export const dynamic = "force-dynamic";
export const metadata = { title: "Awards" };

export default async function AwardsPage() {
  const [{ league, teams, teamByRoster }, status, uid] = await Promise.all([getLeagueData(), awardsStatus(), currentUserId()]);
  const managers = managersFrom(teams);
  const nameOf = (userId: string) => managers.find((m) => m.userId === userId);
  const { weeks, rows, games } = await getSeasonWeeks(league);
  const s = weeks.length ? computeStats(weeks, rows, games) : null;
  const t = (rid: number) => teamByRoster.get(rid);

  const auto: { emoji: string; name: string; rid: number; detail: string }[] = [];
  if (s) {
    const hi = s.highs[0];
    const lo = s.lows[0];
    const blow = s.blowouts[0];
    const close = s.closest[0];
    if (hi) auto.push({ emoji: "🚀", name: "Highest score", rid: hi.rosterId, detail: `${hi.points.toFixed(2)} in week ${hi.week}` });
    if (lo) auto.push({ emoji: "🪦", name: "Lowest score", rid: lo.rosterId, detail: `${lo.points.toFixed(2)} in week ${lo.week}` });
    if (blow) {
      const loser = blow.aPts < blow.bPts ? blow.a : blow.b;
      auto.push({ emoji: "💥", name: "Biggest beatdown received", rid: loser, detail: `lost by ${blow.margin.toFixed(2)} in week ${blow.week}` });
    }
    if (close) {
      const loser = close.aPts < close.bPts ? close.a : close.b;
      auto.push({ emoji: "😭", name: "Heartbreak loss", rid: loser, detail: `lost by ${close.margin.toFixed(2)} in week ${close.week}` });
    }
    if (s.hasBench) {
      const b = [...s.teams.values()].sort((a, c) => c.benchTotal - a.benchTotal)[0];
      auto.push({ emoji: "🪑", name: "Sir Bench-a-Lot", rid: b.rosterId, detail: `${b.benchTotal.toFixed(1)} points left on the bench` });
    }
    const ts = [...s.teams.values()];
    const sd = (rid: number) => {
      const p = rows.filter((r) => r.rosterId === rid).map((r) => r.points);
      const m = p.reduce((a, b) => a + b, 0) / p.length;
      return Math.sqrt(p.reduce((a, x) => a + (x - m) ** 2, 0) / p.length);
    };
    const lucky = [...ts].sort((a, c) => c.luck - a.luck)[0];
    if (lucky && lucky.luck > 0) auto.push({ emoji: "🍀", name: "Horseshoe award (luckiest)", rid: lucky.rosterId, detail: `${lucky.luck.toFixed(1)} more wins than their scoring deserved` });
    const robbed = [...ts].sort((a, c) => a.luck - c.luck)[0];
    if (robbed && robbed.luck < 0) auto.push({ emoji: "🥷", name: "Got robbed (unluckiest by all-play)", rid: robbed.rosterId, detail: `${Math.abs(robbed.luck).toFixed(1)} fewer wins than their scoring deserved` });
    const allPlay = [...ts].sort((a, c) => c.allPlayPct - a.allPlayPct)[0];
    if (allPlay) auto.push({ emoji: "👑", name: "Best team on paper (all-play)", rid: allPlay.rosterId, detail: `${allPlay.allPlayW}-${allPlay.allPlayL} if they played everyone every week` });
    const bySd = [...ts].map((x) => ({ rid: x.rosterId, sd: sd(x.rosterId) })).sort((a, c) => a.sd - c.sd);
    if (bySd.length) {
      auto.push({ emoji: "🧊", name: "Mr. Consistent", rid: bySd[0].rid, detail: `weekly scores swing only ±${bySd[0].sd.toFixed(1)}` });
      const wild = bySd[bySd.length - 1];
      auto.push({ emoji: "🎢", name: "Rollercoaster", rid: wild.rid, detail: `weekly scores swing ±${wild.sd.toFixed(1)}, most in the league` });
    }
    const losses = games.map((g) => (g.aPts < g.bPts ? { rid: g.a, pts: g.aPts, week: g.week } : { rid: g.b, pts: g.bPts, week: g.week }));
    const wins = games.map((g) => (g.aPts >= g.bPts ? { rid: g.a, pts: g.aPts, week: g.week } : { rid: g.b, pts: g.bPts, week: g.week }));
    const hiLoss = [...losses].sort((a, c) => c.pts - a.pts)[0];
    if (hiLoss) auto.push({ emoji: "🤬", name: "Wrong week (highest losing score)", rid: hiLoss.rid, detail: `scored ${hiLoss.pts.toFixed(2)} and lost in week ${hiLoss.week}` });
    const loWin = [...wins].sort((a, c) => a.pts - c.pts)[0];
    if (loWin) auto.push({ emoji: "🎟️", name: "Stole one (lowest winning score)", rid: loWin.rid, detail: `won with ${loWin.pts.toFixed(2)} in week ${loWin.week}` });
    const unlucky = [...teams].sort((a, c) => c.pa - a.pa)[0];
    if (unlucky) auto.push({ emoji: "🌧️", name: "Schedule from hell (most points against)", rid: unlucky.rosterId, detail: `${unlucky.pa.toFixed(2)} scored against them` });
  }

  const store = db();
  const allVotes = status === "closed" ? [] : await store.allVotes().catch(() => []);
  const myVotes = Object.fromEntries(allVotes.filter((v) => v.user_id === uid).map((v) => [v.category, v.nominee_id]));
  const voters = new Set(allVotes.map((v) => v.user_id));

  return (
    <div className="space-y-6">
      <section className="card">
        <p className="text-sm font-semibold uppercase tracking-widest text-accent">{league.season} season</p>
        <h1 className="text-3xl font-black">End-of-year awards</h1>
        <p className="mt-1 text-muted">League voted, bragging rights only. One vote per award, no voting for yourself.</p>
        <p className="mt-3 inline-block rounded-full bg-panel2 px-3 py-1 text-sm font-semibold">
          {status === "closed" ? "🗳️ Voting opens when bracket picks open" : status === "open" ? `🗳️ Voting is open until ${fmtET(AWARDS_REVEAL_AT)} · ${voters.size}/${managers.length} have voted` : "🎉 Results are in"}
        </p>
      </section>

      {status === "open" &&
        (uid && nameOf(uid) ? (
          <section className="card">
            <h2 className="h2">Your ballot</h2>
            <VoteForm
              categories={AWARD_CATEGORIES}
              nominees={managers.filter((m) => m.userId !== uid).map((m) => ({ userId: m.userId, label: m.teamName !== m.name ? `${m.name} (${m.teamName})` : m.name }))}
              myVotes={myVotes}
            />
          </section>
        ) : (
          <section className="card"><Link href="/login?next=/awards" className="btn">Log in to vote</Link></section>
        ))}

      {status === "revealed" && (
        <section className="grid gap-3 md:grid-cols-2">
          {AWARD_CATEGORIES.map((c) => {
            const counts = new Map<string, number>();
            for (const v of allVotes.filter((v) => v.category === c.id)) counts.set(v.nominee_id, (counts.get(v.nominee_id) ?? 0) + 1);
            const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
            const top = sorted[0]?.[1] ?? 0;
            const winners = sorted.filter(([, n]) => n === top && top > 0);
            return (
              <div key={c.id} className="card">
                <h3 className="font-bold">{c.emoji} {c.name}</h3>
                <p className="mb-2 text-sm text-muted">{c.blurb}</p>
                {winners.length ? (
                  <div className="space-y-1">
                    {winners.map(([id]) => {
                      const m = nameOf(id);
                      return <div key={id} className="flex items-center justify-between rounded-xl bg-accent/15 px-3 py-2"><TeamChip team={m ? { teamName: m.name, manager: m.name, avatarUrl: m.avatarUrl } : null} sub={false} /><b>🏆 {top} vote{top > 1 ? "s" : ""}</b></div>;
                    })}
                    {sorted.filter(([, n]) => n < top).slice(0, 3).map(([id, n]) => (
                      <div key={id} className="flex justify-between px-3 text-sm text-muted"><span>{nameOf(id)?.name}</span><span>{n}</span></div>
                    ))}
                  </div>
                ) : <p className="text-sm text-muted">No votes.</p>}
              </div>
            );
          })}
        </section>
      )}

      {status === "closed" && (
        <section className="card">
          <h2 className="h2">The ballot</h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {AWARD_CATEGORIES.map((c) => (
              <li key={c.id} className="rounded-xl bg-field p-3"><b>{c.emoji} {c.name}</b><p className="text-sm text-muted">{c.blurb}</p></li>
            ))}
          </ul>
        </section>
      )}

      {auto.length > 0 && (
        <section className="card">
          <h2 className="h2">📊 Stat awards</h2>
          <p className="mb-3 text-sm text-muted">Straight from the regular-season numbers. Use them as receipts when you vote.</p>
          <ul className="grid gap-2 md:grid-cols-2">
            {auto.map((a) => (
              <li key={a.name} className="flex items-center justify-between gap-3 rounded-xl bg-field p-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold">{a.emoji} {a.name}</p>
                  <p className="text-xs text-muted">{a.detail}</p>
                </div>
                <TeamChip team={t(a.rid)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
