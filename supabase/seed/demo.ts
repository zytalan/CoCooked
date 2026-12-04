/**
 * Demo seed for local development: a few dishes, a handful of placeholder
 * users and cook logs so the dish page has something to rank.
 * Recipes and logs here are UNTESTED PLACEHOLDERS, not real cooks — replace
 * them with the founding group's tested versions before anyone sees the site.
 */
import crypto from "node:crypto";
import type { Db, SeedMode } from "@/lib/db-core";
import { addCookLog, loadAliasIndex, publishRecipe, resolveLines } from "@/lib/write";
import { seedIngredients } from "./ingredients";
import { photoCredit, worldDishes, worldPhotos } from "./world";

const users = [
  { username: "alan", display: "Alan", role: "admin" },
  { username: "mei", display: "Mei" },
  { username: "sam", display: "Sam" },
  { username: "priya", display: "Priya" },
  { username: "jordan", display: "Jordan" },
  { username: "lee", display: "Lee" },
];

const dishes = [
  { slug: "tiramisu", name: "Tiramisu", description: "Coffee-soaked ladyfingers layered with mascarpone cream. The first CoCooked dish." },
  { slug: "panna-cotta", name: "Panna cotta", description: "Set sweet cream, wobbly and simple." },
  { slug: "brownies", name: "Brownies", description: "Dense chocolate squares. Fudgy, cakey, and everything between." },
];

type SeedRecipe = {
  key: string;
  dish: string;
  parent?: string;
  author: string;
  title: string;
  summary: string;
  servings: number;
  minutes: number;
  difficulty: number;
  tags: string[];
  ingredients: string;
  steps: string[];
  daysAgo: number;
};

