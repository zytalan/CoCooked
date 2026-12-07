/**
 * Product defaults from the Stage 1 spec (§2, D1–D8).
 * None of these were confirmed yet; each one lives here so changing a
 * decision is a one-line edit rather than a hunt through the code.
 */
export const config = {
  /**
   * D1: licence stamped on every new original recipe. Alan, 2026-12-07:
   * CC BY-NC-SA (no commercial reuse). A fork keeps its parent's licence,
   * because ShareAlike requires adaptations to use the same one.
   */
  recipeLicence: {
    id: "CC-BY-NC-SA-4.0",
    label: "CC BY-NC-SA 4.0",
    url: "https://creativecommons.org/licenses/by-nc-sa/4.0/",
  },

  /** D2: Bayesian ranking from cook logs only. */
  ranking: {
    /** Prior weight C in score = (C·m + Σratings) / (C + n). */
    priorWeight: 3,
    /** Recipes with fewer counted logs go to "Needs cooks" instead of the ranked list. */
    needsCooksBelow: 3,
    /** Use the dish's own mean as the prior once it has this many counted logs; else the global mean. */
    dishPriorMinLogs: 10,
    /** Fallback prior when the whole site has no logs yet. */
    defaultPrior: 3.5,
  },

  /** Differences line (spec §4): ignore quantity changes smaller than this. */
  diffMinQuantityChange: 0.15,

  /** D4: dish categories open for new dishes (widened 2026-12 with the world set). */
  categories: ["main", "soup", "side", "snack", "dessert", "breakfast", "drink"] as const,

  /**
   * Who can add a dish (roadmap item 10). "approve": anyone signed in can
   * suggest one and the admin approves it on /admin; "open": it goes live at once.
   */
  dishSuggestions: "approve" as "approve" | "open",

  /**
   * D5: whether sign-up needs an invite code. Alan, 2026-12-04: anyone can
   * sign up. Invite links (/join/<code>) still work and are recorded.
   */
  inviteOnly: false,

  /**
   * Anyone can read dishes, recipes, compare, trees and profiles without an
   * account (Alan, 2026-12-04). Cooking, forking and editing need sign-in.
   * This loosens the spec's D5, which had the whole site behind sign-in.
   */
  publicBrowsing: true,

  /** D7: authors may edit published recipes; each edit bumps `revision`. */
  allowRecipeEdits: true,

  /** D8: UI locale. Strings live in lib/strings.ts. */
  locale: "en",

  /**
   * F8: taste tags on a cook log. Sweet dishes (category "dessert") get the
   * sweet set, everything else the savoury set; both get the common tags.
   */
  cookLogTagSets: {
    sweet: ["sweeter", "less_sweet", "boozier", "less_boozy"],
    savoury: ["saltier", "less_salty", "spicier", "milder", "crispier", "saucier"],
    common: ["richer", "lighter", "easier", "harder", "would_cook_again"],
  },

  /** Every tag a cook log may carry (validation). */
  cookLogTags: [
    "sweeter", "less_sweet", "boozier", "less_boozy",
    "saltier", "less_salty", "spicier", "milder", "crispier", "saucier",
    "richer", "lighter", "easier", "harder", "would_cook_again",
  ] as const,

  /** D3: fixed unit list. No conversion or scaling in Stage 1. */
  units: ["g", "kg", "ml", "l", "tsp", "tbsp", "cup", "piece", "pinch", "to taste"] as const,
} as const;

/** Licences a recipe row may carry (older recipes keep the one they were published under). */
const LICENCES: Record<string, { label: string; url: string }> = {
  "CC-BY-NC-SA-4.0": { label: "CC BY-NC-SA 4.0", url: "https://creativecommons.org/licenses/by-nc-sa/4.0/" },
  "CC-BY-SA-4.0": { label: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
};

export function licenceInfo(id: string | null | undefined) {
  return (id && LICENCES[id]) || { label: id || config.recipeLicence.label, url: config.recipeLicence.url };
}

export type CookLogTag = (typeof config.cookLogTags)[number];
export type Unit = (typeof config.units)[number];

/** Taste tags offered for a dish category. */
export function cookLogTagsFor(category: string | null | undefined): CookLogTag[] {
  const sets = config.cookLogTagSets;
  const first = category === "dessert" ? sets.sweet : sets.savoury;
  return [...first, ...sets.common] as CookLogTag[];
}
