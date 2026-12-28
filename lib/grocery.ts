/**
 * Grocery list (roadmap: "grocery list from missing ingredients"). Pure helpers;
 * the list lives in the browser (localStorage), so it works signed out and
 * nothing about anyone's shopping is stored on the server.
 */
import { formatQuantity } from "./scale";

export type GroceryLine = {
  name: string | null; // matched ingredient, or null for a line we don't recognise
  text: string; // as the author wrote it
  quantity: number | null;
  unit: string | null;
  category: string | null;
  staple: boolean;
  optional: boolean;
};

export type GroceryItem = {
  key: string;
  name: string;
  quantity: number | null;
  unit: string | null;
  aisle: Aisle;
  recipes: string[];
  checked: boolean;
};

export const AISLES = ["Fruit & veg", "Meat & fish", "Dairy & eggs", "Bakery", "Pasta, rice & grains", "Baking", "Sauces & condiments", "Spices", "Tins, jars & pantry", "Drinks", "Other"] as const;
export type Aisle = (typeof AISLES)[number];

const AISLE_OF: Record<string, Aisle> = {
  vegetable: "Fruit & veg", fruit: "Fruit & veg", herb: "Fruit & veg", tofu: "Fruit & veg",
  meat: "Meat & fish", poultry: "Meat & fish", "cured meat": "Meat & fish", fish: "Meat & fish", seafood: "Meat & fish", "meat-alt": "Meat & fish",
  dairy: "Dairy & eggs", cheese: "Dairy & eggs", egg: "Dairy & eggs", "egg-pasteurized": "Dairy & eggs", "dairy-alt": "Dairy & eggs", fat: "Dairy & eggs",
  bread: "Bakery", biscuit: "Bakery", pastry: "Bakery", dough: "Bakery", wrapper: "Bakery",
  pasta: "Pasta, rice & grains", noodle: "Pasta, rice & grains", grain: "Pasta, rice & grains", starch: "Pasta, rice & grains",
  flour: "Baking", leavener: "Baking", sweetener: "Baking", chocolate: "Baking", setting: "Baking", flavouring: "Baking", nut: "Baking", seed: "Baking", "egg-alt": "Baking",
  sauce: "Sauces & condiments", vinegar: "Sauces & condiments", pickle: "Sauces & condiments",
  spice: "Spices", seasoning: "Spices",
  stock: "Tins, jars & pantry", legume: "Tins, jars & pantry", seaweed: "Tins, jars & pantry", coffee: "Tins, jars & pantry", tea: "Tins, jars & pantry",
  alcohol: "Drinks", juice: "Drinks", liquid: "Drinks",
};

export const aisleFor = (category: string | null): Aisle => (category && AISLE_OF[category]) || "Other";

/** Metric units merge (500 g + 1 kg = 1.5 kg); the rest only merge with the same unit. */
function normalise(q: number | null, unit: string | null): { q: number | null; unit: string | null } {
  if (q == null) return { q, unit };
  if (unit === "kg") return { q: q * 1000, unit: "g" };
  if (unit === "l") return { q: q * 1000, unit: "ml" };
  return { q, unit: unit === "piece" ? null : unit };
}

export function displayAmount(item: Pick<GroceryItem, "quantity" | "unit">): string {
  const { quantity: q, unit } = item;
  if (q == null) return "";
  if (unit === "g" && q >= 1000) return `${formatQuantity(q / 1000)} kg`;
  if (unit === "ml" && q >= 1000) return `${formatQuantity(q / 1000)} l`;
  if (unit === "to taste") return "";
  return unit ? `${formatQuantity(q)} ${unit}` : formatQuantity(q);
}

/** Adds a recipe's lines (already scaled) to a list, merging what's already there. */
export function addLines(list: GroceryItem[], lines: GroceryLine[], recipeTitle: string, opts: { skipStaples: boolean } = { skipStaples: true }): GroceryItem[] {
  const out = list.map((i) => ({ ...i, recipes: [...i.recipes] }));
  for (const l of lines) {
    if (opts.skipStaples && l.staple) continue;
    const name = l.name ?? l.text;
    const { q, unit } = normalise(l.name ? l.quantity : null, l.name ? l.unit : null);
    const key = `${name.toLowerCase()}|${unit ?? ""}`;
    const found = out.find((i) => i.key === key && !i.checked);
    if (found) {
      found.quantity = found.quantity != null && q != null ? found.quantity + q : found.quantity ?? q;
      if (!found.recipes.includes(recipeTitle)) found.recipes.push(recipeTitle);
    } else {
      out.push({ key, name, quantity: q, unit, aisle: l.name ? aisleFor(l.category) : "Other", recipes: [recipeTitle], checked: false });
    }
  }
  return out;
}

export function byAisle(list: GroceryItem[]) {
  return AISLES.map((a) => ({ aisle: a, items: list.filter((i) => i.aisle === a).sort((x, y) => x.name.localeCompare(y.name)) })).filter((g) => g.items.length);
}

/** Plain text for copying into a notes app or a message. */
export function listAsText(list: GroceryItem[]): string {
  return byAisle(list.filter((i) => !i.checked))
    .map((g) => `${g.aisle}\n${g.items.map((i) => `- ${[displayAmount(i), i.name].filter(Boolean).join(" ")}`).join("\n")}`)
    .join("\n\n");
}

export const STORAGE_KEY = "twistdish:grocery";
/** The key used before the rename; a list saved under it is moved to STORAGE_KEY on first read. */
export const LEGACY_STORAGE_KEY = "cocooked:grocery";