const recipes: SeedRecipe[] = [
  {
    key: "tir-classic", dish: "tiramisu", author: "alan", daysAgo: 40,
    title: "Classic tiramisu with Marsala",
    summary: "The baseline: raw-egg zabaglione-style cream, Marsala in the coffee.",
    servings: 8, minutes: 30, difficulty: 2, tags: ["no-bake", "make-ahead"],
    ingredients: `4 eggs, separated
100 g sugar
500 g mascarpone
300 ml espresso, cooled
60 ml marsala
300 g ladyfingers
2 tbsp cocoa powder, for dusting`,
    steps: [
      "Whisk yolks with sugar until pale and thick.",
      "Beat in mascarpone until smooth.",
      "Whip whites to soft peaks and fold into the mascarpone mixture.",
      "Mix espresso and Marsala. Dip each ladyfinger for 1–2 seconds and lay in a single layer.",
      "Spread half the cream, repeat with a second layer of biscuits and the rest of the cream.",
      "Chill at least 6 hours. Dust with cocoa just before serving.",
    ],
  },
  {
    key: "tir-rum", dish: "tiramisu", parent: "tir-classic", author: "mei", daysAgo: 30,
    title: "Rum tiramisu, a bit less sweet",
    summary: "Swaps Marsala for dark rum and trims the sugar.",
    servings: 8, minutes: 30, difficulty: 2, tags: ["no-bake", "make-ahead"],
    ingredients: `4 eggs, separated
80 g sugar
500 g mascarpone
300 ml espresso, cooled
60 ml dark rum
300 g ladyfingers
2 tbsp cocoa powder`,
    steps: [
      "Whisk yolks with sugar until pale.",
      "Beat in mascarpone.",
      "Whip whites to soft peaks and fold in.",
      "Mix espresso with rum, dip ladyfingers quickly and layer.",
      "Layer cream and biscuits twice. Chill overnight. Dust with cocoa.",
    ],
  },
  {
    key: "tir-nobooze", dish: "tiramisu", parent: "tir-classic", author: "sam", daysAgo: 25,
    title: "Alcohol-free tiramisu",
    summary: "No Marsala; a vanilla bean in the cream keeps it from tasting flat.",
    servings: 8, minutes: 30, difficulty: 2, tags: ["no-bake", "alcohol-free"],
    ingredients: `4 eggs, separated
100 g sugar
500 g mascarpone
1 vanilla bean, seeds scraped
350 ml espresso, cooled
300 g ladyfingers
2 tbsp cocoa powder`,
    steps: [
      "Whisk yolks, sugar and vanilla seeds until pale.",
      "Beat in mascarpone, fold in whipped whites.",
      "Dip ladyfingers in espresso and layer with the cream twice.",
      "Chill 6 hours, dust with cocoa.",
    ],
  },
  {
    key: "tir-eggless", dish: "tiramisu", parent: "tir-nobooze", author: "priya", daysAgo: 12,
    title: "Eggless tiramisu with whipped cream",
    summary: "No raw eggs: whipped cream gives the lift instead. Safe for pregnancy.",
    servings: 8, minutes: 25, difficulty: 1, tags: ["no-bake", "alcohol-free", "egg-free"],
    ingredients: `300 ml heavy cream, cold
80 g powdered sugar
500 g mascarpone
1 vanilla bean
350 ml espresso, cooled
300 g ladyfingers
2 tbsp cocoa powder`,
    steps: [
      "Whip cream with powdered sugar and vanilla to medium peaks.",
      "Loosen mascarpone, then fold in the cream.",
      "Dip ladyfingers in espresso, layer with cream twice.",
      "Chill 6 hours, dust with cocoa.",
    ],
  },
  {
    key: "tir-matcha", dish: "tiramisu", parent: "tir-eggless", author: "lee", daysAgo: 3,
    title: "Matcha tiramisu",
    summary: "Green tea soak instead of coffee, white chocolate in the cream.",
    servings: 8, minutes: 30, difficulty: 2, tags: ["no-bake", "alcohol-free", "egg-free"],
    ingredients: `300 ml heavy cream, cold
60 g powdered sugar
500 g mascarpone
50 g white chocolate, melted
2 tbsp matcha
350 ml hot water
300 g ladyfingers
1 tbsp matcha, for dusting`,
    steps: [
      "Whisk 2 tbsp matcha into the hot water; cool.",
      "Whip cream with sugar; fold into mascarpone with the melted white chocolate.",
      "Dip ladyfingers in matcha, layer with cream twice.",
      "Chill 6 hours, dust with matcha.",
    ],
  },
  {
    key: "pc-classic", dish: "panna-cotta", author: "alan", daysAgo: 35,
    title: "Vanilla panna cotta",
    summary: "Gelatin-set cream with vanilla.",
    servings: 6, minutes: 20, difficulty: 1, tags: ["make-ahead"],
    ingredients: `500 ml heavy cream
250 ml whole milk
70 g sugar
1 vanilla bean
2 tsp gelatin`,
    steps: [
      "Bloom gelatin in 3 tbsp cold milk.",
      "Warm cream, remaining milk, sugar and vanilla until steaming.",
      "Stir in gelatin until dissolved, pour into glasses, chill 4 hours.",
    ],
  },
  {
    key: "pc-agar", dish: "panna-cotta", parent: "pc-classic", author: "priya", daysAgo: 8,
    title: "Vegetarian panna cotta with agar",
    summary: "Agar instead of gelatin; firmer set, no animal products in the setter.",
    servings: 6, minutes: 20, difficulty: 1, tags: ["make-ahead", "vegetarian"],
    ingredients: `500 ml heavy cream
250 ml whole milk
60 g sugar
1 vanilla bean
1 tsp agar`,
    steps: [
      "Whisk agar into the cold milk, bring to a boil and simmer 2 minutes.",
      "Add cream, sugar and vanilla; heat through.",
      "Pour into glasses, chill 2 hours.",
    ],
  },
  {
    key: "br-fudgy", dish: "brownies", author: "jordan", daysAgo: 28,
    title: "Fudgy brownies",
    summary: "Melted chocolate and butter, minimal flour.",
    servings: 16, minutes: 45, difficulty: 1, tags: ["baked"],
    ingredients: `200 g dark chocolate
170 g butter
250 g sugar
3 eggs
90 g all-purpose flour
30 g cocoa powder
1/2 tsp salt`,
    steps: [
      "Heat oven to 180 °C and line a 20 cm square tin.",
      "Melt chocolate with butter; whisk in sugar, then eggs one at a time.",
      "Fold in flour, cocoa and salt.",
      "Bake 25 minutes until just set in the middle. Cool before cutting.",
    ],
  },
  {
    key: "br-brownbutter", dish: "brownies", parent: "br-fudgy", author: "sam", daysAgo: 5,
    title: "Brown butter brownies with walnuts",
    summary: "Browned butter for a toffee note, toasted walnuts on top.",
    servings: 16, minutes: 50, difficulty: 2, tags: ["baked"],
    ingredients: `200 g dark chocolate
170 g brown butter
220 g brown sugar
3 eggs
90 g all-purpose flour
30 g cocoa powder
1/2 tsp salt
80 g walnuts, toasted`,
    steps: [
      "Brown the butter and cool slightly.",
      "Melt chocolate into the butter; whisk in sugar and eggs.",
      "Fold in flour, cocoa, salt and half the walnuts. Scatter the rest on top.",
      "Bake at 180 °C for 25–28 minutes.",
    ],
  },
];

