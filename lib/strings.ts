/**
 * UI strings (D8: English only, but kept in one place so a second locale
 * is a new object, not a code change). Add keys here rather than inline text
 * for anything a translator would need to touch.
 */
const en = {
  appName: "TwistDish",
  tagline: "Every version of a dish, ranked by people who actually made it.",
  needsCooks: "Needs cooks",
  needsCooksHint: (n: number) => `Fewer than ${n} people have logged a cook. Try one and your rating decides where it lands.`,
  iCookedIt: "I cooked it",
  fork: "Twist this version",
  compare: "Compare",
  familyTree: "Family tree",
  cooks: (n: number) => (n === 1 ? "1 cook" : `${n} cooks`),
  versions: (n: number) => (n === 1 ? "1 version" : `${n} versions`),
  forks: (n: number) => (n === 1 ? "1 twist" : `${n} twists`),
  tag: {
    sweeter: "sweeter",
    less_sweet: "less sweet",
    boozier: "boozier",
    less_boozy: "less boozy",
    saltier: "saltier",
    less_salty: "less salty",
    spicier: "spicier",
    milder: "milder",
    crispier: "crispier",
    saucier: "saucier",
    richer: "richer",
    lighter: "lighter",
    easier: "easier",
    harder: "harder",
    would_cook_again: "would cook again",
  } as Record<string, string>,
  sort: { top: "Top", newest: "Newest", forked: "Most twisted" },
  difficulty: ["", "Easy", "Medium", "Hard"],
  safety: {
    raw_egg_risk:
      "Contains raw or lightly cooked egg. Not advised during pregnancy, or for young children, older adults or anyone immunocompromised. Pasteurized eggs lower the risk.",
    alcohol: "Contains alcohol.",
    allergens: (list: string) => `Allergens: ${list}.`,
  },
};

export const t = en;
