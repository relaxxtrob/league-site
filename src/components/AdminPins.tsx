"use client";
import { useActionState } from "react";
import { adminMakePins, type FormState } from "@/app/actions";

export function AdminPins({ managers }: { managers: { userId: string; name: string; hasPin: boolean; locked: boolean }[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(adminMakePins, {});
  return (
    <div className="space-y-3">
      {state.pins && (
        <div className="rounded-xl border border-accent bg-accent/10 p-3">
          <p className="mb-2 text-sm font-semibold">New PINs. Copy them now: they won&apos;t be shown again.</p>
          <pre className="num whitespace-pre-wrap text-sm">{state.pins.map((p) => `${p.name}: ${p.pin}`).join("\n")}</pre>
        </div>
      )}
      {state.message && <p className="text-sm text-muted">{state.message}</p>}
      <form action={action}>
        <input type="hidden" name="userId" value="__missing__" />
        <button className="btn" disabled={pending}>Make PINs for everyone who doesn&apos;t have one</button>
      </form>
      <table className="tbl">
        <thead><tr><th>Manager</th><th>PIN</th><th /></tr></thead>
        <tbody>
          {managers.map((m) => (
            <tr key={m.userId}>
              <td>{m.name}</td>
              <td className="text-sm">{m.hasPin ? "✓ set" : <span className="text-muted">none</span>}{m.locked && <span className="ml-2 text-bad">locked</span>}</td>
              <td className="text-right">
                <form action={action}>
                  <input type="hidden" name="userId" value={m.userId} />
                  <button className="btn-ghost" disabled={pending}>{m.hasPin ? "Reset PIN" : "Make PIN"}</button>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