// [recipe key, username, rating, tags, daysAgo]
const logs: [string, string, number, string[], number][] = [
  ["tir-classic", "mei", 4, ["would_cook_again"], 35],
  ["tir-classic", "sam", 5, ["richer", "would_cook_again"], 33],
  ["tir-classic", "priya", 4, [], 31],
  ["tir-classic", "jordan", 3, ["boozier"], 20],
  ["tir-classic", "lee", 4, ["would_cook_again"], 15],
  ["tir-rum", "alan", 5, ["less_sweet", "would_cook_again"], 27],
  ["tir-rum", "sam", 4, ["boozier"], 22],
  ["tir-rum", "jordan", 5, ["would_cook_again"], 18],
  ["tir-nobooze", "priya", 4, ["would_cook_again"], 20],
  ["tir-nobooze", "lee", 4, [], 16],
  ["tir-nobooze", "alan", 3, ["less_boozy"], 10],
  ["tir-eggless", "mei", 4, ["lighter", "easier"], 9],
  ["tir-eggless", "lee", 5, ["easier", "would_cook_again"], 6],
  ["pc-classic", "mei", 4, [], 30],
  ["pc-classic", "sam", 5, ["would_cook_again"], 25],
  ["pc-classic", "jordan", 4, [], 21],
  ["pc-agar", "lee", 3, ["harder"], 4],
  ["br-fudgy", "alan", 5, ["richer"], 26],
  ["br-fudgy", "mei", 4, [], 24],
  ["br-fudgy", "priya", 4, ["would_cook_again"], 19],
  ["br-fudgy", "lee", 5, ["richer", "would_cook_again"], 11],
];

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000);

/**
 * full: everything below, including the placeholder cooks and their logs.
 * starter: ingredients, one invite, the site owner's profile, all dishes and
 *   recipes authored by the owner, no fake people and no cook logs.
 */
