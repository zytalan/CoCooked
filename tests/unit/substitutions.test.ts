import { describe, expect, it } from "vitest";
import { seedIngredients } from "@/supabase/seed/ingredients";
import { swapIngredients } from "@/supabase/seed/ingredients-swaps";
import { seedSwaps } from "@/supabase/seed/substitutions";
import { chooseSwap, goalById, planGoal, planSummary, renderTarget, rewriteSteps, violates, type IngInfo, type SwapLine } from "@/lib/substitutions";

const byName = new Map<string, IngInfo>(
  seedIngredients.map((i) => [i.name, { id: i.name, name: i.name, flags: i.flags ?? [], category: i.category, parent: i.parent ?? null }]),
);
const byId = byName; // ids are names in these tests
const g = (id: string) => goalById(id)!;
const line = (text: string, name: string | null, quantity: number | null, unit: string | null, prep: string | null = null): SwapLine =>
  ({ ingredient_id: name, original_text: text, quantity, unit, prep_note: prep, is_optional: false });

describe("swap table", () => {
  it("only names ingredients that exist", () => {
    const missing = seedSwaps.flatMap((s) => [s.from, ...s.to.map((t) => t.name)]).filter((n) => !byName.has(n));
    expect(missing).toEqual([]);
  });

  it("has a swap for (nearly) every ingredient a goal removes", () => {
    // doubanjiang: no good gluten-free swap yet. Swap targets themselves (gluten-free pastry) aren't checked.
    const known = new Set(["doubanjiang", ...swapIngredients.map((i) => i.name)]);
    for (const id of ["alcohol-free", "vegetarian", "vegan", "dairy-free", "egg-free", "gluten-free", "nut-free"]) {
      const gaps = [...byName.values()]
        .filter((i) => violates(g(id), i) && !chooseSwap(g(id), i.name, byName) && !known.has(i.name))
        .map((i) => i.name);
      expect(gaps, id).toEqual([]);
    }
  });

  it("never swaps in something that breaks the goal", () => {
    expect(chooseSwap(g("vegan"), "ladyfingers", byName)?.to[0].name).toBe("egg-free sponge fingers");
    expect(chooseSwap(g("gluten-free"), "ladyfingers", byName)?.to[0].name).toBe("gluten-free ladyfingers");
    expect(chooseSwap(g("gluten-free"), "spaghetti", byName)?.to[0].name).toBe("gluten-free pasta");
    expect(chooseSwap(g("egg-free"), "egg noodles", byName)?.to[0].name).toBe("wheat noodles");
  });
});

describe("drafts", () => {
  const tiramisu = [
    line("4 egg yolks", "egg yolks", 4, null),
    line("100 g sugar", "sugar", 100, "g"),
    line("500 g mascarpone", "mascarpone", 500, "g"),
    line("60 ml marsala", "marsala", 60, "ml"),
    line("200 g ladyfingers", "ladyfingers", 200, "g"),
    line("a mystery biscuit", null, null, null),
  ];

  it("makes tiramisu vegan, keeping amounts", () => {
    const p = planGoal(g("vegan"), tiramisu, byId, byName);
    expect(p.lines).toContain("4 tsp cornstarch");
    expect(p.lines).toContain("375 g vegan cream cheese");
    expect(p.lines).toContain("125 g oat cream");
    expect(p.lines).toContain("200 g egg-free sponge fingers");
    expect(p.lines).toContain("60 ml marsala"); // alcohol is fine for vegan
    expect(p.unmatched).toBe(1);
    expect(planSummary(p)).toMatch(/^Vegan version: egg yolks → cornstarch; mascarpone → vegan cream cheese \+ oat cream/);
  });

  it("makes it alcohol-free and safe without raw egg", () => {
    expect(planGoal(g("alcohol-free"), tiramisu, byId, byName).lines).toContain("60 ml white grape juice");
    const safe = planGoal(g("no-raw-egg"), tiramisu, byId, byName);
    expect(safe.lines[0]).toBe("4 pasteurized egg yolks");
    expect(safe.swaps).toHaveLength(1);
  });

  it("says when nothing needs changing", () => {
    expect(planGoal(g("nut-free"), tiramisu, byId, byName).needed).toBe(false);
  });

  it("renders counted swaps and keeps prep notes", () => {
    expect(renderTarget({ name: "ground flaxseed", perCount: { q: 1, unit: "tbsp" } }, line("2 eggs", "eggs", 2, null))).toBe("2 tbsp ground flaxseed");
    expect(renderTarget({ name: "tofu", factor: 1 }, line("500 g chicken thighs, diced", "chicken thighs", 500, "g", "diced"))).toBe("500 g tofu, diced");
    expect(renderTarget({ name: "agar", factor: 0.5 }, line("gelatin", "gelatin", null, null))).toBe("agar");
  });

  it("rewrites ingredient names in the steps", () => {
    const p = planGoal(g("vegan"), tiramisu, byId, byName);
    expect(rewriteSteps(["Beat the mascarpone with the egg yolks."], p.swaps)).toEqual(["Beat the vegan cream cheese and oat cream with the cornstarch."]);
  });
});
