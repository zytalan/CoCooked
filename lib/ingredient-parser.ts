/**
 * Deterministic ingredient-line parser and alias matcher.
 * Spec §6 puts an AI parse in front of this (week 3); the server-side match
 * order stays the same: exact alias → (later) trigram → AI guess → unmatched.
 */
import type { Unit } from "./config";

export type ParsedLine = {
  originalText: string;
  quantity: number | null;
  unit: Unit | null;
  ingredientText: string;
  prepNote: string | null;
  isOptional: boolean;
};

const UNIT_WORDS: Record<string, Unit> = {
  g: "g", gram: "g", grams: "g", gr: "g",
  kg: "kg", kilogram: "kg", kilograms: "kg",
  ml: "ml", milliliter: "ml", milliliters: "ml", millilitre: "ml", millilitres: "ml",
  l: "l", liter: "l", liters: "l", litre: "l", litres: "l",
  tsp: "tsp", teaspoon: "tsp", teaspoons: "tsp",
  tbsp: "tbsp", tablespoon: "tbsp", tablespoons: "tbsp",
  cup: "cup", cups: "cup",
  piece: "piece", pieces: "piece", pc: "piece", pcs: "piece",
  pinch: "pinch", pinches: "pinch",
};

const FRACTIONS: Record<string, number> = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3 };

function parseQuantity(token: string): number | null {
  if (token in FRACTIONS) return FRACTIONS[token];
  const mixed = token.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const frac = token.match(/^(\d+)\/(\d+)$/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const n = Number(token.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function parseLine(raw: string): ParsedLine {
  const originalText = raw.trim().replace(/^[-*•]\s*/, "");
  let rest = originalText;
  let isOptional = false;

  if (/\(optional\)|,\s*optional\b/i.test(rest)) {
    isOptional = true;
    rest = rest.replace(/\s*\(optional\)/i, "").replace(/,\s*optional\b/i, "");
  }

  let unit: Unit | null = null;
  if (/\bto taste\b/i.test(rest)) {
    unit = "to taste";
    rest = rest.replace(/,?\s*to taste\b/i, "");
  }

  let quantity: number | null = null;
  const q = rest.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?|[½¼¾⅓⅔])\s*/);
  if (q) {
    quantity = parseQuantity(q[1]);
    rest = rest.slice(q[0].length);
  }

  if (!unit) {
    const u = rest.match(/^([a-zA-Z]+)\.?\s+/);
    if (u && UNIT_WORDS[u[1].toLowerCase()]) {
      unit = UNIT_WORDS[u[1].toLowerCase()];
      rest = rest.slice(u[0].length);
    }
  }
  rest = rest.replace(/^of\s+/i, "");

  let prepNote: string | null = null;
  const comma = rest.indexOf(",");
  if (comma >= 0) {
    prepNote = rest.slice(comma + 1).trim() || null;
    rest = rest.slice(0, comma);
  }

  return { originalText, quantity, unit, ingredientText: rest.trim(), prepNote, isOptional };
}

/** alias (lowercase) → ingredient id */
export type AliasIndex = Map<string, string>;

/**
 * Exact alias first, then the longest alias found as whole words inside the
 * text ("finely grated dark chocolate" → "dark chocolate").
 */
export function matchIngredient(text: string, aliases: AliasIndex): string | null {
  const needle = text.toLowerCase().replace(/\s+/g, " ").trim();
  if (!needle) return null;
  const exact = aliases.get(needle);
  if (exact) return exact;

  let best: { id: string; len: number } | null = null;
  for (const [alias, id] of aliases) {
    if (alias.length <= (best?.len ?? 0)) continue;
    const re = new RegExp(`(^|[^a-z])${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`);
    if (re.test(needle)) best = { id, len: alias.length };
  }
  return best?.id ?? null;
}

export function formatLine(l: {
  quantity: number | null;
  unit: string | null;
  name: string;
  prepNote: string | null;
  isOptional: boolean;
}): string {
  const qty = l.quantity == null ? "" : `${Number(l.quantity.toFixed(2))} `;
  const unit = l.unit && l.unit !== "to taste" && l.unit !== "piece" ? `${l.unit} ` : "";
  let s = `${qty}${unit}${l.name}`;
  if (l.prepNote) s += `, ${l.prepNote}`;
  if (l.unit === "to taste") s += ", to taste";
  if (l.isOptional) s += " (optional)";
  return s.trim();
}
