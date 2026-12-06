/** Read queries for pages. */
import "server-only";
import { getDb } from "./db";
import { differencesLine, type IngredientMeta, type RecipeDiff, computeDiff } from "./diff";
import { globalMeanOf, rankDish, sortRanked, type LogForRanking, type SortMode } from "./ranking";
import { diffLinesFor } from "./write";

export type Dish = {
  id: string;
  slug: string;
  name: string;
  description: string;
  local_name: string | null;
  country: string | null;
  hero_photo_path: string | null;
  hero_photo_credit: string | null;
};

export type RecipeRow = {
  id: string;
  dish_id: string;
  parent_id: string | null;
  author_id: string;
  author_username: string;
  author_name: string;
  title: string;
  summary: string;
  servings: number | null;
  total_minutes: number | null;
  difficulty: number | null;
  steps: { n: number; text: string }[];
  tags: string[];
  source_note: string | null;
  licence: string;
  status: string;
  revision: number;
  published_at: string;
  updated_at: string;
};

const RECIPE_COLS = `r.id, r.dish_id, r.parent_id, r.author_id, p.username as author_username,
  p.display_name as author_name, r.title, r.summary, r.servings, r.total_minutes, r.difficulty,
  r.steps, r.tags, r.source_note, r.licence, r.status, r.revision, r.published_at, r.updated_at`;

export async function listDishes() {
  const db = await getDb();
  return db.query<Dish & { variants: number; cooks: number }>(
    `select d.id, d.slug, d.name, d.description, d.local_name, d.country, d.hero_photo_path, d.hero_photo_credit,
            count(distinct r.id)::int as variants, count(distinct c.id)::int as cooks
       from dishes d
       left join recipes r on r.dish_id = d.id and r.status = 'published'
       left join cook_logs c on c.recipe_id = r.id and c.status = 'visible'
      where d.status = 'active'
      group by d.id order by cooks desc, d.name`,
  );
}

export async function getDish(slug: string) {
  const db = await getDb();
  const [d] = await db.query<Dish>("select id, slug, name, description, local_name, country, hero_photo_path, hero_photo_credit from dishes where slug = $1", [slug]);
  return d ?? null;
}

async function allLogsForRanking(): Promise<{ logs: (LogForRanking & { dishId: string })[]; authorOf: Map<string, string> }> {
  const db = await getDb();
  const rows = await db.query<{ recipe_id: string; user_id: string; rating: number; created_at: string; status: string; dish_id: string; author_id: string }>(
    `select c.recipe_id, c.user_id, c.rating, c.created_at, c.status, r.dish_id, r.author_id
       from cook_logs c join recipes r on r.id = c.recipe_id where r.status = 'published'`,
  );
  return {
    logs: rows.map((r) => ({ recipeId: r.recipe_id, userId: r.user_id, rating: r.rating, createdAt: r.created_at, status: r.status, dishId: r.dish_id })),
    authorOf: new Map(rows.map((r) => [r.recipe_id, r.author_id])),
  };
}

async function ingredientMeta(): Promise<Map<string, IngredientMeta>> {
  const db = await getDb();
  const rows = await db.query<{ id: string; flags: string[]; category: string }>("select id, flags, category from ingredients");
  return new Map(rows.map((r) => [r.id, { flags: r.flags, category: r.category }]));
}

/** Everything the dish page needs: ranked list, needs-cooks list, differences vs top. */
export async function getDishBoard(dish: Dish, sort: SortMode = "top") {
  const db = await getDb();
  const recipes = await db.query<RecipeRow & { fork_count: number }>(
    `select ${RECIPE_COLS}, (select count(*)::int from recipes k where k.parent_id = r.id and k.status = 'published') as fork_count
       from recipes r join profiles p on p.id = r.author_id
      where r.dish_id = $1 and r.status = 'published' order by r.published_at`,
    [dish.id],
  );
  const { logs, authorOf } = await allLogsForRanking();
  const globalMean = globalMeanOf(logs, authorOf);
  const forRanking = recipes.map((r) => ({ ...r, authorId: r.author_id, publishedAt: r.published_at, forkCount: r.fork_count }));
  const { stats, ranked, needsCooks } = rankDish(forRanking, logs.filter((l) => l.dishId === dish.id), globalMean);
  const rankedSorted = sortRanked(ranked, stats, sort);
  const top = sortRanked(ranked, stats, "top")[0] ?? null;

  const differences = new Map<string, string[]>();
  if (top) {
    const meta = await ingredientMeta();
    const topLines = await diffLinesFor(db, top.id);
    for (const r of recipes) {
      if (r.id === top.id) continue;
      differences.set(r.id, differencesLine(computeDiff(topLines, await diffLinesFor(db, r.id)), meta));
    }
  }
  return { recipes: forRanking, ranked: rankedSorted, needsCooks, stats, topId: top?.id ?? null, differences };
}

