import type { Db } from "./db-core";

/** What happens to each kind of data when someone deletes their account (shown on /account and /privacy). */
export const DELETION_SUMMARY = {
  deleted: "cook logs and their photos, comments, follows, drafts, feedback, reports you filed, and your name, bio and sign-in",
  kept: "recipes you published stay up under their licence, credited to “Former cook”, so twists and other cooks' logs still make sense",
} as const;

export type DeletionResult = { photoKeys: string[]; authUserId: string | null };

/**
 * Deletes a person's account data in one transaction and anonymises the
 * profile row. Photo files and the sign-in account are removed by the caller
 * afterwards (they live outside the database), using the returned keys/id.
 */
export async function deleteAccountData(db: Db, profileId: string): Promise<DeletionResult> {
  return db.transaction(async (tx) => {
    const [p] = await tx.query<{ auth_user_id: string | null; status: string }>(
      "select auth_user_id, status from profiles where id = $1 for update",
      [profileId],
    );
    if (!p || p.status === "deleted") return { photoKeys: [], authUserId: null };

    const logs = await tx.query<{ photo_path: string | null }>(
      "delete from cook_logs where user_id = $1 returning photo_path",
      [profileId],
    );

    // A comment with someone else's reply under it becomes "Deleted comment" so the reply keeps its place.
    await tx.query(
      `update comments c set status = 'deleted', body = '(deleted)'
        where c.user_id = $1 and exists (select 1 from comments r where r.parent_id = c.id and r.user_id <> $1)`,
      [profileId],
    );
    await tx.query("delete from comments where user_id = $1 and status <> 'deleted'", [profileId]);
    await tx.query("delete from comments where user_id = $1 and parent_id is not null", [profileId]);

    // Drafts nobody else built on.
    const drafts = await tx.query<{ photo_path: string | null }>(
      `delete from recipes r where r.author_id = $1 and r.status = 'draft'
          and not exists (select 1 from recipes c where c.parent_id = r.id)
          and not exists (select 1 from cook_logs l where l.recipe_id = r.id)
        returning r.photo_path`,
      [profileId],
    );

    await tx.query("delete from follows where follower_id = $1 or followee_id = $1", [profileId]);
    await tx.query("delete from imports where user_id = $1", [profileId]);
    await tx.query("delete from feedback where user_id = $1", [profileId]);
    await tx.query("delete from reports where reporter_id = $1", [profileId]);

    const tag = profileId.replace(/-/g, "").slice(0, 12);
    await tx.query(
      `update profiles set username = $2, display_name = 'Former cook', bio = null, avatar_url = null,
              auth_user_id = null, invited_via = null, status = 'deleted', deleted_at = now()
        where id = $1`,
      [profileId, `deleted_${tag}`],
    );

    const photoKeys = [...logs, ...drafts].map((r) => r.photo_path).filter((k): k is string => !!k);
    return { photoKeys, authUserId: p.auth_user_id };
  });
}

/** Everything the site holds that a person wrote, for "Download your data". */
export async function exportAccountData(db: Db, profileId: string) {
  const one = async (sql: string) => db.query(sql, [profileId]);
  const [profile] = await one("select username, display_name, bio, role, status, created_at from profiles where id = $1");
  return {
    format: "twistdish-account-export",
    exported_at: new Date().toISOString(),
    profile,
    recipes: await one(
      `select r.id, d.name as dish, r.parent_id, r.title, r.summary, r.servings, r.total_minutes, r.difficulty,
              r.steps, r.tags, r.source_note, r.licence, r.status, r.revision, r.published_at, r.photo_path,
              (select json_agg(json_build_object('position', i.position, 'text', i.original_text, 'quantity', i.quantity,
                       'unit', i.unit, 'note', i.prep_note, 'optional', i.is_optional) order by i.position)
                 from recipe_ingredients i where i.recipe_id = r.id) as ingredients
         from recipes r join dishes d on d.id = r.dish_id where r.author_id = $1 order by r.created_at`,
    ),
    cook_logs: await one(
      `select l.id, l.recipe_id, r.title as recipe, l.recipe_revision, l.rating, l.tags, l.changes_text, l.photo_path, l.cooked_on, l.created_at
         from cook_logs l join recipes r on r.id = l.recipe_id where l.user_id = $1 order by l.created_at`,
    ),
    comments: await one("select id, recipe_id, dish_id, parent_id, kind, body, status, created_at from comments where user_id = $1 order by created_at"),
    following: await one("select p.username from follows f join profiles p on p.id = f.followee_id where f.follower_id = $1"),
    followers: await one("select p.username from follows f join profiles p on p.id = f.follower_id where f.followee_id = $1"),
    feedback: await one("select page, body, contact, created_at from feedback where user_id = $1 order by created_at"),
  };
}
