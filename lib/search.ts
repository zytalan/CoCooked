/**
 * Name search and pantry search (roadmap items 7 and 8). Pure functions so
 * they can be unit-tested; lib/queries.ts feeds them rows from the database.
 * The data is small (dozens of dishes, hundreds of recipes) so ranking runs in
 * TypeScript; move it to Postgres full-text search once that stops being true.
 */

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function tokens(q: string): string[] {
  return [...new Set(normalize(q).split(" ").filter((t) => t.length > 0))];
}

/**
 * Score a document for a query: every query token must appear (as a word
 * prefix) somewhere; matches in the title weigh most. 0 = no match.
 */
export function scoreText(query: string[], fields: { text: string; weight: number }[]): number {
  if (!query.length) return 0;
  const words = fields.map((f) => ({ words: normalize(f.text).split(" "), whole: normalize(f.text), weight: f.weight }));
  let score = 0;
  for (const q of query) {
    let best = 0;
    for (const f of words) {
      // CJK text has no spaces: substring match on the whole field.
      const hit = f.words.some((w) => w.startsWith(q)) || (/[^\x00-\x7f]/.test(q) && f.whole.includes(q));
      if (hit) best = Math.max(best, f.weight * (f.words.includes(q) ? 1.2 : 1));
    }
    if (!best) return 0;
    score += best;
  }
  return score;
}

/* ---------- pantry ---------- */

export type PantryLine = { ingredientId: string | null; name: string; isOptional: boolean };

/** Ids an ingredient you have can stand in for: itself, its ancestors and its descendants. */
export function expandHave(have: Set<string>, parentOf: Map<string, string | null>): Set<string> {
  const out = new Set(have);
  // ancestors: having spaghetti covers a recipe that just says "pasta"
  for (const id of have) {
    let p = parentOf.get(id) ?? null;
    while (p && !out.has(p)) {
      out.add(p);
      p = parentOf.get(p) ?? null;
    }
  }
  // descendants: having "chicken" covers "chicken thighs"
  let grew = true;
  while (grew) {
    grew = false;
    for (const [id, p] of parentOf) {
      if (p && have.has(p) && !out.has(id)) {
        out.add(id);
        have = new Set([...have, id]);
        grew = true;
      }
    }
  }
  return out;
}

/** What a recipe still needs, given what you have. Optional lines never count; unmatched lines always do. */
export function missingFor(
  lines: PantryLine[],
  covered: Set<string>,
  staples: Set<string>,
  /** Ingredients you can swap for with what you have: id → "oat milk". */
  swappable: Map<string, string> = new Map(),
): { missing: string[]; used: number; swaps: string[] } {
  const missing: string[] = [];
  const swaps: string[] = [];
  let used = 0;
  for (const l of lines) {
    if (l.isOptional) continue;
    if (l.ingredientId && staples.has(l.ingredientId)) continue;
    if (l.ingredientId && covered.has(l.ingredientId)) {
      used++;
      continue;
    }
    if (l.ingredientId && swappable.has(l.ingredientId)) {
      used++;
      const s = `${swappable.get(l.ingredientId)} for ${l.name}`;
      if (!swaps.includes(s)) swaps.push(s);
      continue;
    }
    if (!missing.includes(l.name)) missing.push(l.name);
  }
  return { missing, used, swaps };
}
