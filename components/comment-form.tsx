"use client";

import { useActionState, useState } from "react";
import { postComment, type FormState } from "@/app/community-actions";

export function CommentForm({
  target, parentId, back, allowQuestion = true, compact = false,
}: {
  target: { recipeId?: string; dishId?: string };
  parentId?: string;
  back: string;
  allowQuestion?: boolean;
  compact?: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(postComment, null);
  const [kind, setKind] = useState<"comment" | "question">("comment");
  // A compact (reply) form opens on click and closes again once a reply is posted (state changes).
  const [openFor, setOpenFor] = useState<FormState | undefined>(undefined);
  const open = !compact || (openFor !== undefined && openFor === state);
  const setOpen = (v: boolean) => setOpenFor(v ? state : undefined);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-xs text-muted hover:text-accent">
        Reply
      </button>
    );
  const id = `body-${parentId ?? target.recipeId ?? target.dishId}`;
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="recipe_id" value={target.recipeId ?? ""} />
      <input type="hidden" name="dish_id" value={target.dishId ?? ""} />
      <input type="hidden" name="parent_id" value={parentId ?? ""} />
      <input type="hidden" name="back" value={back} />
      {allowQuestion && !parentId && (
        <fieldset className="flex gap-1 text-sm">
          <legend className="sr-only">Post type</legend>
          {(["comment", "question"] as const).map((k) => (
            <label key={k} className="cursor-pointer rounded-full px-3 py-1 hover:bg-accent-soft has-[:checked]:bg-accent has-[:checked]:text-white">
              <input type="radio" name="kind" value={k} defaultChecked={k === "comment"} onChange={() => setKind(k)} className="sr-only" />
              {k === "comment" ? "Comment or tip" : "Ask a question"}
            </label>
          ))}
        </fieldset>
      )}
      <label htmlFor={id} className="sr-only">{parentId ? "Your reply" : "Your comment"}</label>
      <textarea
        id={id}
        name="body"
        rows={compact ? 2 : 3}
        required
        maxLength={2000}
        className="input"
        placeholder={
          parentId ? "Write a reply…" : kind === "question" ? "My cream split — what went wrong?" : "A tip, a tweak, how it went…"
        }
      />
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <div className="flex gap-2">
        <button className="btn self-start" disabled={pending}>{parentId ? "Reply" : "Post"}</button>
        {compact && <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button>}
      </div>
    </form>
  );
}