export async function seedDemo(db: Db, mode: Exclude<SeedMode, "none"> = "full") {
  const full = mode === "full";
  // Ingredients and aliases.
  const ingId = new Map<string, string>();
  for (const ing of seedIngredients) {
    const [{ id }] = await db.query<{ id: string }>(
      "insert into ingredients (name, category, flags, is_staple) values ($1,$2,$3,$4) returning id",
      [ing.name, ing.category, ing.flags ?? [], ing.staple ?? false],
    );
    ingId.set(ing.name, id);
  }
  for (const ing of seedIngredients) {
    if (ing.parent)
      await db.query("update ingredients set parent_id = $2 where id = $1", [ingId.get(ing.name), ingId.get(ing.parent)]);
    for (const a of new Set([ing.name, ...(ing.aliases ?? [])].map((s) => s.toLowerCase())))
      await db.query("insert into ingredient_aliases (ingredient_id, alias) values ($1,$2)", [ingId.get(ing.name), a]);
  }

  // Production invite codes must not be guessable: INVITE_CODE, or a random one.
  const inviteCode = full ? "founding-cooks" : (process.env.INVITE_CODE ?? crypto.randomBytes(6).toString("base64url"));
  const [{ id: inviteId }] = await db.query<{ id: string }>(
    "insert into invites (code, label, max_uses) values ($1, $2, 50) returning id",
    [inviteCode, full ? "Founding cooks (demo)" : "Founding cooks"],
  );
  if (!full) console.log(`Invite link path: /join/${inviteCode}`);

  const userId = new Map<string, string>();
  const people = full ? users : users.filter((u) => u.username === "alan");
  for (const u of people) {
    const [{ id }] = await db.query<{ id: string }>(
      "insert into profiles (username, display_name, role, invited_via, created_at) values ($1,$2,$3,$4,$5) returning id",
      [u.username, u.display, u.role ?? "user", inviteId, daysAgo(45)],
    );
    userId.set(u.username, id);
  }
  await db.query("update invites set uses = $2, created_by = $3 where id = $1", [inviteId, people.length, userId.get("alan")]);

  const dishId = new Map<string, string>();
  for (const d of dishes) {
    const [{ id }] = await db.query<{ id: string }>(
      "insert into dishes (slug, name, description, category, created_by) values ($1,$2,$3,'dessert',$4) returning id",
      [d.slug, d.name, d.description, userId.get("alan")],
    );
    dishId.set(d.slug, id);
  }

  const aliases = await loadAliasIndex(db);
  const recipeId = new Map<string, string>();
  for (const r of recipes) {
    const id = await publishRecipe(db, {
      dishId: dishId.get(r.dish)!,
      parentId: r.parent ? recipeId.get(r.parent)! : null,
      authorId: userId.get(full ? r.author : "alan")!,
      title: r.title,
      summary: r.summary,
      servings: r.servings,
      totalMinutes: r.minutes,
      difficulty: r.difficulty,
      steps: r.steps,
      tags: r.tags,
      sourceNote: "Starter recipe: untested placeholder",
      lines: resolveLines(r.ingredients, aliases),
      publishedAt: daysAgo(r.daysAgo),
    });
    recipeId.set(r.key, id);
  }

  // World starter set: 60 dishes, one untested starter recipe each, no cook logs.
  for (const [i, w] of worldDishes.entries()) {
    const photo = worldPhotos[w.slug];
    const [{ id }] = await db.query<{ id: string }>(
      `insert into dishes (slug, name, local_name, country, description, category, hero_photo_path, hero_photo_credit, created_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
      [w.slug, w.name, w.local_name ?? null, w.country, w.description, w.category,
       photo ? `/dishes/${w.slug}.jpg` : null, photo ? photoCredit(photo) : null, userId.get("alan")],
    );
    await publishRecipe(db, {
      dishId: id,
      parentId: null,
      authorId: userId.get("alan")!,
      title: w.recipe.title,
      summary: w.recipe.summary,
      servings: w.recipe.servings,
      totalMinutes: w.recipe.minutes,
      difficulty: w.recipe.difficulty,
      steps: w.recipe.steps,
      tags: w.recipe.tags,
      sourceNote: "CoCooked starter recipe: written from common home practice, not yet cook-tested",
      lines: resolveLines(w.recipe.ingredients, aliases),
      publishedAt: daysAgo(2 + (i % 20)),
    });
  }

  for (const [key, user, rating, tags, d] of full ? logs : []) {
    await addCookLog(db, {
      recipeId: recipeId.get(key)!,
      userId: userId.get(user)!,
      rating,
      tags,
      changesText: null,
      cookedOn: daysAgo(d).toISOString().slice(0, 10),
      createdAt: daysAgo(d),
    });
  }
}
