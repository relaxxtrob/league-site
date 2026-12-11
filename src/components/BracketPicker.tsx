"use client";
import { startTransition, useActionState, useMemo, useState } from "react";
import { savePicks, type FormState } from "@/app/actions";
import { cleanPicks, optionsFor, roundName, type Game, type Picks } from "@/lib/bracket";
import { TeamChip, type ChipTeam } from "./TeamChip";

type T = ChipTeam & { seed?: number };

export function BracketPicker({
  games, teams, initialPicks, initialTiebreaker, roundPoints,
}: {
  games: Game[];
  teams: Record<number, T>;
  initialPicks: Picks;
  initialTiebreaker: number | null;
  roundPoints: Record<number, number>;
}) {
  const [picks, setPicks] = useState<Picks>(() => cleanPicks(games, initialPicks));
  const [tb, setTb] = useState(initialTiebreaker?.toString() ?? "");
  const [state, action, pending] = useActionState<FormState, FormData>(savePicks, {});
  const maxRound = Math.max(...games.map((g) => g.round));
  const rounds = useMemo(() => [...new Set(games.map((g) => g.round))].sort(), [games]);
  const done = Object.keys(picks).length;
  const finalGame = games.find((g) => g.isFinal);
  const champ = finalGame ? picks[String(finalGame.m)] : undefined;

  const choose = (m: number, rosterId: number) => setPicks((p) => cleanPicks(games, { ...p, [String(m)]: rosterId }));

  return (
    <form
      // Submit by hand so React does not reset the form fields after each save.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-4">
      <input type="hidden" name="picks" value={JSON.stringify(picks)} />
      <div className="grid gap-4 md:grid-cols-3">
        {rounds.map((r) => (
          <div key={r} className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h3 className="font-bold">{roundName(r, maxRound)}</h3>
              <span className="text-xs text-muted">{roundPoints[r] ?? 1} pt{(roundPoints[r] ?? 1) > 1 ? "s" : ""} each</span>
            </div>
            {games.filter((g) => g.round === r).map((g) => {
              const opts = optionsFor(g, picks);
              return (
                <div key={g.m} className="rounded-xl border border-line bg-field p-2">
                  {opts.map((rid, i) => {
                    const picked = rid != null && picks[String(g.m)] === rid;
                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={rid == null}
                        onClick={() => rid != null && choose(g.m, rid)}
                        aria-pressed={picked}
                        className={`mb-1 flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left last:mb-0 transition ${
                          picked ? "bg-accent/20 ring-2 ring-accent" : "hover:bg-panel2"
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        {rid != null ? <TeamChip team={teams[rid]} /> : <span className="px-1 text-sm text-muted">Pick the earlier game first</span>}
                        <span className="flex items-center gap-2">
                          {rid != null && teams[rid]?.seed && <span className="text-xs text-muted">#{teams[rid].seed}</span>}
                          {picked && <span className="text-accent">✓</span>}
                        </span>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="card flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex-1">
          <span className="mb-1 block text-sm font-semibold">Tiebreaker: combined points in the championship game</span>
          <input name="tiebreaker" inputMode="numeric" pattern="[0-9]*" className="input num" placeholder="e.g. 245" value={tb} onChange={(e) => setTb(e.target.value.replace(/\D/g, "").slice(0, 3))} />
        </label>
        <button className="btn sm:w-48" disabled={pending}>{pending ? "Saving…" : "Save my bracket"}</button>
      </div>
      <p className="text-sm text-muted">
        {done}/{games.length} games picked{champ && teams[champ] ? <> · Your champ: <b className="text-ink">{teams[champ].teamName}</b></> : null}
      </p>
      {state.error && <p className="rounded-xl bg-bad/15 p-3 text-sm text-bad">{state.error}</p>}
      {state.message && <p className="rounded-xl bg-good/15 p-3 text-sm text-good">{state.message}</p>}
    </form>
  );
}
