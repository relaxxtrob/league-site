"use client";
import { startTransition, useActionState, useState } from "react";
import { login, type FormState } from "@/app/actions";

export function LoginForm({ managers, next }: { managers: { userId: string; name: string; teamName: string }[]; next: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  // Controlled so your name stays selected after a wrong PIN (React resets forms after each submit).
  const [userId, setUserId] = useState("");
  return (
    <form
      // Submit by hand so React does not reset the form fields after each save.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <label className="block">
        <span className="mb-1 block text-sm font-semibold">Who are you?</span>
        <select name="userId" className="input" required value={userId} onChange={(e) => setUserId(e.target.value)}>
          <option value="" disabled>Pick your Sleeper name</option>
          {managers.map((m) => (
            <option key={m.userId} value={m.userId}>
              {m.name}{m.teamName !== m.name ? ` (${m.teamName})` : ""}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-semibold">Your code</span>
        <input name="pin" className="input num uppercase tracking-[0.3em]" placeholder="ABCD-EFGH" maxLength={12} autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} required />
      </label>
      {state.error && <p className="rounded-xl bg-bad/15 p-3 text-sm text-bad">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>{pending ? "Checking…" : "Log in"}</button>
    </form>
  );
}
