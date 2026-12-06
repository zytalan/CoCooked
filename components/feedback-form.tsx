"use client";

import { useActionState } from "react";
import { sendFeedback, type FormState } from "@/app/community-actions";

export function FeedbackForm({ page }: { page: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendFeedback, null);
  if (state?.ok) return <p className="card border-good text-good">Thank you. That helps a lot.</p>;
  return (
    <form action={action} className="card flex flex-col gap-3">
      <input type="hidden" name="page" value={page} />
      <div>
        <label htmlFor="fb_body" className="label">What happened, or what would help?</label>
        <textarea id="fb_body" name="body" rows={5} required maxLength={3000} className="input" />
      </div>
      <div>
        <label htmlFor="fb_contact" className="label">Email, if you&apos;d like a reply (optional)</label>
        <input id="fb_contact" name="contact" type="email" maxLength={200} className="input" />
      </div>
      {page && <p className="text-xs text-muted">Sent with the page you came from: {page}</p>}
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn self-start" disabled={pending}>Send</button>
    </form>
  );
}
