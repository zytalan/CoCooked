"use client";

import { useState } from "react";

/** Type an ingredient, press Enter or comma: it becomes a chip. Submits as one comma-separated "have" field. */
export function PantryPicker({ initial, names }: { initial: string[]; names: string[] }) {
  const [items, setItems] = useState<string[]>(initial);
  const [draft, setDraft] = useState("");
  const add = (raw: string) => {
    const parts = raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (parts.length) setItems((prev) => [...new Set([...prev, ...parts])].slice(0, 40));
    setDraft("");
  };
  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name="have" value={[...items, ...(draft.trim() ? [draft.trim()] : [])].join(",")} />
      {items.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Ingredients you have">
          {items.map((it) => (
            <li key={it}>
              <button
                type="button"
                className="chip bg-accent-soft hover:line-through"
                onClick={() => setItems(items.filter((x) => x !== it))}
                aria-label={`Remove ${it}`}
              >
                {it} ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <label htmlFor="have-input" className="sr-only">Add an ingredient</label>
      <input
        id="have-input"
        list="ingredient-names"
        value={draft}
        onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setDraft(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter" && draft.trim()) {
            e.preventDefault();
            add(draft);
          } else if (e.key === "Backspace" && !draft && items.length) {
            setItems(items.slice(0, -1));
          }
        }}
        placeholder={items.length ? "Add another…" : "chicken, rice, eggs, spring onions…"}
        className="input"
        autoComplete="off"
      />
      <datalist id="ingredient-names">
        {names.map((n) => <option key={n} value={n} />)}
      </datalist>
    </div>
  );
}
