/**
 * Ingredient diff between two recipes (fork vs parent) and the one-line
 * "differences" summary shown on dish and recipe pages (spec §4).
 * Computed, not AI.
 */
import { config } from "./config";

export type DiffLine = {
  ingredientId: string | null;
  /** Display name: canonical ingredient name, or the raw text when unmatched. */
  name: string;
  quantity: number | null;
  unit: string | null;
  isOptional: boolean;
};

export type IngredientChange = {
  key: string;
  name: string;
  from: { quantity: number | null; unit: string | null };
  to: { quantity: number | null; unit: string | null };
  /** Relative change when units match, e.g. -0.2 for 20 % less. */
  pct: number | null;
};

export type RecipeDiff = {
  added: { key: string; name: string }[];
  removed: { key: string; name: string }[];
  changed: IngredientChange[];
};

const keyOf = (l: DiffLine) => l.ingredientId ?? `text:${l.name.toLowerCase().trim()}`;

/** Sum lines that share an ingredient and unit (e.g. egg yolks listed twice). */
function collapse(lines: DiffLine[]) {
  const m = new Map<string, DiffLine>();
  for (const l of lines) {
    const k = keyOf(l);
    const prev = m.get(k);
    if (!prev) m.set(k, { ...l });
    else if (prev.unit === l.unit && prev.quantity != null && l.quantity != null)
      prev.quantity += l.quantity;
  }
  return m;
}

export function computeDiff(parent: DiffLine[], child: DiffLine[]): RecipeDiff {
  const a = collapse(parent);
  const b = collapse(child);
  const diff: RecipeDiff = { added: [], removed: [], changed: [] };

  for (const [k, l] of b) if (!a.has(k)) diff.added.push({ key: k, name: l.name });
  for (const [k, l] of a) if (!b.has(k)) diff.removed.push({ key: k, name: l.name });
  for (const [k, from] of a) {
    const to = b.get(k);
    if (!to) continue;
    if (from.quantity === to.quantity && from.unit === to.unit) continue;
    const pct =
      from.unit === to.unit && from.quantity && to.quantity != null
        ? (to.quantity - from.quantity) / from.quantity
        : null;
    diff.changed.push({
      key: k,
      name: to.name,
      from: { quantity: from.quantity, unit: from.unit },
      to: { quantity: to.quantity, unit: to.unit },
      pct,
    });
  }
  return diff;
}

export type IngredientMeta = { flags: string[]; category: string };

/**
 * Priority for the differences line: alcohol and eggs first, then dairy,
 * then sugar/fat amounts, then everything else.
 */
function priority(meta: IngredientMeta | undefined): number {
  if (!meta) return 4;
  if (meta.flags.includes("alcohol") || meta.flags.includes("egg")) return 0;
  if (meta.flags.includes("dairy")) return 1;
  if (meta.category === "sweetener" || meta.category === "fat") return 2;
  return 3;
}

export function differencesLine(
  diff: RecipeDiff,
  meta: Map<string, IngredientMeta>,
  max = 3,
): string[] {
  const items: { p: number; text: string }[] = [];
  for (const a of diff.added) items.push({ p: priority(meta.get(a.key)), text: `uses ${a.name}` });
  for (const r of diff.removed) items.push({ p: priority(meta.get(r.key)), text: `no ${r.name}` });
  for (const c of diff.changed) {
    if (c.pct == null || Math.abs(c.pct) < config.diffMinQuantityChange) continue;
    const pct = Math.round(Math.abs(c.pct) * 100);
    items.push({
      p: priority(meta.get(c.key)) + 0.5,
      text: `${pct}% ${c.pct > 0 ? "more" : "less"} ${c.name}`,
    });
  }
  return items
    .sort((x, y) => x.p - y.p)
    .slice(0, max)
    .map((i) => i.text);
}
