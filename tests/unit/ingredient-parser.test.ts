import { describe, expect, it } from "vitest";
import { formatLine, matchIngredient, parseLine } from "@/lib/ingredient-parser";

describe("parseLine", () => {
  it("reads quantity, unit, name and prep note", () => {
    expect(parseLine("500 g mascarpone, softened")).toMatchObject({
      quantity: 500, unit: "g", ingredientText: "mascarpone", prepNote: "softened", isOptional: false,
    });
  });
  it("handles fractions, word units and optional", () => {
    expect(parseLine("1/2 teaspoon salt")).toMatchObject({ quantity: 0.5, unit: "tsp", ingredientText: "salt" });
    expect(parseLine("1 1/2 cups of milk")).toMatchObject({ quantity: 1.5, unit: "cup", ingredientText: "milk" });
    expect(parseLine("½ tbsp rum (optional)")).toMatchObject({ quantity: 0.5, unit: "tbsp", ingredientText: "rum", isOptional: true });
  });
  it("treats bare counts as pieces-less quantities and 'to taste' as a unit", () => {
    expect(parseLine("4 eggs, separated")).toMatchObject({ quantity: 4, unit: null, ingredientText: "eggs", prepNote: "separated" });
    expect(parseLine("salt, to taste")).toMatchObject({ quantity: null, unit: "to taste", ingredientText: "salt" });
  });
  it("does not mistake a word starting like a unit for a unit", () => {
    expect(parseLine("2 large eggs")).toMatchObject({ quantity: 2, unit: null, ingredientText: "large eggs" });
  });
});

describe("matchIngredient", () => {
  const aliases = new Map([
    ["mascarpone", "masc"], ["savoiardi", "lady"], ["ladyfingers", "lady"],
    ["chocolate", "choc"], ["dark chocolate", "dark"], ["rum", "rum"], ["dark rum", "darkrum"],
  ]);
  it("prefers exact alias", () => expect(matchIngredient("Savoiardi", aliases)).toBe("lady"));
  it("falls back to the longest whole-word alias", () => {
    expect(matchIngredient("finely chopped dark chocolate", aliases)).toBe("dark");
    expect(matchIngredient("good dark rum", aliases)).toBe("darkrum");
  });
  it("needs whole words", () => expect(matchIngredient("rumtopf", aliases)).toBeNull());
  it("returns null when nothing fits", () => expect(matchIngredient("yuzu", aliases)).toBeNull());
});

describe("formatLine", () => {
  it("round-trips a parsed line", () => {
    const p = parseLine("60 ml dark rum (optional)");
    const s = formatLine({ quantity: p.quantity, unit: p.unit, name: "dark rum", prepNote: p.prepNote, isOptional: p.isOptional });
    expect(s).toBe("60 ml dark rum (optional)");
    expect(parseLine(s)).toMatchObject({ quantity: 60, unit: "ml", ingredientText: "dark rum", isOptional: true });
  });
});
