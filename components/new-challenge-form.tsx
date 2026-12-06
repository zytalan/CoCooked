"use client";

import { useActionState } from "react";
import { createChallenge } from "@/app/community-actions";

/** Admin only: start a challenge (the action checks the role again). */
export function NewChallengeForm({ dishes }: { dishes: { slug: string; name: string }[] }) {
  const [state, action, pending] = useActionState(createChallenge, null);
  const nextMonday = (() => {
    const d = new Date();
    d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7));
    return d.toISOString().slice(0, 10);
  })();
  return (
    <form action={action} className="card flex flex-col gap-3">
      <h2 className="font-medium">New challenge</h2>
      <div>
        <label className="label" htmlFor="challenge_title">Title</label>
        <input id="challenge_title" name="title" className="input" required placeholder="Tiramisu week: classic or not?" />
      </div>
      <div>
        <label className="label" htmlFor="challenge_dish">Dish</label>
        <select id="challenge_dish" name="dish_slug" className="input" required defaultValue="">
          <option value="" disabled>Pick a dish</option>
          {dishes.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="challenge_start">Starts</label>
          <input id="challenge_start" name="starts_on" type="date" className="input" required defaultValue={nextMonday} />
        </div>
        <div>
          <label className="label" htmlFor="challenge_days">Days</label>
          <input id="challenge_days" name="days" type="number" min={1} max={31} defaultValue={7} className="input" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="challenge_description">What to try (optional)</label>
        <textarea id="challenge_description" name="description" rows={2} className="input" placeholder="Try the eggless version and tell us if anyone noticed." />
      </div>
      {state?.error && <p className="text-sm text-accent">{state.error}</p>}
      <button className="btn self-start" disabled={pending}>Start challenge</button>
    </form>
  );
}
