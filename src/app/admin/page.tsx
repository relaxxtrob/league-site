import { adminClearPicks, adminLogout, adminSetSetting } from "@/app/actions";
import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { getLeagueData, managersFrom } from "@/lib/league";
import { awardsIsAuto, awardsStatus, picksState } from "@/lib/state";
import { AWARDS_REVEAL_AT, fmtET } from "@/lib/config";
import { AdminLogin } from "@/components/AdminLogin";
import { AdminPins } from "@/components/AdminPins";
import { AdminPicksPreview } from "@/components/AdminPicksPreview";
import { getWinnersBracket } from "@/lib/sleeper";
import { challengeGames } from "@/lib/bracket";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false } };

function SettingButton({ k, v, label, active }: { k: string; v: string; label: string; active: boolean }) {
  return (
    <form action={adminSetSetting} className="inline">
      <input type="hidden" name="key" value={k} />
      <input type="hidden" name="value" value={v} />
      <button className={active ? "btn" : "btn-ghost"} disabled={active}>{label}</button>
    </form>
  );
}

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return (
      <div className="mx-auto max-w-sm card">
        <h1 className="mb-3 text-2xl font-black">Commissioner</h1>
        <AdminLogin />
      </div>
    );
  }
  const store = db();
  const [{ teams, teamByRoster }, rows, picks, pState, aStatus, aAuto, wb] = await Promise.all([getLeagueData(), store.listManagers(), store.allPicks(), picksState(), awardsStatus(), awardsIsAuto(), getWinnersBracket()]);
  const games = challengeGames(wb);
  const managers = managersFrom(teams);
  const now = new Date();
  const list = managers.map((m) => {
    const r = rows.find((x) => x.user_id === m.userId);
    return { userId: m.userId, name: m.name, hasPin: !!r?.pin_hash, locked: !!r?.locked_until && new Date(r.locked_until) > now };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black">Commissioner tools</h1>
        <form action={adminLogout}><button className="btn-ghost">Leave admin</button></form>
      </div>
      {!process.env.SUPABASE_URL && (
        <p className="rounded-xl bg-accent/15 p-3 text-sm text-accent">Supabase isn&apos;t connected, so data is saved to a local test file. That&apos;s fine on your computer but not on the live site.</p>
      )}

      <section className="card">
        <h2 className="h2">🔑 Login links</h2>
        <p className="mb-3 text-sm text-muted">Make a personal login link for each manager and DM it to them. Making a new link logs that person out everywhere, cancels the old link, and unlocks a locked account.</p>
        <AdminPins managers={list} />
      </section>

      <section className="card space-y-3">
        <h2 className="h2">🏆 Bracket picks</h2>
        <p className="text-sm text-muted">
          Status: <b className="text-ink">{pState.locked ? "locked" : pState.open ? "open" : "not open yet"}</b>. Opens on its own {fmtET(pState.opensAt)}; locks {fmtET(pState.locksAt)}.
        </p>
        {!pState.locked && (
          <div className="flex flex-wrap gap-2">
            <SettingButton k="picks_open" v="yes" label="Open picks now" active={pState.forced} />
            <SettingButton k="picks_open" v="no" label="Wait for the scheduled time" active={!pState.forced} />
          </div>
        )}
        <p className="text-xs text-muted">Only open early once Sleeper shows the final seeds, or picks may point at the wrong teams.</p>
        <table className="tbl">
          <thead><tr><th>Manager</th><th>Picks</th><th>Last saved</th><th /></tr></thead>
          <tbody>
            {managers.map((m) => {
              const p = picks.find((x) => x.user_id === m.userId);
              return (
                <tr key={m.userId}>
                  <td>{m.name}</td>
                  <td className="text-sm">{p ? `${Object.keys(p.picks).length} games, TB ${p.tiebreaker ?? "–"}` : <span className="text-muted">none</span>}</td>
                  <td className="text-xs text-muted">{p ? fmtET(new Date(p.updated_at)) : ""}</td>
                  <td className="text-right">
                    {p && (
                      <form action={adminClearPicks}>
                        <input type="hidden" name="userId" value={m.userId} />
                        <button className="btn-ghost text-bad">Clear</button>
                      </form>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="card">
        <h2 className="h2">👀 Who picked who</h2>
        <AdminPicksPreview games={games} managers={managers} picks={picks} teamByRoster={teamByRoster} />
      </section>

      <section className="card space-y-3">
        <h2 className="h2">🗳️ Awards voting</h2>
        <p className="text-sm text-muted">
          Status: <b className="text-ink">{aStatus}</b>. On automatic, voting opens with bracket picks and results are revealed {fmtET(AWARDS_REVEAL_AT)}, before the championship.
        </p>
        <div className="flex flex-wrap gap-2">
          <SettingButton k="awards_status" v="auto" label="Automatic (recommended)" active={aAuto} />
          <SettingButton k="awards_status" v="closed" label="Closed" active={!aAuto && aStatus === "closed"} />
          <SettingButton k="awards_status" v="open" label="Open voting" active={!aAuto && aStatus === "open"} />
          <SettingButton k="awards_status" v="revealed" label="Close and reveal results" active={!aAuto && aStatus === "revealed"} />
        </div>
      </section>
    </div>
  );
}
