/**
 * Bring the ingredient table in line with the curated seed list and re-match
 * every recipe line against it. Runs on every deploy (scripts/db-setup.ts)
 * and on local start, so adding an ingredient or alias here fixes safety
 * labels, the differences line and pantry search on recipes already posted.
 *
 * Safe to re-run: it only writes rows that changed. Ingredients that are not
 * in the seed list (none yet; later, cook-suggested ones) are left alone.
 */
import type { Db } from "@/lib/db-core";
import { matchIngredient } from "@/lib/ingredient-parser";
import { parseLine } from "@/lib/ingredient-parser";
import { loadAliasIndex, recomputeDiff } from "@/lib/write";
import { seedIngredients } from "./ingredients";

export async function syncIngredients(db: Db, log: (s: string) => void = () => {}) {
  const existing = await db.query<{ id: string; name: string; category: string; flags: string[]; is_staple: boolean }>(
    "select id, name, category, flags, is_staple from ingredients",
  );
  const byName = new Map(existing.map((r) => [r.name, r]));
  const idOf = new Map<string, string>();
  let added = 0, updated = 0;
  for (const ing of seedIngredients) {
    const flags = ing.flags ?? [];
    const staple = ing.staple ?? false;
    const row = byName.get(ing.name);
    if (!row) {
      const [{ id }] = await db.query<{ id: string }>(
        "insert into ingredients (name, category, flags, is_staple) values ($1,$2,$3,$4) returning id",
        [ing.name, ing.category, flags, staple],
      );
      idOf.set(ing.name, id);
      added++;
      continue;
    }
    idOf.set(ing.name, row.id);
    const same = row.category === ing.category && row.is_staple === staple &&
      [...row.flags].sort().join() === [...flags].sort().join();
    if (!same) {
      await db.query("update ingredients set category = $2, flags = $3, is_staple = $4 where id = $1", [row.id, ing.category, flags, staple]);
      updated++;
    }
  }

  const parents = await db.query<{ id: string; parent_id: string | null }>("select id, parent_id from ingredients");
  const parentOf = new Map(parents.map((r) => [r.id, r.parent_id]));
  for (const ing of seedIngredients) {
    const want = ing.parent ? idOf.get(ing.parent) ?? null : null;
    const id = idOf.get(ing.name)!;
    if (want && parentOf.get(id) !== want) await db.query("update ingredients set parent_id = $2 where id = $1", [id, want]);
  }

  const aliases = new Set((await db.query<{ alias: string }>("select alias from ingredient_aliases")).map((r) => r.alias));
  let newAliases = 0;
  for (const ing of seedIngredients) {
    for (const a of new Set([ing.name, ...(ing.aliases ?? [])].map((s) => s.toLowerCase()))) {
      if (aliases.has(a)) continue;
      await db.query("insert into ingredient_aliases (ingredient_id, alias) values ($1,$2) on conflict (alias) do nothing", [idOf.get(ing.name), a]);
      aliases.add(a);
      newAliases++;
    }
  }

  // Re-match every recipe line with the current alias table (the same matcher
  // the editor uses, so this equals what the author would get saving today).
  const index = await loadAliasIndex(db);
  const lines = await db.query<{ id: string; recipe_id: string; original_text: string; ingredient_id: string | null }>(
    "select id, recipe_id, original_text, ingredient_id from recipe_ingredients",
  );
  const touched = new Set<string>();
  for (const l of lines) {
    const match = matchIngredient(parseLine(l.original_text).ingredientText, index);
    if (match === l.ingredient_id) continue;
    await db.query("update recipe_ingredients set ingredient_id = $2 where id = $1", [l.id, match]);
    touched.add(l.recipe_id);
  }
  if (touched.size) {
    // Stored diffs of the touched recipes and of their direct forks.
    const ids = [...touched];
    const kids = await db.query<{ id: string }>("select id from recipes where parent_id = any($1::uuid[])", [ids]);
    for (const id of new Set([...ids, ...kids.map((k) => k.id)])) await recomputeDiff(db, id);
  }
  log(`ingredients: ${added} added, ${updated} updated, ${newAliases} aliases added, ${touched.size} recipes re-matched`);
}
