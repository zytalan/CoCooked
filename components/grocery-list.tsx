"use client";

import { useEffect, useState } from "react";
import { byAisle, displayAmount, listAsText, type GroceryItem } from "@/lib/grocery";
import { readList, writeList } from "./grocery-button";

export function GroceryList() {
  const [list, setList] = useState<GroceryItem[] | null>(null);
  const [copied, setCopied] = useState(false);
  const [extra, setExtra] = useState("");
  // localStorage only exists in the browser; read it once after mounting.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setList(readList()), []);
  const save = (next: GroceryItem[]) => {
    setList(next);
    writeList(next);
  };
  if (list === null) return <p className="text-sm text-muted">Loading…</p>;

  const toggle = (key: string) => save(list.map((i) => (i.key === key ? { ...i, checked: !i.checked } : i)));
  const remove = (key: string) => save(list.filter((i) => i.key !== key));
  const addExtra = (e: React.FormEvent) => {
    e.preventDefault();
    const name = extra.trim();
    if (!name) return;
    save([...list, { key: `extra|${name.toLowerCase()}|${Date.now()}`, name, quantity: null, unit: null, aisle: "Other", recipes: [], checked: false }]);
    setExtra("");
  };
  const copy = async () => {
    const text = listAsText(list);
    const nav = navigator as Navigator & { share?: (d: { title: string; text: string }) => Promise<void> };
    try {
      if (nav.share && matchMedia("(pointer: coarse)").matches) await nav.share({ title: "Grocery list", text });
      else {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }
    } catch {
      /* cancelled */
    }
  };
  const recipes = [...new Set(list.flatMap((i) => i.recipes))];

  return (
    <div className="flex flex-col gap-5">
      {list.length === 0 && <p className="text-sm text-muted">Your list is empty. Open a recipe and press “Add to grocery list”.</p>}
      {recipes.length > 0 && <p className="text-sm text-muted">For: {recipes.join(" · ")}</p>}
      {byAisle(list).map((g) => (
        <section key={g.aisle}>
          <h2 className="mb-1 text-sm font-medium uppercase tracking-wide text-muted">{g.aisle}</h2>
          <ul className="flex flex-col divide-y divide-line rounded-xl border border-line bg-surface">
            {g.items.map((i) => (
              <li key={i.key} className="flex items-center gap-3 px-3 py-2">
                <input type="checkbox" checked={i.checked} onChange={() => toggle(i.key)} aria-label={`Got ${i.name}`} className="h-5 w-5 accent-[var(--accent)]" />
                <span className={`flex-1 ${i.checked ? "text-muted line-through" : ""}`}>
                  {displayAmount(i) && <span className="font-medium">{displayAmount(i)} </span>}
                  {i.name}
                </span>
                <button type="button" onClick={() => remove(i.key)} className="text-xs text-muted hover:text-accent" aria-label={`Remove ${i.name}`}>✕</button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <form onSubmit={addExtra} className="flex gap-2">
        <label htmlFor="list_extra" className="sr-only">Add something else</label>
        <input id="list_extra" value={extra} onChange={(e) => setExtra(e.target.value)} className="input" placeholder="Add something else…" />
        <button className="btn-ghost">Add</button>
      </form>
      {list.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={copy} className="btn">{copied ? "Copied" : "Copy or share list"}</button>
          <button type="button" onClick={() => save(list.filter((i) => !i.checked))} className="btn-ghost">Remove ticked</button>
          <button type="button" onClick={() => save([])} className="btn-ghost">Clear all</button>
        </div>
      )}
      <p className="text-xs text-muted">The list is kept in this browser only. Salt, pepper and water are left off.</p>
    </div>
  );
}
