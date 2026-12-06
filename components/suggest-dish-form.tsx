"use client";

import { useActionState } from "react";
import { suggestDish, type FormState } from "@/app/community-actions";

export function SuggestDishForm({ categories }: { categories: string[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(suggestDish, null);
  return (
    <form action={action} className="card flex flex-col gap-3">
      <div>
        <label htmlFor="dish_name" className="label">Dish name</label>
        <input id="dish_name" name="name" required maxLength={80} className="input" placeholder="Mapo tofu" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="dish_local" className="label">Name in its own language (optional)</label>
          <input id="dish_local" name="local_name" maxLength={80} className="input" placeholder="麻婆豆腐" />
        </div>
        <div>
          <label htmlFor="dish_country" className="label">Country code (optional)</label>
          <input id="dish_country" name="country" maxLength={2} className="input uppercase" placeholder="CN" />
        </div>
      </div>
      <div>
        <label htmlFor="dish_category" className="label">Kind of dish</label>
        <select id="dish_category" name="category" className="input" defaultValue="main">
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="dish_description" className="label">One or two sentences about it</label>
        <textarea id="dish_description" name="description" rows={3} required maxLength={400} className="input" />
      </div>
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn self-start" disabled={pending}>Next: write your version</button>
    </form>
  );
}
