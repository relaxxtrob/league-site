"use client";
import { useActionState } from "react";
import { adminLogin, type FormState } from "@/app/actions";

export function AdminLogin() {
  const [state, action, pending] = useActionState<FormState, FormData>(adminLogin, {});
  return (
    <form action={action} className="space-y-3">
      <input type="password" name="password" className="input" placeholder="Admin password" autoComplete="current-password" required />
      {state.error && <p className="text-sm text-bad">{state.error}</p>}
      <button className="btn w-full" disabled={pending}>Enter</button>
    </form>
  );
}
