/**
 * Curated swap table (PRD "Substitution"; roadmap Phase 4, pulled forward).
 *
 * Each entry: one ingredient → replacement line(s), with how-to and safety notes.
 * Several entries for the same ingredient are alternatives in order of preference:
 * for a goal ("make it vegan") the first one whose replacements don't break the
 * goal is used. Swaps also apply to child ingredients (spaghetti → dried pasta's swap)
 * unless the child has its own.
 *
 * Amounts:
 *   factor   — same unit as the original line, quantity × factor ("200 ml cream" → "200 ml oat cream")
 *   perCount — for counted lines with no unit ("2 eggs" → "2 tbsp ground flaxseed")
 * A line without a quantity, or a unit the swap has no rule for, gets the name only.
 *
 * Swaps are starting points. A draft made with them is marked untested until someone cooks it.
 */

export type SwapTarget = { name: string; factor?: number; perCount?: { q: number; unit: string } };
export type SeedSwap = { from: string; to: SwapTarget[]; note?: string; safety?: string };

const same = (name: string, perCount?: { q: number; unit: string }): SwapTarget => ({ name, factor: 1, perCount });

export const seedSwaps: SeedSwap[] = [
  // ── alcohol ────────────────────────────────────────────────────────────
  { from: "marsala", to: [same("white grape juice")], note: "Add a drop of vanilla. For tiramisu, more coffee in the soak works too." },
  { from: "rum", to: [same("apple juice")], note: "A few drops of alcohol-free rum flavouring bring the taste back." },
  { from: "coffee liqueur", to: [same("coffee syrup")], note: "Or strong coffee with a spoon of sugar." },
  { from: "amaretto", to: [same("white grape juice")], note: "Amaretto's almond taste is lost; almond extract usually contains alcohol." },
  { from: "brandy", to: [same("apple juice")] },
  { from: "vanilla extract", to: [same("alcohol-free vanilla")], note: "Or scrape a vanilla bean." },
  { from: "red wine", to: [same("vegetable stock")], note: "Add a splash of red grape juice and a little vinegar for the fruit and acidity wine gives." },
  { from: "white wine", to: [same("vegetable stock")], note: "Add a squeeze of lemon for acidity." },
  { from: "shaoxing wine", to: [same("vegetable stock")], note: "Adds less depth. A splash of rice vinegar and a pinch of sugar help." },
  { from: "sake", to: [same("water")], note: "Add a pinch of sugar." },
  { from: "mirin", to: [same("rice vinegar"), { name: "sugar", factor: 1 / 3 }], note: "Stir until the sugar dissolves." },

  // ── eggs ───────────────────────────────────────────────────────────────
  {
    from: "eggs",
    to: [{ name: "ground flaxseed", perCount: { q: 1, unit: "tbsp" } }, { name: "water", perCount: { q: 3, unit: "tbsp" } }],
    note: "Mix and rest 10 minutes until gel-like. Works for binding in cakes, cookies and batters, not for custards, meringues or omelettes.",
  },
  { from: "egg yolks", to: [{ name: "cornstarch", perCount: { q: 1, unit: "tsp" } }], note: "For custards and creams: thicken the milk with cornstarch instead. The texture is lighter and less rich." },
  { from: "egg whites", to: [{ name: "aquafaba", perCount: { q: 2, unit: "tbsp" } }], note: "The liquid from a can of chickpeas whips like egg white. Add a pinch of cream of tartar." },
  { from: "ladyfingers", to: [same("egg-free sponge fingers")], note: "Or slices of an eggless sponge cake." },
  { from: "ladyfingers", to: [same("gluten-free ladyfingers")] },
  { from: "egg noodles", to: [same("wheat noodles")] },
  { from: "egg noodles", to: [same("rice noodles")], note: "Soak or boil briefly: rice noodles go soft fast." },
  { from: "fresh egg pasta", to: [same("dried pasta")], note: "Most dried pasta is just durum wheat and water. Check the packet." },
  { from: "fresh egg pasta", to: [same("gluten-free pasta")] },

  // ── dairy ──────────────────────────────────────────────────────────────
  { from: "mascarpone", to: [{ name: "vegan cream cheese", factor: 0.75 }, { name: "oat cream", factor: 0.25 }], note: "Beat together until smooth and chill. Less rich than mascarpone." },
  { from: "heavy cream", to: [same("coconut cream")], note: "To whip, chill the can overnight and use only the thick part. For savoury sauces oat cream tastes more neutral." },
  { from: "whole milk", to: [same("oat milk")], note: "Soy milk works too and has more protein for custards." },
  { from: "butter", to: [same("vegan butter")], note: "Use block vegan butter for pastry and cookies; tub spreads have more water." },
  { from: "brown butter", to: [same("vegan butter")], note: "Vegan butter browns less. Toast it gently and add a pinch of salt." },
  { from: "cream cheese", to: [same("vegan cream cheese")] },
  { from: "greek yogurt", to: [same("coconut yogurt")], note: "Pick an unsweetened one." },
  { from: "ricotta", to: [same("tofu")], note: "Crumble firm tofu with a little lemon juice, salt and olive oil." },
  { from: "condensed milk", to: [same("coconut condensed milk")] },
  { from: "milk chocolate", to: [same("dairy-free chocolate")] },
  { from: "white chocolate", to: [same("dairy-free chocolate")], note: "Dairy-free white chocolate exists but is hard to find; the dish will look and taste different." },
  { from: "parmesan", to: [{ name: "nutritional yeast", factor: 0.5 }], note: "Nutritional yeast is lighter than cheese, so use about half the weight. Add salt to taste." },
  { from: "pecorino", to: [{ name: "nutritional yeast", factor: 0.5 }], note: "Add a little extra salt: pecorino is salty." },
  { from: "mozzarella", to: [same("vegan cheese")], note: "Vegan cheeses melt differently. Cover the dish to help them melt." },
  { from: "cheddar", to: [same("vegan cheese")] },
  { from: "monterey jack", to: [same("vegan cheese")] },
  { from: "american cheese", to: [same("vegan cheese")] },
  { from: "raclette cheese", to: [same("vegan cheese")] },
  { from: "gruyère", to: [same("vegan cheese")] },
  { from: "buttermilk", to: [same("soy milk")], note: "Stir 1 tbsp lemon juice into each cup and wait 5 minutes." },
  { from: "crème fraîche", to: [same("coconut yogurt")] },
  { from: "sour cream", to: [same("coconut yogurt")], note: "Add a squeeze of lemon." },
  { from: "puff pastry", to: [same("vegan puff pastry")], note: "Many shop-bought puff pastries are made with oil and are already vegan. Check the label." },
  { from: "puff pastry", to: [same("gluten-free puff pastry")] },
  { from: "shortcrust pastry", to: [same("vegan shortcrust pastry")] },
  { from: "shortcrust pastry", to: [same("gluten-free shortcrust pastry")] },

  // ── meat and fish ──────────────────────────────────────────────────────
  { from: "gelatin", to: [{ name: "agar", factor: 0.5 }], note: "Agar sets firmer, so start with about half. It only sets after boiling for 1–2 minutes, and it sets at room temperature. Test a spoonful on a cold plate." },
  { from: "chicken", to: [same("tofu")], note: "Press firm tofu for 15 minutes, cut it like the chicken and brown it well before adding sauce." },
  { from: "chicken", to: [same("king oyster mushrooms")] },
  { from: "duck", to: [same("smoked tofu")] },
  { from: "beef", to: [same("king oyster mushrooms")], note: "Slice thickly and sear hard. Mushrooms shrink, so you may want more." },
  { from: "minced beef", to: [same("plant-based mince")] },
  { from: "minced pork", to: [same("plant-based mince")] },
  { from: "veal", to: [same("king oyster mushrooms")] },
  { from: "pork", to: [same("tofu")], note: "Press and brown firm tofu first." },
  { from: "pork belly", to: [same("smoked tofu")] },
  { from: "smoked pork chops", to: [same("smoked tofu")] },
  { from: "bacon", to: [same("smoked tofu")], note: "Dice small and fry until crisp. A pinch of smoked paprika helps." },
  { from: "pancetta", to: [same("smoked tofu")], note: "Dice small and fry until crisp in a little olive oil." },
  { from: "guanciale", to: [same("smoked tofu")], note: "Dice small and fry until crisp in a little olive oil." },
  { from: "ham", to: [same("smoked tofu")] },
  { from: "spam", to: [same("smoked tofu")] },
  { from: "sausage", to: [same("vegan sausage")] },
  { from: "lard", to: [same("neutral oil")], note: "For pastry, use block vegan butter instead." },
  { from: "duck fat", to: [same("olive oil")] },
  { from: "sea bass", to: [same("tofu")], note: "Firm tofu wrapped in a strip of nori gives a hint of the sea." },
  { from: "dried anchovies", to: [same("shiitake mushrooms")], note: "Use dried shiitake: they give a similar savoury depth to stocks." },
  { from: "anchovy stock", to: [same("kombu dashi")] },
  { from: "dashi", to: [same("kombu dashi")], note: "Soak kombu and dried shiitake in cold water for a few hours, or simmer 10 minutes." },
  { from: "bonito flakes", to: [same("shiitake mushrooms")], note: "Use dried shiitake, soaked; keep the soaking water." },
  { from: "fish cakes", to: [same("tofu")], note: "Fried tofu puffs soak up broth the way fish cakes do." },
  { from: "fish sauce", to: [same("vegan fish sauce")], note: "Or soy sauce with a pinch of seaweed flakes." },
  { from: "mixed seafood", to: [same("king oyster mushrooms")], note: "Slice the stems into coins; they sear like scallops." },
  { from: "shrimp", to: [same("king oyster mushrooms")] },
  { from: "chicken stock", to: [same("vegetable stock")] },
  { from: "beef stock", to: [same("mushroom stock")], note: "Add a teaspoon of soy sauce or miso for depth." },
  { from: "worcestershire sauce", to: [same("vegan worcestershire sauce")] },
  { from: "kimchi", to: [same("vegan kimchi")] },
  { from: "honey", to: [same("maple syrup")] },

  // ── gluten ─────────────────────────────────────────────────────────────
  { from: "all-purpose flour", to: [same("gluten-free flour")], note: "Use a 1:1 blend that has xanthan gum.", safety: "Use flour labelled gluten-free and clean boards and bowls first." },
  { from: "bread flour", to: [same("gluten-free flour")], note: "Bread will be denser. A recipe written for gluten-free bread works better." },
  { from: "digestive biscuits", to: [same("gluten-free biscuits")] },
  { from: "soy sauce", to: [same("tamari")], safety: "Check the label says gluten-free: not all tamari is." },
  { from: "sweet bean sauce", to: [same("miso")], note: "Add a little sugar. Check the miso has no barley." },
  { from: "gochujang", to: [same("gluten-free gochujang")] },
  { from: "chinkiang vinegar", to: [same("rice vinegar")], note: "Less malty. A drop of molasses or dark sugar brings it closer." },
  { from: "wheat noodles", to: [same("rice noodles")], note: "Soak or boil briefly: rice noodles go soft fast." },
  { from: "dried pasta", to: [same("gluten-free pasta")], note: "Cook a minute less than the packet says and rinse off excess starch." },
  { from: "gyoza wrappers", to: [same("rice paper")], note: "A different dumpling: softer, best steamed or pan-fried briefly." },
  { from: "bread", to: [same("gluten-free bread")] },
  { from: "burger buns", to: [same("gluten-free bread")] },
  { from: "breadcrumbs", to: [same("gluten-free breadcrumbs")] },

  // ── nuts and peanuts ───────────────────────────────────────────────────
  { from: "almond flour", to: [same("sunflower seeds")], note: "Grind the seeds fine. With baking soda they can turn green; a little lemon juice stops it." },
  { from: "walnuts", to: [same("pumpkin seeds")] },
  { from: "pecans", to: [same("pumpkin seeds")] },
  { from: "hazelnuts", to: [same("sunflower seeds")] },
  { from: "pine nuts", to: [same("sunflower seeds")], note: "Toast them first." },
  { from: "peanut butter", to: [same("sunflower seed butter")] },
  { from: "peanut oil", to: [same("neutral oil")] },
  { from: "peanuts", to: [same("pumpkin seeds")], note: "Toast them for crunch." },
];

