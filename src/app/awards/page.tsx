import Link from "next/link";
import { AWARD_CATEGORIES } from "@/lib/config";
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
    const unlucky = [...teams].sort((a, c) => c.pa - a.pa)[0];
    if (unlucky) auto.push({ emoji: "🌧️", name: "Unluckiest (most points against)", rid: unlucky.rosterId, detail: `${unlucky.pa.toFixed(2)} scored against them` });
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
          {status === "closed" ? "🗳️ Voting opens during championship week" : status === "open" ? `🗳️ Voting is open · ${voters.size}/${managers.length} have voted` : "🎉 Results are in"}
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
          <h2 className="h2">📊 Stat awards (no vote needed)</h2>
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
