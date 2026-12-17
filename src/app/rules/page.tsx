import { AWARD_CATEGORIES, BRACKET_PRIZES, PICKS_LOCK_AT, PICKS_OPEN_AT, ROUND_POINTS, fmtET } from "@/lib/config";

export const metadata = { title: "Rules" };

export default function RulesPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black">Rules</h1>
      <section className="card space-y-2">
        <h2 className="h2">🏆 Playoff bracket challenge</h2>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li><b className="text-ink">Everyone can play</b>, including teams that missed the playoffs. You may pick against your own team.</li>
          <li>Pick the winner of every playoff game: the first round, both semifinals and the championship.</li>
          <li>Scoring: <b className="text-ink">{ROUND_POINTS[1]} point</b> per correct first-round pick, <b className="text-ink">{ROUND_POINTS[2]} points</b> per semifinal, <b className="text-ink">{ROUND_POINTS[3]} points</b> for the champion.</li>
          <li>Picks open {fmtET(PICKS_OPEN_AT)} (after Monday night sets the seeds) and <b className="text-ink">lock {fmtET(PICKS_LOCK_AT)}</b>. You can change picks as often as you like until then.</li>
          <li>Everyone&apos;s picks become visible once picks lock, not before.</li>
          <li>Ties on points are broken in this order: <b className="text-ink">1)</b> picked the right champion, <b className="text-ink">2)</b> closest guess to the combined score of the championship game (over or under doesn&apos;t matter). Still tied after that? The prize is split evenly.</li>
          <li>Prize from the league pool: <b className="text-ink">{BRACKET_PRIZES[0].prize} to one winner</b>, winner takes all.</li>
          <li>Results come from Sleeper automatically, including stat corrections. The commissioner makes the final call on anything weird.</li>
        </ul>
      </section>
      <section className="card space-y-2">
        <h2 className="h2">🗳️ End-of-year awards</h2>
        <ul className="list-disc space-y-1 pl-5 text-muted">
          <li>League voted, just for bragging rights. No money.</li>
          <li>One vote per manager per award. You can&apos;t vote for yourself. Ties are co-winners.</li>
          <li>Voting opens when bracket picks open (Tue Dec 15) and closes Wed Dec 30 at 9 PM ET. Winners are revealed right then, before the championship game.</li>
          <li>The awards: {AWARD_CATEGORIES.map((c) => `${c.emoji} ${c.name}`).join(", ")}.</li>
        </ul>
      </section>
      <section className="card space-y-2">
        <h2 className="h2">🔐 Logging in</h2>
        <p className="text-muted">Tap the personal link the commissioner DMed you and you&apos;re in, for the rest of the season on that device. On another device, pick your Sleeper name and type the 8-character code from the same message. Don&apos;t share your link: it&apos;s your login. Lost it? The commissioner can make you a new one, which also cancels the old one.</p>
      </section>
    </div>
  );
}
