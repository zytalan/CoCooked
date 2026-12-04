import { describe, expect, it } from "vitest";
import { computeDiff, differencesLine, type DiffLine, type IngredientMeta } from "@/lib/diff";

const L = (ingredientId: string, quantity: number | null, unit: string | null = "g"): DiffLine => ({
  ingredientId, name: ingredientId, quantity, unit, isOptional: false,
});

const classic = [L("eggs", 4, null), L("sugar", 100), L("mascarpone", 500), L("marsala", 60, "ml")];
const meta = new Map<string, IngredientMeta>([
  ["eggs", { flags: ["egg"], category: "egg" }],
  ["sugar", { flags: [], category: "sweetener" }],
  ["mascarpone", { flags: ["dairy"], category: "dairy" }],
  ["marsala", { flags: ["alcohol"], category: "alcohol" }],
  ["rum", { flags: ["alcohol"], category: "alcohol" }],
  ["cream", { flags: ["dairy"], category: "dairy" }],
  ["vanilla", { flags: [], category: "flavouring" }],
]);

describe("computeDiff", () => {
  it("finds added, removed and changed ingredients", () => {
    const rum = [L("eggs", 4, null), L("sugar", 80), L("mascarpone", 500), L("rum", 60, "ml")];
    const d = computeDiff(classic, rum);
    expect(d.added.map((a) => a.key)).toEqual(["rum"]);
    expect(d.removed.map((a) => a.key)).toEqual(["marsala"]);
    expect(d.changed).toHaveLength(1);
    expect(d.changed[0]).toMatchObject({ key: "sugar", pct: -0.2 });
  });
  it("has no pct when units differ", () => {
    const d = computeDiff([L("sugar", 100, "g")], [L("sugar", 0.5, "cup")]);
    expect(d.changed[0].pct).toBeNull();
  });
  it("sums repeated lines of the same ingredient", () => {
    const d = computeDiff([L("sugar", 100)], [L("sugar", 60), L("sugar", 40)]);
    expect(d.changed).toHaveLength(0);
  });
  it("keys unmatched lines by text", () => {
    const d = computeDiff([{ ingredientId: null, name: "Yuzu", quantity: 1, unit: null, isOptional: false }], []);
    expect(d.removed[0].key).toBe("text:yuzu");
  });
});

describe("differencesLine", () => {
  it("puts alcohol and eggs first and drops small changes", () => {
    const eggless = [L("cream", 300, "ml"), L("sugar", 95), L("mascarpone", 500), L("vanilla", 1, null)];
    const line = differencesLine(computeDiff(classic, eggless), meta, 3);
    expect(line).toEqual(["no eggs", "no marsala", "uses cream"]);
  });
  it("renders quantity changes as percentages", () => {
    const less = [L("eggs", 4, null), L("sugar", 80), L("mascarpone", 500), L("marsala", 60, "ml")];
    expect(differencesLine(computeDiff(classic, less), meta)).toEqual(["20% less sugar"]);
  });
});
