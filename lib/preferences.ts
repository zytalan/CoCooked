/**
 * Preference chips (roadmap item 9): each person sees the best version that
 * fits them. A chip hides versions whose ingredients carry a matching flag.
 * Only matched ingredients can be checked, so versions with unrecognised
 * ingredient lines stay visible with a "check the list" note.
 */
import { hasRawEggRisk } from "./safety";

export type RecipeFlags = { flags: string[]; tags: string[]; unmatched: number };

export const PREFERENCES = [
  { id: "no-alcohol", label: "No alcohol", hides: (r: RecipeFlags) => r.flags.includes("alcohol") },
  { id: "no-raw-egg", label: "No raw egg", hides: (r: RecipeFlags) => hasRawEggRisk(r.flags, r.tags) },
  { id: "vegetarian", label: "Vegetarian", hides: (r: RecipeFlags) => r.flags.some((f) => ["meat", "fish", "shellfish"].includes(f)) },
  { id: "no-pork", label: "No pork", hides: (r: RecipeFlags) => r.flags.includes("pork") },
  { id: "nut-free", label: "No nuts or peanuts", hides: (r: RecipeFlags) => r.flags.includes("nut") || r.flags.includes("peanut") },
  { id: "no-gluten", label: "No gluten ingredients", hides: (r: RecipeFlags) => r.flags.includes("gluten") },
  { id: "dairy-free", label: "No dairy", hides: (r: RecipeFlags) => r.flags.includes("dairy") },
  { id: "no-seafood", label: "No fish or shellfish", hides: (r: RecipeFlags) => r.flags.includes("fish") || r.flags.includes("shellfish") },
] as const;

export type PreferenceId = (typeof PREFERENCES)[number]["id"];

export function parsePreferences(raw: string | string[] | undefined): PreferenceId[] {
  const list = (Array.isArray(raw) ? raw : (raw ?? "").split(",")).map((s) => s.trim());
  return PREFERENCES.filter((p) => list.includes(p.id)).map((p) => p.id);
}

export function fitsPreferences(r: RecipeFlags, prefs: PreferenceId[]): boolean {
  return PREFERENCES.filter((p) => prefs.includes(p.id)).every((p) => !p.hides(r));
}

/** Link target for toggling one chip while keeping the others and the sort. */
export function togglePreferenceHref(base: string, prefs: PreferenceId[], id: PreferenceId, extra: Record<string, string> = {}) {
  const next = prefs.includes(id) ? prefs.filter((p) => p !== id) : [...prefs, id];
  const q = new URLSearchParams(extra);
  if (next.length) q.set("pref", next.join(","));
  const s = q.toString();
  return s ? `${base}?${s}` : base;
}
