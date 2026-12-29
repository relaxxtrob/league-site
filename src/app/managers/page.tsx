import { getLeagueData } from "@/lib/league";
import { PROFILES } from "@/lib/profiles";
import { Avatar } from "@/components/TeamChip";

export const dynamic = "force-dynamic";
export const metadata = { title: "Managers" };

export default async function ManagersPage() {
  const { teams } = await getLeagueData();
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-4xl font-bold">Managers</h1>
        <p className="mt-1 text-sm text-muted">Everyone&apos;s scouting report, straight from the league chat.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {teams.map((t) => {
          const p = (t.userId && PROFILES[t.userId]) || {};
          return (
            <article key={t.rosterId} className="card border-l-4" style={{ borderLeftColor: t.color }}>
              <div className="flex items-center gap-3">
                <Avatar team={t} size={56} />
                <div className="min-w-0">
                  {p.nickname && <div className="display text-xs tracking-[0.2em] text-accent">&ldquo;{p.nickname}&rdquo;</div>}
                  <h2 className="display truncate text-2xl leading-tight">{t.manager}</h2>
                  <div className="truncate text-xs text-muted">{t.teamName !== t.manager && `${t.teamName} · `}{t.wins}-{t.losses}{t.ties ? `-${t.ties}` : ""}</div>
                </div>
              </div>
              {p.tagline && <p className="mt-3 font-semibold">{p.tagline}</p>}
              {p.bio && <p className="mt-2 text-sm leading-relaxed text-ink/80">{p.bio}</p>}
              {p.quote && <p className="mt-3 text-sm italic text-muted">&ldquo;{p.quote}&rdquo;</p>}
              {!!p.traits?.length && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.traits.map((x) => <span key={x} className="rounded-full bg-field px-2 py-0.5 text-xs text-muted">{x}</span>)}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
