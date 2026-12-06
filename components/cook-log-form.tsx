"use client";

import { useActionState } from "react";
import { logCook } from "@/app/actions";
import type { CookLogTag } from "@/lib/config";
import { t } from "@/lib/strings";
import { PhotoInput } from "./photo-input";

export function CookLogForm({ recipeId, tags }: { recipeId: string; tags: CookLogTag[] }) {
  const [state, action, pending] = useActionState(logCook, null);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={action} className="card flex flex-col gap-4">
      <input type="hidden" name="recipe_id" value={recipeId} />
      <fieldset>
        <legend className="label">Rating</legend>
        <div className="stars flex flex-row-reverse justify-end gap-1 text-3xl">
          {[5, 4, 3, 2, 1].map((n) => (
            <label key={n} className="cursor-pointer">
              <input type="radio" name="rating" value={n} className="sr-only" required aria-label={`${n} stars`} />
              ★
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">How was it? (optional)</legend>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <label key={tag} className="chip cursor-pointer has-[:checked]:bg-accent has-[:checked]:text-white">
              <input type="checkbox" name="tags" value={tag} className="sr-only" />
              {t.tag[tag]}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="changes_text">What did you change? (optional)</label>
        <textarea id="changes_text" name="changes_text" rows={3} className="input" placeholder="Halved the sugar, used chicken thighs instead of breast…" />
      </div>
      <PhotoInput id="cook_photo" label="Photo (optional)" hint="Show how yours turned out. Other cooks love seeing real results." />
      <div>
        <label className="label" htmlFor="cooked_on">Cooked on</label>
        <input id="cooked_on" type="date" name="cooked_on" defaultValue={today} max={today} className="input" />
      </div>
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn" disabled={pending}>Log my cook</button>
    </form>
  );
}
