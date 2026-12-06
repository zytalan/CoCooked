"use client";

import { useActionState } from "react";
import { reportContent, type FormState } from "@/app/community-actions";
import { REPORT_REASONS } from "@/lib/moderation";

export function ReportForm({ targetType, targetId }: { targetType: string; targetId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(reportContent, null);
  if (state?.ok)
    return <p className="card border-good text-good">Thanks. The report is in, and it stays private.</p>;
  return (
    <form action={action} className="card flex flex-col gap-3">
      <input type="hidden" name="target_type" value={targetType} />
      <input type="hidden" name="target_id" value={targetId} />
      <fieldset className="flex flex-col gap-2">
        <legend className="label">What&apos;s wrong?</legend>
        {Object.entries(REPORT_REASONS).map(([k, label]) => (
          <label key={k} className="flex items-center gap-2 text-sm">
            <input type="radio" name="reason" value={k} required className="accent-[var(--accent)]" />
            {label}
          </label>
        ))}
      </fieldset>
      <div>
        <label htmlFor="details" className="label">Anything else? (optional)</label>
        <textarea id="details" name="details" rows={3} maxLength={1000} className="input" />
      </div>
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn self-start" disabled={pending}>Send report</button>
    </form>
  );
}
