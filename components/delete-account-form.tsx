"use client";

import { useActionState } from "react";
import { deleteAccount, type FormState } from "@/app/community-actions";

export function DeleteAccountForm({ username }: { username: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccount, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="delete_confirm" className="label">Type your username, {username}, to confirm</label>
      <input id="delete_confirm" name="confirm" autoComplete="off" spellCheck={false} required className="input" />
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn self-start bg-red-700 hover:bg-red-800" disabled={pending}>
        {pending ? "Deleting…" : "Delete my account"}
      </button>
    </form>
  );
}