/** Goals a draft can be made for. `flags` and `names` say what has to go. */
export const SWAP_GOALS = [
  { id: "alcohol-free", label: "alcohol-free", flags: ["alcohol"], names: [], warning: "Some flavourings and extracts still contain alcohol. Check labels." },
  { id: "vegetarian", label: "vegetarian", flags: ["meat", "fish", "shellfish"], names: [], warning: "Cheeses like parmesan are often made with animal rennet. Check labels." },
  { id: "vegan", label: "vegan", flags: ["meat", "fish", "shellfish", "dairy", "egg"], names: ["honey"], warning: "Check packaged ingredients for milk, egg and honey." },
  { id: "dairy-free", label: "dairy-free", flags: ["dairy"], names: [], warning: "Check labels on chocolate, pastry and bread for milk." },
  { id: "egg-free", label: "egg-free", flags: ["egg"], names: [], warning: "Egg swaps work for binding, not for dishes built on eggs." },
  { id: "gluten-free", label: "gluten-free", flags: ["gluten"], names: [], warning: "For coeliac guests, every packaged ingredient must be labelled gluten-free." },
  { id: "nut-free", label: "nut-free", flags: ["nut", "peanut"], names: [], warning: "For allergies, check every label for \"may contain nuts\"." },
  { id: "no-raw-egg", label: "safe without raw egg", flags: [], names: [], warning: "Pasteurized eggs are sold in cartons or in the shell; look for the word on the box." },
] as const;

export type SwapGoalId = (typeof SWAP_GOALS)[number]["id"];
