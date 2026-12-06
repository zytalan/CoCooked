"use client";

import { useActionState } from "react";
import { importRecipe, type ImportState } from "@/app/community-actions";
import { RecipeEditor, type EditorDefaults } from "./recipe-editor";

/** "Your own version" editor with a paste box on top that fills in the fields. */
export function NewVersionWithPaste({ dishId, defaults, ai }: { dishId: string; defaults: EditorDefaults; ai: boolean }) {
  const [state, action, pending] = useActionState<ImportState, FormData>(importRecipe, {});
  const r = state.recipe;
  const filled: EditorDefaults = r
    ? {
        ...defaults,
        title: r.title || defaults.title,
        summary: r.summary,
        servings: r.servings,
        totalMinutes: r.totalMinutes,
        ingredients: r.ingredients.join("\n"),
        steps: r.steps.join("\n"),
      }
    : defaults;
  return (
    <>
      <details className="card" open={!r}>
        <summary className="cursor-pointer font-medium">Paste a recipe you already have</summary>
        <form action={action} className="mt-3 flex flex-col gap-2">
          <label className="label" htmlFor="paste_text">Your recipe as text (from your notes, an email, a message)</label>
          <textarea id="paste_text" name="text" rows={8} className="input font-mono text-sm" placeholder={"Grandma's shakshuka\nServes 4\n\nIngredients\n4 eggs\n400 g canned tomatoes\n…\n\nMethod\n1. Soften the onion…"} />
          <p className="text-xs text-muted">
            Only paste recipes you wrote or adapted yourself, not from books or websites.{" "}
            {ai ? "Claude (AI) reads the text to fill in the fields; the text isn't stored." : "We split it into fields; the text isn't stored."}
          </p>
          {state.error && <p className="text-sm text-accent">{state.error}</p>}
          <button className="btn self-start" disabled={pending}>{pending ? "Reading…" : "Fill in the form"}</button>
        </form>
      </details>
      {r && (
        <p className="card border-accent text-sm" role="status">
          Filled in {r.ingredients.length} ingredients and {r.steps.length} steps{r.by === "ai" ? " with AI" : ""}. Check every line before publishing,
          and press “Check ingredients” to see which ones we recognise.
        </p>
      )}
      <RecipeEditor key={state.n ?? 0} mode="new" sourceId={dishId} defaults={filled} />
    </>
  );
}
