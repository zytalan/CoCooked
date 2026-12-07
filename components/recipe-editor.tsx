"use client";

import { startTransition, useActionState, useRef } from "react";
import { previewRecipe, saveRecipe, type EditorState } from "@/app/actions";
import { config } from "@/lib/config";
import { PhotoInput } from "./photo-input";

export type EditorDefaults = {
  title: string;
  summary: string;
  servings: number | null;
  totalMinutes: number | null;
  difficulty: number | null;
  tags: string[];
  ingredients: string;
  steps: string;
  sourceNote?: string;
  /** URL of the current photo (edit mode only). */
  photo?: string | null;
  /** Licence label a fork inherits from its parent (ShareAlike). */
  licenceLabel?: string;
};

export function RecipeEditor({ mode, sourceId, defaults }: { mode: "fork" | "edit" | "new"; sourceId: string; defaults: EditorDefaults }) {
  const [preview, previewAction, previewing] = useActionState<EditorState, FormData>(previewRecipe, {});
  const [saved, saveAction, saving] = useActionState<EditorState, FormData>(saveRecipe, {});
  const error = saved.error ?? preview.error;
  const formRef = useRef<HTMLFormElement>(null);

  // Submit by hand instead of <form action>: React resets uncontrolled forms
  // after an action, which would wipe the user's edits after a preview or an error.
  const run = (action: (fd: FormData) => void, withPhoto = true) => {
    const form = formRef.current;
    if (!form || !form.reportValidity()) return;
    const fd = new FormData(form);
    if (!withPhoto) fd.delete("photo"); // a preview doesn't need the photo bytes
    startTransition(() => action(fd));
  };

  return (
    <form
      ref={formRef}
      onSubmit={(e) => {
        e.preventDefault();
        run(saveAction);
      }}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="source_id" value={sourceId} />
      <div>
        <label className="label" htmlFor="title">Title</label>
        <input id="title" name="title" className="input" defaultValue={defaults.title} required />
      </div>
      <div>
        <label className="label" htmlFor="summary">{mode === "new" ? "What makes this version yours?" : "What's different about it?"}</label>
        <textarea id="summary" name="summary" rows={2} className="input" defaultValue={defaults.summary} />
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="label" htmlFor="servings">Serves</label>
          <input id="servings" name="servings" type="number" min={1} className="input" defaultValue={defaults.servings ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="total_minutes">Minutes</label>
          <input id="total_minutes" name="total_minutes" type="number" min={1} className="input" defaultValue={defaults.totalMinutes ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="difficulty">Level</label>
          <select id="difficulty" name="difficulty" className="input" defaultValue={defaults.difficulty ?? ""}>
            <option value="">—</option>
            <option value="1">Easy</option>
            <option value="2">Medium</option>
            <option value="3">Hard</option>
          </select>
        </div>
      </div>
      <div>
        <label className="label" htmlFor="ingredients">Ingredients, one per line</label>
        <textarea id="ingredients" name="ingredients" rows={10} className="input font-mono" defaultValue={defaults.ingredients} required />
        <p className="mt-1 text-xs text-muted">Like “200 g mascarpone, softened” or “2 tbsp rum (optional)”. Units: {config.units.join(", ")}.</p>
      </div>
      <div>
        <label className="label" htmlFor="steps">Steps, one per line</label>
        <textarea id="steps" name="steps" rows={8} className="input" defaultValue={defaults.steps} required />
      </div>
      <div>
        <label className="label" htmlFor="tags">Tags, comma separated</label>
        <input id="tags" name="tags" className="input" defaultValue={defaults.tags.join(", ")} placeholder="no-bake, alcohol-free" />
        <p className="mt-1 text-xs text-muted">Tag “no-bake” if eggs stay raw, so the safety note shows.</p>
      </div>
      <PhotoInput
        id="recipe_photo"
        label="Photo of your dish (optional)"
        hint="Your own photo of this version. It shows at the top of the recipe."
        current={mode === "edit" ? defaults.photo : null}
      />
      <div>
        <label className="label" htmlFor="source_note">Where&apos;s it from? (optional)</label>
        <input id="source_note" name="source_note" className="input" maxLength={300} defaultValue={defaults.sourceNote ?? ""} placeholder="My grandmother's, adapted from a café in Osaka…" />
        <p className="mt-1 text-xs text-muted">Only share recipes you wrote or adapted yourself. Don&apos;t paste from books or websites.</p>
      </div>

      {preview.preview && (
        <section className="card flex flex-col gap-3 text-sm" aria-live="polite">
          <h2 className="font-medium">Preview</h2>
          <ul className="flex flex-col gap-1">
            {preview.preview.lines.map((l, i) => (
              <li key={i} className="flex justify-between gap-2">
                <span>{l.originalText}</span>
                {l.name ? (
                  <span className="text-good">→ {l.name}</span>
                ) : (
                  <span className="text-accent">not matched (saved as text)</span>
                )}
              </li>
            ))}
          </ul>
          {preview.preview.diff && (
            <div>
              <h3 className="font-medium">Changes from the parent</h3>
              <DiffView diff={preview.preview.diff} />
            </div>
          )}
        </section>
      )}

      {error && <p className="text-sm text-accent">{error}</p>}
      <div className="flex gap-2">
        <button type="button" onClick={() => run(previewAction, false)} className="btn-ghost" disabled={previewing}>
          {mode === "new" ? "Check ingredients" : "Preview changes"}
        </button>
        <button className="btn" disabled={saving}>{mode === "fork" ? "Publish twist" : mode === "new" ? "Publish my version" : "Save new revision"}</button>
      </div>
      {mode !== "edit" && (
        <p className="text-xs text-muted">
          Publishing shares your version under{" "}
          <a href="/terms#recipes" className="link">{defaults.licenceLabel ?? config.recipeLicence.label}</a>
          {mode === "fork" ? ", credited to the version you twisted." : "."}
        </p>
      )}
    </form>
  );
}

function DiffView({ diff }: { diff: NonNullable<EditorState["preview"]>["diff"] & object }) {
  const fmt = (q: { quantity: number | null; unit: string | null }) => (q.quantity == null ? "—" : `${q.quantity}${q.unit ? ` ${q.unit}` : ""}`);
  if (!diff.added.length && !diff.removed.length && !diff.changed.length)
    return <p className="text-muted">Same ingredients as the parent.</p>;
  return (
    <ul className="flex flex-col gap-1">
      {diff.added.map((a) => <li key={a.key} className="text-good">+ {a.name}</li>)}
      {diff.removed.map((r) => <li key={r.key} className="text-accent">− {r.name}</li>)}
      {diff.changed.map((c) => (
        <li key={c.key}>~ {c.name}: {fmt(c.from)} → {fmt(c.to)}{c.pct != null && ` (${c.pct > 0 ? "+" : ""}${Math.round(c.pct * 100)}%)`}</li>
      ))}
    </ul>
  );
}
