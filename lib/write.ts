/** Writes shared by server actions and the demo seed. Takes a Db so it has no Next.js imports. */
import type { Db } from "./db-core";
import { config } from "./config";
import { computeDiff, type DiffLine } from "./diff";
import { matchIngredient, parseLine, type AliasIndex } from "./ingredient-parser";

export async function loadAliasIndex(db: Db): Promise<AliasIndex> {
  const rows = await db.query<{ alias: string; ingredient_id: string }>(
    `select a.alias, a.ingredient_id from ingredient_aliases a
       join ingredients i on i.id = a.ingredient_id where i.status = 'approved'`,
  );
  return new Map(rows.map((r) => [r.alias, r.ingredient_id]));
}

export type ResolvedLine = ReturnType<typeof parseLine> & { ingredientId: string | null };

export function resolveLines(text: string, aliases: AliasIndex): ResolvedLine[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const p = parseLine(l);
      return { ...p, ingredientId: matchIngredient(p.ingredientText, aliases) };
    });
}

export type RecipeInput = {
  dishId: string;
  parentId: string | null;
  authorId: string;
  title: string;
  summary: string;
  servings: number | null;
  totalMinutes: number | null;
  difficulty: number | null;
  steps: string[];
  tags: string[];
  sourceNote: string | null;
  lines: ResolvedLine[];
  /** Storage key (lib/storage.ts). On update, `undefined` keeps the current photo. */
  photoPath?: string | null;
  publishedAt?: Date;
};

async function writeLines(db: Db, recipeId: string, lines: ResolvedLine[]) {
  await db.query("delete from recipe_ingredients where recipe_id = $1", [recipeId]);
  for (const [i, l] of lines.entries()) {
    await db.query(
      `insert into recipe_ingredients
         (recipe_id, position, ingredient_id, original_text, quantity, unit, prep_note, is_optional)
       values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [recipeId, i + 1, l.ingredientId, l.originalText, l.quantity, l.unit, l.prepNote, l.isOptional],
    );
  }
}

export async function diffLinesFor(db: Db, recipeId: string): Promise<DiffLine[]> {
  const rows = await db.query<{
    ingredient_id: string | null; name: string | null; original_text: string;
    quantity: string | number | null; unit: string | null; is_optional: boolean;
  }>(
    `select ri.ingredient_id, i.name, ri.original_text, ri.quantity, ri.unit, ri.is_optional
       from recipe_ingredients ri left join ingredients i on i.id = ri.ingredient_id
      where ri.recipe_id = $1 order by ri.position`,
    [recipeId],
  );
  return rows.map((r) => ({
    ingredientId: r.ingredient_id,
    name: r.name ?? r.original_text,
    quantity: r.quantity == null ? null : Number(r.quantity),
    unit: r.unit,
    isOptional: r.is_optional,
  }));
}

/** Recompute the stored diff of a recipe against its parent. */
export async function recomputeDiff(db: Db, recipeId: string) {
  const [r] = await db.query<{ parent_id: string | null }>("select parent_id from recipes where id = $1", [recipeId]);
  if (!r?.parent_id) return;
  const diff = computeDiff(await diffLinesFor(db, r.parent_id), await diffLinesFor(db, recipeId));
  await db.query(
    `insert into recipe_diffs (recipe_id, parent_id, diff, computed_at) values ($1,$2,$3,now())
     on conflict (recipe_id) do update set parent_id = excluded.parent_id, diff = excluded.diff, computed_at = now()`,
    [recipeId, r.parent_id, JSON.stringify(diff)],
  );
}

export async function publishRecipe(db: Db, input: RecipeInput): Promise<string> {
  return db.transaction(async (tx) => {
    // ShareAlike: a fork carries its parent's licence; an original gets the site default.
    let licence: string = config.recipeLicence.id;
    if (input.parentId) {
      const [p] = await tx.query<{ dish_id: string; licence: string }>("select dish_id, licence from recipes where id = $1", [input.parentId]);
      if (!p || p.dish_id !== input.dishId) throw new Error("A twist must belong to the same dish as its original.");
      licence = p.licence;
    }
    const [{ id }] = await tx.query<{ id: string }>(
      `insert into recipes (dish_id, parent_id, author_id, title, summary, servings, total_minutes,
                            difficulty, steps, tags, source_note, licence, status, published_at, updated_at, created_at, photo_path)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'published',$13,$13,$13,$14) returning id`,
      [
        input.dishId, input.parentId, input.authorId, input.title, input.summary, input.servings,
        input.totalMinutes, input.difficulty,
        JSON.stringify(input.steps.map((text, i) => ({ n: i + 1, text }))),
        input.tags, input.sourceNote, licence, input.publishedAt ?? new Date(), input.photoPath ?? null,
      ],
    );
    await writeLines(tx, id, input.lines);
    await recomputeDiff(tx, id);
    return id;
  });
}

/** D7: edit in place, bump revision, refresh diffs of this recipe and its direct forks. */
export async function updateRecipe(db: Db, recipeId: string, input: Omit<RecipeInput, "dishId" | "parentId" | "authorId">) {
  await db.transaction(async (tx) => {
    await tx.query(
      `update recipes set title=$2, summary=$3, servings=$4, total_minutes=$5, difficulty=$6,
              steps=$7, tags=$8, source_note=$9, revision = revision + 1, updated_at = now(),
              photo_path = case when $10::boolean then $11::text else photo_path end
        where id = $1`,
      [
        recipeId, input.title, input.summary, input.servings, input.totalMinutes, input.difficulty,
        JSON.stringify(input.steps.map((text, i) => ({ n: i + 1, text }))), input.tags, input.sourceNote,
        input.photoPath !== undefined, input.photoPath ?? null,
      ],
    );
    await writeLines(tx, recipeId, input.lines);
    await recomputeDiff(tx, recipeId);
    const kids = await tx.query<{ id: string }>("select id from recipes where parent_id = $1", [recipeId]);
    for (const k of kids) await recomputeDiff(tx, k.id);
  });
}

export async function addCookLog(
  db: Db,
  log: { recipeId: string; userId: string; rating: number; tags: string[]; changesText: string | null; cookedOn: string | null; photoPath?: string | null; createdAt?: Date },
) {
  const [r] = await db.query<{ revision: number }>("select revision from recipes where id = $1", [log.recipeId]);
  if (!r) throw new Error("Recipe not found");
  await db.query(
    `insert into cook_logs (recipe_id, user_id, recipe_revision, rating, tags, changes_text, cooked_on, created_at, photo_path)
     values ($1,$2,$3,$4,$5,$6,coalesce($7::date, current_date),$8,$9)`,
    [log.recipeId, log.userId, r.revision, log.rating, log.tags, log.changesText, log.cookedOn, log.createdAt ?? new Date(), log.photoPath ?? null],
  );
}
