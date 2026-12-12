"use client";
import { useActionState, useState } from "react";
import { adminMakePins, type FormState } from "@/app/actions";

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="btn-ghost shrink-0"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}>
      {done ? "Copied ✓" : label}
    </button>
  );
}

const dmText = (p: { name: string; pin: string; link: string }) =>
  `🏈 Clip Farmers playoff bracket challenge is live! Tap your personal link to log in (don't share it, it's your login): ${p.link}\nIf the link gives you trouble, go to the site, pick "${p.name}" and enter code ${p.pin}.`;

export function AdminPins({ managers }: { managers: { userId: string; name: string; hasPin: boolean; locked: boolean }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(adminMakePins, {});
  return (
    <div className="space-y-3">
      {state.pins && (
        <div className="space-y-3 rounded-xl border border-accent bg-accent/10 p-3">
          <p className="text-sm font-semibold">New logins. Copy each DM now: they won&apos;t be shown again (you can always make a new one).</p>
          {state.pins.map((p) => (
            <div key={p.link} className="rounded-lg bg-field/60 p-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <b>{p.name}</b>
                <span className="num text-sm text-muted">code {p.pin}</span>
              </div>
              <p className="mb-2 break-all text-xs text-muted">{p.link}</p>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={dmText(p)} label="Copy DM message" />
                <CopyButton text={p.link} label="Copy link only" />
              </div>
            </div>
          ))}
        </div>
      )}
      {state.message && <p className="text-sm text-muted">{state.message}</p>}
      <form action={action}>
        <input type="hidden" name="userId" value="__missing__" />
        <button className="btn" disabled={pending}>Make login links for everyone who doesn&apos;t have one</button>
      </form>
      <table className="tbl">
        <thead><tr><th>Manager</th><th>Login</th><th /></tr></thead>
        <tbody>
          {managers.map((m) => (
            <tr key={m.userId}>
              <td>{m.name}</td>
              <td className="text-sm">{m.hasPin ? "✓ sent" : <span className="text-muted">none</span>}{m.locked && <span className="ml-2 text-bad">locked</span>}</td>
              <td className="text-right">
                <form action={action}>
                  <input type="hidden" name="userId" value={m.userId} />
                  <button className="btn-ghost" disabled={pending}>{m.hasPin ? "New link" : "Make link"}</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
