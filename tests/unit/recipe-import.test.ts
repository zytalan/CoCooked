import { describe, expect, it } from "vitest";
import { parseByRules } from "@/lib/recipe-import";

describe("paste a recipe (rules)", () => {
  it("reads headed recipes with bullets, numbering and times", () => {
    const r = parseByRules(`Grandma's Shakshuka
A quick weeknight dinner.
Serves: 4
Prep time: 10 mins
Cook time: 25 mins

Ingredients:
- 4 eggs
- 400 g canned tomatoes
• 1 red bell pepper, sliced
* salt, to taste

Method
1. Soften the onion and pepper in oil.
2) Add tomatoes and simmer 10 minutes.
Step 3: Crack in the eggs and cover until set.

Notes
Leftovers keep a day.`);
    expect(r.title).toBe("Grandma's Shakshuka");
    expect(r.summary).toBe("A quick weeknight dinner.");
    expect(r.servings).toBe(4);
    expect(r.totalMinutes).toBe(35);
    expect(r.ingredients).toEqual(["4 eggs", "400 g canned tomatoes", "1 red bell pepper, sliced", "salt, to taste"]);
    expect(r.steps).toEqual([
      "Soften the onion and pepper in oil.",
      "Add tomatoes and simmer 10 minutes.",
      "Crack in the eggs and cover until set.",
    ]);
  });

  it("guesses sections when there are no headings", () => {
    const r = parseByRules(`Mum's brownies
200 g dark chocolate
150 g butter
3 eggs
Melt the chocolate and butter together over low heat, then let it cool a little.
Whisk in the eggs one at a time and bake for 25 minutes at 180°C.`);
    expect(r.title).toBe("Mum's brownies");
    expect(r.ingredients).toEqual(["200 g dark chocolate", "150 g butter", "3 eggs"]);
    expect(r.steps).toHaveLength(2);
  });

  it("splits a single paragraph of method into steps", () => {
    const r = parseByRules(`Ingredients\n2 cups flour\n1 cup water\nInstructions\nMix the flour and water into a dough and knead it for ten minutes until smooth. Rest it covered for thirty minutes on the counter. Roll it thin and cut into strips, then boil for three minutes in salted water.`);
    expect(r.steps.length).toBe(3);
    expect(r.totalMinutes).toBeNull();
  });

  it("reads a total time with hours", () => {
    expect(parseByRules("Stew\nTotal time: 1 h 30 min\nIngredients\n1 kg beef\nMethod\nCook it slowly.").totalMinutes).toBe(90);
  });
});
