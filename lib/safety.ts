/** F13: warnings computed from ingredient flags. */
import { t } from "./strings";

const ALLERGENS: Record<string, string> = {
  dairy: "milk",
  egg: "egg",
  gluten: "wheat/gluten",
  nut: "tree nuts",
  peanut: "peanuts",
  soy: "soy",
  fish: "fish",
  shellfish: "shellfish",
  sesame: "sesame",
  mustard: "mustard",
  sulphites: "sulphites",
};

/** Raw-egg risk: see safetyWarnings. */
export function hasRawEggRisk(flags: Iterable<string>, recipeTags: string[] = []): boolean {
  const f = new Set(flags);
  return f.has("raw_egg_risk") || (f.has("egg_ingredient") && recipeTags.includes("no-bake"));
}

/**
 * Raw-egg risk: an ingredient flagged `raw_egg_risk`, or an actual egg ingredient
 * (`egg_ingredient`, added for category "egg") in a recipe tagged "no-bake"
 * (eggs in a baked brownie are cooked; in tiramisu they are not). Ingredients that
 * merely contain egg, like ladyfingers, are already baked: allergen only.
 */
export function safetyWarnings(flagSets: string[][], recipeTags: string[] = []): string[] {
  const flags = new Set(flagSets.flat());
  const out: string[] = [];
  if (hasRawEggRisk(flags, recipeTags))
    out.push(t.safety.raw_egg_risk);
  if (flags.has("alcohol")) out.push(t.safety.alcohol);
  const allergens = Object.entries(ALLERGENS)
    .filter(([f]) => flags.has(f))
    .map(([, label]) => label);
  if (allergens.length) out.push(t.safety.allergens(allergens.join(", ")));
  return out;
}
