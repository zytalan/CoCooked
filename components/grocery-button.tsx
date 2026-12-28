"use client";

import Link from "next/link";
import { useState } from "react";
import { addLines, LEGACY_STORAGE_KEY, STORAGE_KEY, type GroceryItem, type GroceryLine } from "@/lib/grocery";

export function readList(): GroceryItem[] {
  try {
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy !== null) {
      if (localStorage.getItem(STORAGE_KEY) === null) localStorage.setItem(STORAGE_KEY, legacy);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    const v = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function writeList(list: GroceryItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

/** "Add to grocery list" for one recipe, scaled to the servings shown. */
export function GroceryButton({ title, lines, factor = 1 }: { title: string; lines: GroceryLine[]; factor?: number }) {
  const [added, setAdded] = useState<number | null>(null);
  const add = () => {
    const scaled = lines.filter((l) => !l.optional).map((l) => ({ ...l, quantity: l.quantity == null ? null : l.quantity * factor }));
    const before = readList();
    const after = addLines(before, scaled, title);
    writeList(after);
    setAdded(scaled.filter((l) => !l.staple).length);
  };
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={add} className="btn-ghost">Add to grocery list</button>
      {added != null && (
        <span className="text-sm text-muted" role="status">
          Added {added} item{added === 1 ? "" : "s"} · <Link href="/list" className="link">View list</Link>
        </span>
      )}
    </span>
  );
}
