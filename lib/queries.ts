/** Read queries for pages. */
import "server-only";
import { swapsFor } from "./substitutions";
import { getDb } from "./db";
import { differencesLine, type IngredientMeta, type RecipeDiff, computeDiff } from "./diff";
import { globalMeanOf, rankDish, sortRanked, type LogForRanking, type SortMode } from "./ranking";
import { matchIngredient } from "./ingredient-parser";
import { expandHave, missingFor, scoreText, tokens, type PantryLine } from "./search";
import { diffLinesFor, loadAliasIndex } from "./write";

export type Dish = {
  id: string;
  slug: string;
  name: string;
  description: string;
  local_name: string | null;
  country: string | null;
  hero_photo_path: string | null;
  hero_photo_credit: string | null;
  category: string;
  status: string;
  created_by: string | null;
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
  photo_path: string | null;
  licence: string;
  status: string;
  revision: number;
  published_at: string;
  updated_at: string;
};

const RECIPE_COLS = `r.id, r.dish_id, r.parent_id, r.author_id, p.username as author_username,
  p.display_name as author_name, r.title, r.summary, r.servings, r.total_minutes, r.difficulty,
  r.steps, r.tags, r.source_note, r.photo_path, r.licence, r.status, r.revision, r.published_at, r.updated_at`;