/** Per recipe: every flag on its matched ingredients (plus egg_ingredient), and how many lines are unmatched. */
export async function getRecipeFlags(recipeIds: string[]) {
  if (!recipeIds.length) return new Map<string, { flags: string[]; unmatched: number }>();
  const db = await getDb();
  const rows = await db.query<{ recipe_id: string; flags: string[] | null; unmatched: number }>(
    `select ri.recipe_id,
            array_remove(array_agg(distinct f.flag), null) as flags,
            count(distinct ri.id) filter (where ri.ingredient_id is null)::int as unmatched
       from recipe_ingredients ri
       left join ingredients i on i.id = ri.ingredient_id
       left join lateral unnest(
         case when i.category = 'egg' then array_append(i.flags, 'egg_ingredient') else coalesce(i.flags, '{}') end
       ) as f(flag) on true
      where ri.recipe_id = any($1::uuid[])
      group by ri.recipe_id`,
    [recipeIds],
  );
  return new Map(rows.map((r) => [r.recipe_id, { flags: r.flags ?? [], unmatched: r.unmatched }]));
}

export type IngredientLine = {
  position: number;
  ingredient_id: string | null;
  name: string | null;
  original_text: string;
  quantity: number | null;
  unit: string | null;
  prep_note: string | null;
  is_optional: boolean;
  flags: string[] | null;
};

export async function getRecipe(id: string) {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const db = await getDb();
  const [r] = await db.query<RecipeRow>(
    `select ${RECIPE_COLS} from recipes r join profiles p on p.id = r.author_id where r.id = $1`,
    [id],
  );
  return r ?? null;
}

export async function getRecipeLines(id: string) {
  const db = await getDb();
  const rows = await db.query<IngredientLine>(
    `select ri.position, ri.ingredient_id, i.name, ri.original_text, ri.quantity, ri.unit, ri.prep_note,
            ri.is_optional,
            case when i.category = 'egg' then array_append(i.flags, 'egg_ingredient') else i.flags end as flags
       from recipe_ingredients ri left join ingredients i on i.id = ri.ingredient_id
      where ri.recipe_id = $1 order by ri.position`,
    [id],
  );
  return rows.map((r) => ({ ...r, quantity: r.quantity == null ? null : Number(r.quantity) }));
}

export async function getStoredDiff(id: string) {
  const db = await getDb();
  const [d] = await db.query<{ diff: RecipeDiff }>("select diff from recipe_diffs where recipe_id = $1", [id]);
  return d?.diff ?? null;
}

export async function getCookLogs(recipeId: string) {
  const db = await getDb();
  return db.query<{
    id: string; rating: number; tags: string[]; changes_text: string | null; cooked_on: string;
    recipe_revision: number; username: string; display_name: string; user_id: string;
  }>(
    `select c.id, c.rating, c.tags, c.changes_text, c.cooked_on::text as cooked_on, c.recipe_revision,
            p.username, p.display_name, c.user_id
       from cook_logs c join profiles p on p.id = c.user_id
      where c.recipe_id = $1 and c.status = 'visible' order by c.created_at desc`,
    [recipeId],
  );
}

/** Lightweight list of all recipes in a dish (for lineage and tree). */
export async function getDishRecipesBrief(dishId: string) {
  const db = await getDb();
  return db.query<{ id: string; parentId: string | null; title: string; author_name: string; author_username: string; status: string }>(
    `select r.id, r.parent_id as "parentId", r.title, p.display_name as author_name, p.username as author_username, r.status
       from recipes r join profiles p on p.id = r.author_id
      where r.dish_id = $1 and r.status in ('published', 'withdrawn') order by r.published_at`,
    [dishId],
  );
}

export async function getProfile(username: string) {
  const db = await getDb();
  const [p] = await db.query<{ id: string; username: string; display_name: string; bio: string | null; created_at: string }>(
    "select id, username, display_name, bio, created_at from profiles where username = $1",
    [username],
  );
  if (!p) return null;
  const recipes = await db.query<{ id: string; title: string; dish_name: string; dish_slug: string; parent_id: string | null; dish_id: string }>(
    `select r.id, r.title, d.name as dish_name, d.slug as dish_slug, r.parent_id, r.dish_id
       from recipes r join dishes d on d.id = r.dish_id
      where r.author_id = $1 and r.status = 'published' order by r.published_at desc`,
    [p.id],
  );
  const logs = await db.query<{ id: string; rating: number; recipe_id: string; title: string; cooked_on: string }>(
    `select c.id, c.rating, c.recipe_id, r.title, c.cooked_on::text as cooked_on
       from cook_logs c join recipes r on r.id = c.recipe_id
      where c.user_id = $1 and c.status = 'visible' order by c.created_at desc`,
    [p.id],
  );
  // F11 lineage credit: forks descending from this user's recipes (by others or not), and cooks on those forks.
  const [credit] = await db.query<{ forks_inspired: number; cooks_inspired: number }>(
    `with recursive tree as (
       select r.id, r.id as root from recipes r where r.author_id = $1 and r.status = 'published'
       union
       select k.id, t.root from recipes k join tree t on k.parent_id = t.id where k.status = 'published'
     ), desc_only as (select distinct id from tree where id not in (select root from tree))
     select (select count(*)::int from desc_only) as forks_inspired,
            (select count(*)::int from cook_logs c where c.recipe_id in (select id from desc_only) and c.status = 'visible') as cooks_inspired`,
    [p.id],
  );
  return { profile: p, recipes, logs, credit };
}
