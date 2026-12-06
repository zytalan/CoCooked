import { describe, expect, it } from "vitest";
import { addLines, byAisle, displayAmount, listAsText, type GroceryLine } from "@/lib/grocery";

const l = (name: string | null, quantity: number | null, unit: string | null, category: string | null, extra: Partial<GroceryLine> = {}): GroceryLine =>
  ({ name, text: `${quantity ?? ""} ${unit ?? ""} ${name ?? "mystery"}`.trim(), quantity, unit, category, staple: false, optional: false, ...extra });

describe("grocery list", () => {
  it("merges the same ingredient across recipes, converting metric units", () => {
    let list = addLines([], [l("butter", 250, "g", "fat"), l("salt", 1, "tsp", "spice", { staple: true }), l("eggs", 3, null, "egg")], "Brownies");
    list = addLines(list, [l("butter", 1, "kg", "fat"), l("eggs", 2, "piece", "egg"), l(null, null, null, null, { text: "a mystery biscuit" })], "Cake");
    const butter = list.find((i) => i.name === "butter")!;
    expect(displayAmount(butter)).toBe("1¼ kg");
    expect(butter.recipes).toEqual(["Brownies", "Cake"]);
    expect(displayAmount(list.find((i) => i.name === "eggs")!)).toBe("5");
    expect(list.some((i) => i.name === "salt")).toBe(false);
    expect(list.find((i) => i.name === "a mystery biscuit")?.aisle).toBe("Other");
  });

  it("keeps different units apart and groups by aisle", () => {
    const list = addLines([], [l("sugar", 100, "g", "sweetener"), l("sugar", 2, "tbsp", "sweetener"), l("tomatoes", 400, "g", "vegetable")], "Sauce");
    expect(list.filter((i) => i.name === "sugar")).toHaveLength(2);
    expect(byAisle(list).map((g) => g.aisle)).toEqual(["Fruit & veg", "Baking"]);
    expect(listAsText(list)).toBe("Fruit & veg\n- 400 g tomatoes\n\nBaking\n- 100 g sugar\n- 2 tbsp sugar");
  });
});
