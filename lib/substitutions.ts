/**
 * Swaps and "make it vegan / alcohol-free / …" drafts, from the curated table in
 * supabase/seed/substitutions.ts. Pure functions: callers pass ingredient info
 * loaded from the database (flags, category, parent) so labels stay consistent.
 */
import { seedSwaps, SWAP_GOALS, type SeedSwap, type SwapGoalId, type SwapTarget } from "@/supabase/seed/substitutions";
import { formatQuantity } from "./scale";

export { SWAP_GOALS, type SwapGoalId };
export type SwapGoal = (typeof SWAP_GOALS)[number];

export type IngInfo = { id: string; name: string; flags: string[]; category: string; parent: string | null };
export type SwapLine = {
  ingredient_id: string | null;
  original_text: string;
  quantity: number | null;
  unit: string | null;
  prep_note: string | null;
  is_optional: boolean;
};

const byFrom = new Map<string, SeedSwap[]>();
for (const s of seedSwaps) byFrom.set(s.from, [...(byFrom.get(s.from) ?? []), s]);

export const goalById = (id: string) => SWAP_GOALS.find((g) => g.id === id) ?? null;

export function violates(goal: SwapGoal, ing: Pick<IngInfo, "name" | "flags" | "category">): boolean {
  if (goal.id === "no-raw-egg") return ing.category === "egg";
  return ing.flags.some((f) => (goal.flags as readonly string[]).includes(f)) || (goal.names as readonly string[]).includes(ing.name);
}

/** Swap entries for an ingredient, falling back to its parent's (spaghetti → dried pasta). */
export function swapsFor(name: string, info: Map<string, IngInfo>): SeedSwap[] {
  for (let n: string | null = name, depth = 0; n && depth < 5; depth++) {
    const own = byFrom.get(n);
    if (own) return own;
    n = info.get(n)?.parent ?? null;
  }
  return [];
}

/** The first swap whose replacements are all known and don't break the goal. */
export function chooseSwap(goal: SwapGoal, name: string, info: Map<string, IngInfo>): SeedSwap | null {
  return swapsFor(name, info).find((s) => s.to.every((t) => info.has(t.name) && !violates(goal, info.get(t.name)!))) ?? null;
}

const COUNTED = (unit: string | null) => !unit || unit === "piece";

export function renderTarget(t: SwapTarget, line: SwapLine): string {
  let s = t.name;
  const q = line.quantity;
  if (q != null) {
    if (COUNTED(line.unit) && t.perCount) s = `${formatQuantity(q * t.perCount.q)} ${t.perCount.unit} ${t.name}`.replace(/\s+/g, " ");
    else if (!COUNTED(line.unit) && t.factor != null) s = `${formatQuantity(q * t.factor)} ${line.unit} ${t.name}`;
    else if (COUNTED(line.unit) && t.factor != null) s = `${formatQuantity(q * t.factor)} ${t.name}`;
  }
  if (line.prep_note) s += `, ${line.prep_note}`;
  if (line.is_optional) s += " (optional)";
  return s;
}

function pasteurized(line: SwapLine, name: string): string {
  const what = name === "egg yolks" ? "egg yolks" : name === "egg whites" ? "egg whites" : "eggs";
  const qty = line.quantity == null ? "" : `${formatQuantity(line.quantity)} ${COUNTED(line.unit) ? "" : `${line.unit} `}`;
  return `${qty}pasteurized ${what}${line.prep_note ? `, ${line.prep_note}` : ""}${line.is_optional ? " (optional)" : ""}`.replace(/\s+/g, " ");
}

export type Plan = {
  goal: SwapGoal;
  /** The draft's ingredient lines, one per line, ready for the editor. */
  lines: string[];
  swaps: { from: string; fromName: string; to: string[]; toNames: string[]; note?: string; safety?: string }[];
  /** Lines that break the goal and have no swap yet. */
  unresolved: string[];
  /** Lines we can't check because the ingredient isn't in the table. */
  unmatched: number;
};

/** Rewrites a recipe's lines for one goal. `needed` is false when nothing has to change. */
export function planGoal(goal: SwapGoal, lines: SwapLine[], byId: Map<string, IngInfo>, byName: Map<string, IngInfo>): Plan & { needed: boolean } {
  const plan: Plan = { goal, lines: [], swaps: [], unresolved: [], unmatched: 0 };
  for (const line of lines) {
    const ing = line.ingredient_id ? byId.get(line.ingredient_id) : undefined;
    if (!ing) {
      plan.unmatched++;
      plan.lines.push(line.original_text);
      continue;
    }
    if (!violates(goal, ing)) {
      plan.lines.push(line.original_text);
      continue;
    }
    if (goal.id === "no-raw-egg") {
      const text = pasteurized(line, ing.name);
      plan.lines.push(text);
      plan.swaps.push({ from: line.original_text, fromName: ing.name, to: [text], toNames: [`pasteurized ${ing.name}`], safety: "Pasteurized eggs take away the salmonella risk of eggs that aren't cooked." });
      continue;
    }
    const swap = chooseSwap(goal, ing.name, byName);
    if (!swap) {
      plan.unresolved.push(line.original_text);
      plan.lines.push(line.original_text);
      continue;
    }
    const to = swap.to.map((t) => renderTarget(t, line));
    plan.lines.push(...to);
    plan.swaps.push({ from: line.original_text, fromName: ing.name, to, toNames: swap.to.map((t) => t.name), note: swap.note, safety: swap.safety });
  }
  return { ...plan, needed: plan.swaps.length > 0 || plan.unresolved.length > 0 };
}

/** Swaps the ingredient's name in the steps ("whisk the mascarpone" → "whisk the vegan cream cheese and oat cream"). */
export function rewriteSteps(steps: string[], swaps: Plan["swaps"]): string[] {
  const pairs = swaps
    .map((s) => ({ from: s.fromName, to: s.toNames.filter((n) => n !== "water" && n !== "sugar").join(" and ") || s.toNames.join(" and ") }))
    .sort((a, b) => b.from.length - a.from.length);
  return steps.map((step) =>
    pairs.reduce((acc, p) => acc.replace(new RegExp(`\\b${p.from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "gi"), p.to), step),
  );
}

/** One-line summary for the draft ("Vegan version: mascarpone → vegan cream cheese + oat cream; …"). */
export function planSummary(plan: Plan): string {
  const parts = plan.swaps.map((s) => `${s.fromName} → ${s.toNames.join(" + ")}`);
  const head = plan.goal.id === "no-raw-egg" ? "Made with pasteurized eggs" : `${plan.goal.label[0].toUpperCase()}${plan.goal.label.slice(1)} version`;
  return `${head}: ${parts.join("; ")}. Not cooked yet: swaps are untested until someone logs a cook.`.slice(0, 500);
}

/** Every swap idea for a recipe's lines, for the "Swap ideas" list (any goal). */
export function swapIdeas(lines: SwapLine[], byId: Map<string, IngInfo>, byName: Map<string, IngInfo>) {
  const out: { line: string; options: { to: string; note?: string; safety?: string }[] }[] = [];
  for (const line of lines) {
    const ing = line.ingredient_id ? byId.get(line.ingredient_id) : undefined;
    if (!ing) continue;
    const options = swapsFor(ing.name, byName)
      .filter((s) => s.to.every((t) => byName.has(t.name)))
      .map((s) => ({ to: s.to.map((t) => renderTarget(t, line)).join(" + "), note: s.note, safety: s.safety }));
    if (options.length) out.push({ line: line.original_text, options });
  }
  return out;
}
