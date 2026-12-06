import { describe, expect, it } from "vitest";
import { cookLogTagsFor } from "@/lib/config";
import { matchIngredient, parseLine } from "@/lib/ingredient-parser";
import { fitsPreferences, parsePreferences, togglePreferenceHref } from "@/lib/preferences";
import { seedIngredients } from "@/supabase/seed/ingredients";
import { worldDishes } from "@/supabase/seed/world";

const index = new Map<string, string>();
const byName = new Map(seedIngredients.map((i) => [i.name, i]));
for (const i of seedIngredients) for (const a of [i.name, ...(i.aliases ?? [])]) index.set(a.toLowerCase(), i.name);

function flagsOf(slug: string) {
  const d = worldDishes.find((x) => x.slug === slug)!;
  const flags = new Set<string>();
  for (const l of d.recipe.ingredients.split("\n")) {
    const name = matchIngredient(parseLine(l).ingredientText, index);
    for (const f of byName.get(name!)?.flags ?? []) flags.add(f);
    if (byName.get(name!)?.category === "egg") flags.add("egg_ingredient");
  }
  return { flags: [...flags], tags: d.recipe.tags, unmatched: 0 };
}

describe("ingredient table", () => {
  it("has no duplicate names or aliases, and every parent exists", () => {
    const seen = new Set<string>();
    for (const i of seedIngredients) {
      for (const a of new Set([i.name, ...(i.aliases ?? [])].map((s) => s.toLowerCase()))) {
        expect(seen.has(a), a).toBe(false);
        seen.add(a);
      }
      if (i.parent) expect(byName.has(i.parent), i.parent).toBe(true);
    }
  });

  it("matches every ingredient line of the 60 world dishes", () => {
    const unmatched = worldDishes.flatMap((d) =>
      d.recipe.ingredients.split("\n").filter((l) => !matchIngredient(parseLine(l).ingredientText, index)).map((l) => `${d.slug}: ${l}`),
    );
    expect(unmatched).toEqual([]);
  });

  it("labels Kung Pao chicken with peanut, soy, gluten and alcohol", () => {
    const { flags } = flagsOf("kung-pao-chicken");
    for (const f of ["peanut", "soy", "gluten", "alcohol", "meat"]) expect(flags).toContain(f);
  });

  it("keeps rice flour gluten-free and sesame oil as sesame", () => {
    expect(byName.get(matchIngredient("rice flour", index)!)?.flags ?? []).not.toContain("gluten");
    expect(matchIngredient("toasted sesame oil", index)).toBe("sesame oil");
    expect(matchIngredient("coconut milk", index)).toBe("coconut milk");
  });
});

describe("preferences", () => {
  it("parses only known chips", () => {
    expect(parsePreferences("vegetarian,bogus,no-alcohol")).toEqual(["no-alcohol", "vegetarian"]);
  });
  it("hides meat from vegetarian and peanuts from nut-free", () => {
    const kp = flagsOf("kung-pao-chicken");
    expect(fitsPreferences(kp, ["vegetarian"])).toBe(false);
    expect(fitsPreferences(kp, ["nut-free"])).toBe(false);
    expect(fitsPreferences(kp, [])).toBe(true);
    expect(fitsPreferences(flagsOf("tomato-egg-stir-fry"), ["vegetarian", "no-alcohol"])).toBe(true);
  });
  it("no-raw-egg uses the raw-egg rule, not the egg allergen", () => {
    expect(fitsPreferences({ flags: ["egg", "gluten"], tags: ["no-bake"], unmatched: 0 }, ["no-raw-egg"])).toBe(true);
    expect(fitsPreferences({ flags: ["egg", "egg_ingredient"], tags: ["no-bake"], unmatched: 0 }, ["no-raw-egg"])).toBe(false);
  });
  it("toggles a chip in the URL", () => {
    expect(togglePreferenceHref("/d/x", ["vegetarian"], "no-alcohol")).toBe("/d/x?pref=vegetarian%2Cno-alcohol");
    expect(togglePreferenceHref("/d/x", ["vegetarian"], "vegetarian")).toBe("/d/x");
  });
});

describe("taste tags", () => {
  it("offers savoury tags for mains and sweet tags for desserts", () => {
    expect(cookLogTagsFor("main")).toContain("spicier");
    expect(cookLogTagsFor("main")).not.toContain("boozier");
    expect(cookLogTagsFor("dessert")).toContain("less_sweet");
    expect(cookLogTagsFor("dessert")).toContain("would_cook_again");
  });
});
