/**
 * Product defaults from the Stage 1 spec (§2, D1–D8).
 * None of these were confirmed yet; each one lives here so changing a
 * decision is a one-line edit rather than a hunt through the code.
 */
export const config = {
  /** D1: licence stamped on every published recipe. */
  recipeLicence: {
    id: "CC-BY-SA-4.0",
    label: "CC BY-SA 4.0",
    url: "https://creativecommons.org/licenses/by-sa/4.0/",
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

  /** D4: dish categories open for new dishes. */
  categories: ["dessert"] as const,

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

  /** F8: the fixed set of taste tags on a cook log. */
  cookLogTags: [
    "sweeter",
    "less_sweet",
    "boozier",
    "less_boozy",
    "richer",
    "lighter",
    "easier",
    "harder",
    "would_cook_again",
  ] as const,

  /** D3: fixed unit list. No conversion or scaling in Stage 1. */
  units: ["g", "kg", "ml", "l", "tsp", "tbsp", "cup", "piece", "pinch", "to taste"] as const,
} as const;

export type CookLogTag = (typeof config.cookLogTags)[number];
export type Unit = (typeof config.units)[number];
