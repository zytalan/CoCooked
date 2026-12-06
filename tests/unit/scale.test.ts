import { describe, expect, it } from "vitest";
import { formatQuantity, scaleLine, stepTimer } from "@/lib/scale";

describe("scaleLine", () => {
  it("scales the leading quantity only", () => {
    expect(scaleLine("200 g mascarpone, softened", 2)).toBe("400 g mascarpone, softened");
    expect(scaleLine("1 1/2 cups flour", 2)).toBe("3 cups flour");
    expect(scaleLine("½ tsp salt", 3)).toBe("1½ tsp salt");
    expect(scaleLine("3 cloves garlic", 0.5)).toBe("1½ cloves garlic");
    expect(scaleLine("2-3 dried chillies", 2)).toBe("4–6 dried chillies");
    expect(scaleLine("salt, to taste", 2)).toBe("salt, to taste");
  });
  it("formats like a cook would", () => {
    expect(formatQuantity(0.333)).toBe("⅓");
    expect(formatQuantity(2.5)).toBe("2½");
    expect(formatQuantity(1.17)).toBe("1.2");
    expect(formatQuantity(437.5)).toBe("438");
  });
});

describe("stepTimer", () => {
  it("finds the time in a step", () => {
    expect(stepTimer("Simmer 10 minutes, stirring.")?.seconds).toBe(600);
    expect(stepTimer("Bake 25–30 min")?.seconds).toBe(1800);
    expect(stepTimer("Chill at least 6 hours.")?.seconds).toBe(21600);
    expect(stepTimer("Stir until glossy.")).toBeNull();
  });
});
