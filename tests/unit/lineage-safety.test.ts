import { describe, expect, it } from "vitest";
import { ancestry, buildTree, descendants } from "@/lib/lineage";
import { safetyWarnings } from "@/lib/safety";

const rs = [
  { id: "a", parentId: null },
  { id: "b", parentId: "a" },
  { id: "c", parentId: "b" },
  { id: "d", parentId: "a" },
];

describe("lineage", () => {
  it("builds a tree", () => {
    const [root] = buildTree(rs);
    expect(root.id).toBe("a");
    expect(root.children.map((c) => c.id)).toEqual(["b", "d"]);
  });
  it("walks ancestry root-first", () => {
    expect(ancestry("c", new Map(rs.map((r) => [r.id, r]))).map((r) => r.id)).toEqual(["a", "b"]);
  });
  it("counts all descendants", () => {
    expect(descendants("a", rs).map((r) => r.id).sort()).toEqual(["b", "c", "d"]);
  });
});

describe("safetyWarnings", () => {
  it("warns about raw egg only for no-bake recipes", () => {
    expect(safetyWarnings([["egg", "egg_ingredient"]], ["no-bake"]).some((w) => w.includes("raw"))).toBe(true);
    expect(safetyWarnings([["egg", "egg_ingredient"]], ["baked"]).some((w) => w.includes("raw"))).toBe(false);
    // ladyfingers contain egg but are baked: allergen, not raw-egg risk
    const lf = safetyWarnings([["gluten", "egg"]], ["no-bake"]);
    expect(lf.some((w) => w.includes("raw"))).toBe(false);
    expect(lf.some((w) => w.includes("egg"))).toBe(true);
  });
  it("lists alcohol and allergens", () => {
    const w = safetyWarnings([["alcohol"], ["dairy"], ["gluten", "egg"]]);
    expect(w).toContain("Contains alcohol.");
    expect(w.at(-1)).toBe("Allergens: milk, egg, wheat/gluten.");
  });
});