export async function listDishes() {
  const db = await getDb();
  return db.query<Dish & { variants: number; cooks: number }>(
    `select d.id, d.slug, d.name, d.description, d.local_name, d.country, d.hero_photo_path, d.hero_photo_credit,
            d.category, d.status, d.created_by,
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
  const [d] = await db.query<Dish>(
    "select id, slug, name, description, local_name, country, hero_photo_path, hero_photo_credit, category, status, created_by from dishes where slug = $1",
    [slug],
  );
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
    recipe_revision: number; username: string; display_name: string; user_id: string; photo_path: string | null;
  }>(
    `select c.id, c.rating, c.tags, c.changes_text, c.cooked_on::text as cooked_on, c.recipe_revision, c.photo_path,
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
  const [p] = await db.query<{ id: string; username: string; display_name: string; bio: string | null; status: string; created_at: string }>(
    "select id, username, display_name, bio, status, created_at from profiles where username = $1",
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

/* ---------- search (roadmap items 7 and 8) ---------- */

export async function searchSite(q: string) {
  const query = tokens(q);
  if (!query.length) return { dishes: [], recipes: [] };
  const db = await getDb();
  const dishes = await listDishes();
  const recipes = await db.query<{
    id: string; title: string; summary: string; tags: string[]; dish_name: string; dish_slug: string;
    author_name: string; ingredients: string | null;
  }>(
    `select r.id, r.title, r.summary, r.tags, d.name as dish_name, d.slug as dish_slug, p.display_name as author_name,
            (select string_agg(coalesce(i.name, ri.original_text), ' ') from recipe_ingredients ri
               left join ingredients i on i.id = ri.ingredient_id where ri.recipe_id = r.id) as ingredients
       from recipes r join dishes d on d.id = r.dish_id join profiles p on p.id = r.author_id
      where r.status = 'published' and d.status = 'active'`,
  );
  const dishHits = dishes
    .map((d) => ({ d, s: scoreText(query, [
      { text: d.name, weight: 10 }, { text: d.local_name ?? "", weight: 10 }, { text: d.description, weight: 2 },
    ]) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.d.cooks - a.d.cooks)
    .map((x) => x.d);
  const recipeHits = recipes
    .map((r) => ({ r, s: scoreText(query, [
      { text: r.title, weight: 8 }, { text: r.dish_name, weight: 6 }, { text: r.tags.join(" "), weight: 3 },
      { text: r.ingredients ?? "", weight: 2 }, { text: r.summary, weight: 1 }, { text: r.author_name, weight: 1 },
    ]) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, 30)
    .map((x) => x.r);
  return { dishes: dishHits, recipes: recipeHits };
}

/** Ingredient names for the pantry picker. */
export async function listIngredientNames() {
  const db = await getDb();
  return db.query<{ id: string; name: string; category: string }>(
    "select id, name, category from ingredients where status = 'approved' order by name",
  );
}

/** Pantry items everyone is assumed to have when "basics" is on. */
export const PANTRY_BASICS = ["salt", "black pepper", "water", "ice", "neutral oil", "sugar"];

export async function pantrySearch(haveText: string[], opts: { basics: boolean; maxMissing: number }) {
  const db = await getDb();
  const aliases = await loadAliasIndex(db);
  const ingredients = await db.query<{ id: string; name: string; parent_id: string | null; is_staple: boolean }>(
    "select id, name, parent_id, is_staple from ingredients",
  );
  const nameOf = new Map(ingredients.map((i) => [i.id, i.name]));
  const recognised: { text: string; id: string; name: string }[] = [];
  const unknown: string[] = [];
  for (const text of haveText) {
    const id = matchIngredient(text, aliases);
    if (id) recognised.push({ text, id, name: nameOf.get(id)! });
    else unknown.push(text);
  }
  const parentOf = new Map(ingredients.map((i) => [i.id, i.parent_id]));
  const covered = expandHave(new Set(recognised.map((r) => r.id)), parentOf);
  const staples = new Set(ingredients.filter((i) => i.is_staple || (opts.basics && PANTRY_BASICS.includes(i.name))).map((i) => i.id));
  const swappable = pantrySwaps(ingredients, covered, staples);

  const rows = await db.query<{
    recipe_id: string; title: string; dish_name: string; dish_slug: string; hero_photo_path: string | null;
    ingredient_id: string | null; name: string | null; original_text: string; is_optional: boolean;
  }>(
    `select r.id as recipe_id, r.title, d.name as dish_name, d.slug as dish_slug, d.hero_photo_path,
            ri.ingredient_id, i.name, ri.original_text, ri.is_optional
       from recipes r join dishes d on d.id = r.dish_id
       join recipe_ingredients ri on ri.recipe_id = r.id
       left join ingredients i on i.id = ri.ingredient_id
      where r.status = 'published' and d.status = 'active'
      order by r.id, ri.position`,
  );
  const byRecipe = new Map<string, { title: string; dish_name: string; dish_slug: string; hero_photo_path: string | null; lines: PantryLine[] }>();
  for (const r of rows) {
    let e = byRecipe.get(r.recipe_id);
    if (!e) byRecipe.set(r.recipe_id, (e = { title: r.title, dish_name: r.dish_name, dish_slug: r.dish_slug, hero_photo_path: r.hero_photo_path, lines: [] }));
    e.lines.push({ ingredientId: r.ingredient_id, name: r.name ?? r.original_text, isOptional: r.is_optional });
  }
  if (!recognised.length) return { recognised, unknown, results: [] };

  const { logs, authorOf } = await allLogsForRanking();
  const counted = new Map<string, number>();
  for (const l of logs) if (l.status === "visible" && authorOf.get(l.recipeId) !== l.userId) counted.set(l.recipeId, (counted.get(l.recipeId) ?? 0) + 1);

  const results = [...byRecipe.entries()]
    .map(([id, e]) => ({ id, ...e, ...missingFor(e.lines, covered, staples, swappable), cooks: counted.get(id) ?? 0 }))
    .filter((r) => r.used > 0 && r.missing.length <= opts.maxMissing)
    .sort((a, b) => a.missing.length - b.missing.length || b.used - a.used || b.cooks - a.cooks)
    .slice(0, 60)
    .map((r) => ({ id: r.id, title: r.title, dish_name: r.dish_name, dish_slug: r.dish_slug, hero_photo_path: r.hero_photo_path, missing: r.missing, used: r.used, swaps: r.swaps, cooks: r.cooks }));
  return { recognised, unknown, results };
}

/** Ingredients you don't have but can swap for with what you do have (curated swaps only). */
function pantrySwaps(ingredients: { id: string; name: string; parent_id: string | null }[], covered: Set<string>, staples: Set<string>) {
  const nameOf = new Map(ingredients.map((i) => [i.id, i.name]));
  const idOf = new Map(ingredients.map((i) => [i.name, i.id]));
  const info = new Map(ingredients.map((i) => [i.name, { id: i.id, name: i.name, flags: [], category: "", parent: i.parent_id ? nameOf.get(i.parent_id) ?? null : null }]));
  const out = new Map<string, string>();
  for (const i of ingredients) {
    if (covered.has(i.id) || staples.has(i.id)) continue;
    const ok = swapsFor(i.name, info).find((s) =>
      s.to.every((t) => { const id = idOf.get(t.name); return !!id && (covered.has(id) || staples.has(id)); }) &&
      s.to.some((t) => covered.has(idOf.get(t.name)!)),
    );
    if (ok) out.set(i.id, ok.to.map((t) => t.name).join(" + "));
  }
  return out;
}

/* ---------- comments, reports, moderation ---------- */

export type CommentRow = {
  id: string; parent_id: string | null; kind: "comment" | "question"; body: string; status: string; created_at: string;
  user_id: string; username: string; display_name: string; cooked: boolean; recipe_id: string | null; recipe_title: string | null;
};

export type CommentThread = CommentRow & { replies: CommentRow[] };

/** Comments on a version, or on a dish (dish-level plus, read-only, the newest on its versions). "cooked" = the writer logged a cook of that version (or any version of the dish). */
export async function getComments(target: { recipeId: string } | { dishId: string }): Promise<CommentThread[]> {
  const db = await getDb();
  const isRecipe = "recipeId" in target;
  const rows = await db.query<CommentRow>(
    `select c.id, c.parent_id, c.kind, c.body, c.status, c.created_at, c.user_id, p.username, p.display_name,
            c.recipe_id, null::text as recipe_title,
            exists (select 1 from cook_logs l join recipes r2 on r2.id = l.recipe_id
                     where l.user_id = c.user_id and l.status = 'visible'
                       and ${isRecipe ? "l.recipe_id = c.recipe_id" : "r2.dish_id = c.dish_id"}) as cooked
       from comments c join profiles p on p.id = c.user_id
      where ${isRecipe ? "c.recipe_id" : "c.dish_id"} = $1 and c.status <> 'hidden'
      order by c.created_at`,
    [isRecipe ? target.recipeId : target.dishId],
  );
  const top = rows.filter((r) => !r.parent_id).map((r) => ({ ...r, replies: [] as CommentRow[] }));
  const byId = new Map(top.map((t) => [t.id, t]));
  for (const r of rows) if (r.parent_id) byId.get(r.parent_id)?.replies.push(r);
  // Deleted comments only stay as a placeholder when they have replies.
  return top.filter((t) => t.status !== "deleted" || t.replies.some((r) => r.status !== "deleted")).reverse();
}

/** Questions on any version of a dish, newest first (for the dish page). */
export async function getDishQuestions(dishId: string) {
  const db = await getDb();
  return db.query<{ id: string; body: string; recipe_id: string; recipe_title: string; replies: number; display_name: string; created_at: string }>(
    `select c.id, c.body, c.recipe_id, r.title as recipe_title, p.display_name, c.created_at,
            (select count(*)::int from comments x where x.parent_id = c.id and x.status = 'visible') as replies
       from comments c join recipes r on r.id = c.recipe_id join profiles p on p.id = c.user_id
      where r.dish_id = $1 and r.status = 'published' and c.kind = 'question' and c.status = 'visible' and c.parent_id is null
      order by c.created_at desc limit 10`,
    [dishId],
  );
}

export type ReportRow = {
  id: string; target_type: string; target_id: string; reason: string; details: string | null; created_at: string;
  reporter: string; reports_on_target: number; preview: string | null; author_id: string | null; author_username: string | null;
  target_status: string | null; link: string | null;
};

export async function getOpenReports(): Promise<ReportRow[]> {
  const db = await getDb();
  return db.query<ReportRow>(
    `select rp.id, rp.target_type, rp.target_id, rp.reason, rp.details, rp.created_at, p.username as reporter,
            (select count(*)::int from reports x where x.target_type = rp.target_type and x.target_id = rp.target_id and x.status = 'open') as reports_on_target,
            case rp.target_type
              when 'recipe' then (select r.title || ' — ' || r.summary from recipes r where r.id = rp.target_id)
              when 'cook_log' then (select coalesce(l.changes_text, '(no text)') || ' · ' || l.rating || '★' from cook_logs l where l.id = rp.target_id)
              when 'comment' then (select c.body from comments c where c.id = rp.target_id)
              when 'profile' then (select pr.display_name || ' (@' || pr.username || ') ' || coalesce(pr.bio, '') from profiles pr where pr.id = rp.target_id)
            end as preview,
            case rp.target_type
              when 'recipe' then (select r.author_id from recipes r where r.id = rp.target_id)
              when 'cook_log' then (select l.user_id from cook_logs l where l.id = rp.target_id)
              when 'comment' then (select c.user_id from comments c where c.id = rp.target_id)
              when 'profile' then rp.target_id
            end as author_id,
            null::text as author_username,
            case rp.target_type
              when 'recipe' then (select r.status from recipes r where r.id = rp.target_id)
              when 'cook_log' then (select l.status from cook_logs l where l.id = rp.target_id)
              when 'comment' then (select c.status from comments c where c.id = rp.target_id)
              when 'profile' then (select pr.status from profiles pr where pr.id = rp.target_id)
            end as target_status,
            case rp.target_type
              when 'recipe' then '/r/' || rp.target_id
              when 'cook_log' then (select '/r/' || l.recipe_id from cook_logs l where l.id = rp.target_id)
              when 'comment' then (select coalesce('/r/' || c.recipe_id, '/d/' || d.slug) || '#c-' || c.id from comments c left join dishes d on d.id = c.dish_id where c.id = rp.target_id)
              when 'profile' then (select '/u/' || pr.username from profiles pr where pr.id = rp.target_id)
            end as link
       from reports rp join profiles p on p.id = rp.reporter_id
      where rp.status = 'open' order by rp.created_at`,
  ).then(async (rows) => {
    const ids = [...new Set(rows.map((r) => r.author_id).filter(Boolean))] as string[];
    if (!ids.length) return rows;
    const names = await db.query<{ id: string; username: string }>("select id, username from profiles where id = any($1::uuid[])", [ids]);
    const nameOf = new Map(names.map((n) => [n.id, n.username]));
    return rows.map((r) => ({ ...r, author_username: r.author_id ? nameOf.get(r.author_id) ?? null : null }));
  });
}

/** Latest posts of every kind, for the admin page. */
export async function getRecentActivity(limit = 40) {
  const db = await getDb();
  return db.query<{ kind: string; id: string; text: string; status: string; created_at: string; username: string; link: string }>(
    `select * from (
       select 'recipe' as kind, r.id, r.title as text, r.status, r.created_at, p.username, '/r/' || r.id as link
         from recipes r join profiles p on p.id = r.author_id
       union all
       select 'cook_log', l.id, l.rating || '★ ' || coalesce(l.changes_text, ''), l.status, l.created_at, p.username, '/r/' || l.recipe_id
         from cook_logs l join profiles p on p.id = l.user_id
       union all
       select 'comment', c.id, c.body, c.status, c.created_at, p.username,
              coalesce('/r/' || c.recipe_id, '/d/' || d.slug) || '#c-' || c.id
         from comments c join profiles p on p.id = c.user_id left join dishes d on d.id = c.dish_id
     ) a order by created_at desc limit $1`,
    [limit],
  );
}

export async function getBlockedProfiles() {
  const db = await getDb();
  return db.query<{ id: string; username: string; display_name: string; blocked_at: string }>(
    "select id, username, display_name, blocked_at from profiles where status = 'blocked' order by blocked_at desc",
  );
}

/** A dish page is public once active; a suggested dish only to its suggester and the admin. */
export function canSeeDish(d: Dish, user: { id: string; role: string } | null) {
  return d.status === "active" || (!!user && (user.role === "admin" || (d.status === "requested" && d.created_by === user.id)));
}

export async function getDishSuggestions() {
  const db = await getDb();
  return db.query<{ id: string; slug: string; name: string; local_name: string | null; country: string | null; category: string; description: string; username: string; created_at: string; versions: number }>(
    `select d.id, d.slug, d.name, d.local_name, d.country, d.category, d.description, p.username, d.created_at,
            (select count(*)::int from recipes r where r.dish_id = d.id and r.status = 'published') as versions
       from dishes d left join profiles p on p.id = d.created_by
      where d.status = 'requested' order by d.created_at`,
  );
}

/** The signed-in cook's own suggested dishes still waiting (for their profile). */
export async function getMyPendingDishes(userId: string) {
  const db = await getDb();
  return db.query<{ slug: string; name: string; status: string }>(
    "select slug, name, status from dishes where created_by = $1 and status <> 'active' order by created_at desc",
    [userId],
  );
}

/** Home page activity (roadmap item 15): latest cooks and newest versions. */
export async function getHomeActivity() {
  const db = await getDb();
  const [cooks, versions] = await Promise.all([
    db.query<{ id: string; rating: number; changes_text: string | null; cooked_on: string; recipe_id: string; title: string; dish_name: string; display_name: string; username: string; photo_path: string | null }>(
      `select l.id, l.rating, l.changes_text, l.cooked_on::text as cooked_on, l.photo_path, r.id as recipe_id, r.title, d.name as dish_name, p.display_name, p.username
         from cook_logs l join recipes r on r.id = l.recipe_id join dishes d on d.id = r.dish_id join profiles p on p.id = l.user_id
        where l.status = 'visible' and r.status = 'published' and d.status = 'active'
        order by l.created_at desc limit 6`,
    ),
    db.query<{ id: string; title: string; dish_name: string; display_name: string; username: string; parent_title: string | null; published_at: string }>(
      `select r.id, r.title, d.name as dish_name, p.display_name, p.username, pr.title as parent_title, r.published_at
         from recipes r join dishes d on d.id = r.dish_id join profiles p on p.id = r.author_id
         left join recipes pr on pr.id = r.parent_id
        where r.status = 'published' and d.status = 'active'
          and coalesce(r.source_note, '') not ilike '%starter recipe%'
        order by r.published_at desc limit 6`,
    ),
  ]);
  return { cooks, versions };
}

export async function getFeedback(limit = 30) {
  const db = await getDb();
  return db.query<{ id: string; body: string; page: string | null; contact: string | null; status: string; created_at: string; username: string | null }>(
    `select f.id, f.body, f.page, f.contact, f.status, f.created_at, p.username
       from feedback f left join profiles p on p.id = f.user_id
      order by (f.status = 'new') desc, f.created_at desc limit $1`,
    [limit],
  );
}

/** Name, flags, category and parent of every ingredient, for swaps (lib/substitutions.ts). */
export async function getIngredientInfo() {
  const db = await getDb();
  const rows = await db.query<{ id: string; name: string; flags: string[] | null; category: string; parent: string | null; is_staple: boolean }>(
    `select i.id, i.name, i.flags, i.category, p.name as parent, i.is_staple
       from ingredients i left join ingredients p on p.id = i.parent_id`,
  );
  const list = rows.map((r) => ({ ...r, flags: r.flags ?? [] }));
  return { byId: new Map(list.map((i) => [i.id, i])), byName: new Map(list.map((i) => [i.name, i])) };
}

/* ---------- follows, feed, challenges ---------- */

export async function getFollowInfo(profileId: string, viewerId: string | null) {
  const db = await getDb();
  const [r] = await db.query<{ followers: number; following: number; i_follow: boolean }>(
    `select (select count(*)::int from follows where followee_id = $1) as followers,
            (select count(*)::int from follows where follower_id = $1) as following,
            exists (select 1 from follows where follower_id = $2 and followee_id = $1) as i_follow`,
    [profileId, viewerId],
  );
  return r;
}

export type FeedItem =
  | { kind: "cook"; id: string; at: string; username: string; display_name: string; recipe_id: string; title: string; dish_name: string; rating: number; changes_text: string | null; photo_path: string | null }
  | { kind: "version"; id: string; at: string; username: string; display_name: string; recipe_id: string; title: string; dish_name: string; parent_title: string | null; photo_path: string | null };

/** What the people you follow cooked and published lately (visible posts only). */
export async function getFeed(userId: string, limit = 40): Promise<FeedItem[]> {
  const db = await getDb();
  const rows = await db.query<FeedItem>(
    `select * from (
       select 'cook' as kind, l.id, l.created_at as at, p.username, p.display_name, r.id as recipe_id, r.title, d.name as dish_name,
              l.rating, l.changes_text, l.photo_path, null as parent_title
         from cook_logs l join recipes r on r.id = l.recipe_id join dishes d on d.id = r.dish_id join profiles p on p.id = l.user_id
        where l.user_id in (select followee_id from follows where follower_id = $1)
          and l.status = 'visible' and r.status = 'published' and d.status = 'active' and p.status = 'active'
       union all
       select 'version', r.id, r.published_at, p.username, p.display_name, r.id, r.title, d.name,
              null, null, r.photo_path, pr.title
         from recipes r join dishes d on d.id = r.dish_id join profiles p on p.id = r.author_id
         left join recipes pr on pr.id = r.parent_id
        where r.author_id in (select followee_id from follows where follower_id = $1)
          and r.status = 'published' and d.status = 'active' and p.status = 'active'
     ) x order by at desc limit $2`,
    [userId, limit],
  );
  return rows;
}

/** Cooks worth following: most counted cook logs and versions lately, not already followed. */
export async function getSuggestedCooks(userId: string | null, limit = 6) {
  const db = await getDb();
  return db.query<{ id: string; username: string; display_name: string; cooks: number; versions: number }>(
    `select * from (
       select p.id, p.username, p.display_name, p.created_at,
              (select count(*)::int from cook_logs l where l.user_id = p.id and l.status = 'visible') as cooks,
              (select count(*)::int from recipes r where r.author_id = p.id and r.status = 'published'
                 and coalesce(r.source_note, '') not ilike '%starter recipe%') as versions
         from profiles p
        where p.status = 'active' and p.id is distinct from $1::uuid
          and not exists (select 1 from follows f where f.follower_id = $1::uuid and f.followee_id = p.id)
     ) x
     where cooks + versions > 0
     order by cooks + versions * 2 desc, created_at
     limit $2`,
    [userId, limit],
  );
}

export type Challenge = {
  id: string; slug: string; title: string; description: string; starts_on: string; ends_on: string;
  dish_id: string; dish_slug: string; dish_name: string; hero_photo_path: string | null; entries: number;
};

const CHALLENGE_COLS = `c.id, c.slug, c.title, c.description, c.starts_on::text as starts_on, c.ends_on::text as ends_on,
  c.dish_id, d.slug as dish_slug, d.name as dish_name, d.hero_photo_path,
  (select count(*)::int from cook_logs l join recipes r on r.id = l.recipe_id
    where r.dish_id = c.dish_id and l.status = 'visible' and l.cooked_on between c.starts_on and c.ends_on) as entries`;

export async function listChallenges() {
  const db = await getDb();
  const rows = await db.query<Challenge>(
    `select ${CHALLENGE_COLS} from challenges c join dishes d on d.id = c.dish_id order by c.starts_on desc limit 60`,
  );
  const today = new Date().toISOString().slice(0, 10);
  return {
    current: rows.filter((c) => c.starts_on <= today && c.ends_on >= today),
    upcoming: rows.filter((c) => c.starts_on > today).reverse(),
    past: rows.filter((c) => c.ends_on < today),
  };
}

export async function getChallenge(slug: string) {
  const db = await getDb();
  const [c] = await db.query<Challenge>(`select ${CHALLENGE_COLS} from challenges c join dishes d on d.id = c.dish_id where c.slug = $1`, [slug]);
  if (!c) return null;
  const entries = await db.query<{
    id: string; rating: number; changes_text: string | null; cooked_on: string; photo_path: string | null;
    recipe_id: string; title: string; username: string; display_name: string;
  }>(
    `select l.id, l.rating, l.changes_text, l.cooked_on::text as cooked_on, l.photo_path, r.id as recipe_id, r.title, p.username, p.display_name
       from cook_logs l join recipes r on r.id = l.recipe_id join profiles p on p.id = l.user_id
      where r.dish_id = $1 and l.status = 'visible' and r.status = 'published'
        and l.cooked_on between $2::date and $3::date
      order by l.created_at desc`,
    [c.dish_id, c.starts_on, c.ends_on],
  );
  // Which version got cooked most during the challenge.
  const tally = new Map<string, { recipe_id: string; title: string; n: number; sum: number }>();
  for (const e of entries) {
    const t = tally.get(e.recipe_id) ?? { recipe_id: e.recipe_id, title: e.title, n: 0, sum: 0 };
    t.n++;
    t.sum += e.rating;
    tally.set(e.recipe_id, t);
  }
  const versions = [...tally.values()].sort((a, b) => b.n - a.n || b.sum / b.n - a.sum / a.n);
  return { challenge: c, entries, versions };
}

/** Active challenges for a dish (shown on the cook-log form). */
export async function getActiveChallengesForDish(dishId: string) {
  const db = await getDb();
  return db.query<{ slug: string; title: string; ends_on: string }>(
    `select slug, title, ends_on::text as ends_on from challenges
      where dish_id = $1 and current_date between starts_on and ends_on`,
    [dishId],
  );
}

/** Every published version with its parent and cook count, grouped by dish (for the home page sprigs). */
export async function listVersionShapes() {
  const db = await getDb();
  const rows = await db.query<{ id: string; dish_id: string; parent_id: string | null; title: string; cooks: number }>(
    `select r.id, r.dish_id, r.parent_id, r.title, count(c.id)::int as cooks
       from recipes r left join cook_logs c on c.recipe_id = r.id and c.status = 'visible'
      where r.status = 'published' group by r.id order by r.published_at`,
  );
  const out = new Map<string, { id: string; parentId: string | null; title: string; cooks: number }[]>();
  for (const r of rows) {
    const list = out.get(r.dish_id) ?? [];
    list.push({ id: r.id, parentId: r.parent_id, title: r.title, cooks: r.cooks });
    out.set(r.dish_id, list);
  }
  return out;
}
