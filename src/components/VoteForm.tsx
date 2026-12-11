"use client";
import { startTransition, useActionState, useState } from "react";
import { saveVotes, type FormState } from "@/app/actions";
import type { AwardCategory } from "@/lib/config";

export function VoteForm({
  categories, nominees, myVotes,
}: {
  categories: AwardCategory[];
  nominees: { userId: string; label: string }[];
  myVotes: Record<string, string>;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveVotes, {});
  const [votes, setVotes] = useState<Record<string, string>>(myVotes);
  return (
    <form
      // Submit by hand so React does not reset the form fields after each save.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        {categories.map((c) => (
          <label key={c.id} className="block rounded-xl border border-line bg-field p-3">
            <span className="block font-bold">{c.emoji} {c.name}</span>
            <span className="mb-2 block text-sm text-muted">{c.blurb}</span>
            <select name={c.id} value={votes[c.id] ?? ""} onChange={(e) => setVotes((v) => ({ ...v, [c.id]: e.target.value }))} className="input">
              <option value="">No vote</option>
              {nominees.map((n) => <option key={n.userId} value={n.userId}>{n.label}</option>)}
            </select>
          </label>
        ))}
      </div>
      {state.error && <p className="rounded-xl bg-bad/15 p-3 text-sm text-bad">{state.error}</p>}
      {state.message && <p className="rounded-xl bg-good/15 p-3 text-sm text-good">{state.message}</p>}
      <button className="btn w-full sm:w-auto" disabled={pending}>{pending ? "Saving…" : "Save my votes"}</button>
    </form>
  );
}
