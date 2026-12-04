"use client";

import { useActionState } from "react";
import { joinWithInvite, signIn } from "@/app/actions";

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <div>
        <label className="label" htmlFor="username">Username</label>
        <input id="username" name="username" className="input" autoComplete="username" required />
      </div>
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn" disabled={pending}>Sign in</button>
      <p className="text-xs text-muted">
        Development sign-in: username only. Email magic link and Google come with Supabase Auth.
      </p>
    </form>
  );
}

export function JoinForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState(joinWithInvite, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="code" value={code} />
      <div>
        <label className="label" htmlFor="display_name">Your name</label>
        <input id="display_name" name="display_name" className="input" required maxLength={60} />
      </div>
      <div>
        <label className="label" htmlFor="username">Username</label>
        <input id="username" name="username" className="input" required pattern="[a-zA-Z0-9_]{3,24}" />
        <p className="mt-1 text-xs text-muted">3–24 letters, numbers or _. Shown on your recipes.</p>
      </div>
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn" disabled={pending}>Join</button>
    </form>
  );
}
