import { describe, expect, it } from "vitest";
import { createPgliteDb, migrate } from "@/lib/db-core";
import { deleteAccountData, exportAccountData } from "@/lib/account-core";
import { seedDemo } from "@/supabase/seed/demo";

describe("account deletion", () => {
  it("removes a cook's personal data and keeps published recipes under an anonymous profile", async () => {
    const db = await createPgliteDb("memory://");
    await migrate(db);
    await seedDemo(db, "full");
    const [cook] = await db.query<{ id: string }>(
      `select p.id from profiles p where p.role <> 'admin'
          and exists (select 1 from recipes r where r.author_id = p.id and r.status = 'published')
          and exists (select 1 from cook_logs l where l.user_id = p.id)
        limit 1`,
    );
    expect(cook).toBeDefined();
    const [other] = await db.query<{ id: string }>("select id from profiles where id <> $1 limit 1", [cook.id]);
    await db.query("update profiles set auth_user_id = gen_random_uuid() where id = $1", [cook.id]);
    await db.query("insert into follows (follower_id, followee_id) values ($1, $2), ($2, $1)", [cook.id, other.id]);
    await db.query("update cook_logs set photo_path = 'cook/2026-12/x.webp' where id = (select id from cook_logs where user_id = $1 limit 1)", [cook.id]);
    const [recipe] = await db.query<{ id: string }>("select id from recipes where author_id = $1 and status = 'published' limit 1", [cook.id]);
    const [mine] = await db.query<{ id: string }>(
      "insert into comments (recipe_id, user_id, body) values ($1, $2, 'my comment') returning id",
      [recipe.id, cook.id],
    );
    await db.query("insert into comments (recipe_id, parent_id, user_id, body) values ($1, $2, $3, 'a reply')", [recipe.id, mine.id, other.id]);
    await db.query("insert into comments (recipe_id, user_id, body) values ($1, $2, 'lonely')", [recipe.id, cook.id]);
    const published = (await db.query("select id from recipes where author_id = $1 and status = 'published'", [cook.id])).length;

    const exported = await exportAccountData(db, cook.id);
    expect(exported.recipes.length).toBeGreaterThan(0);
    expect(exported.cook_logs.length).toBeGreaterThan(0);

    const res = await deleteAccountData(db, cook.id);
    expect(res.authUserId).toBeTruthy();
    expect(res.photoKeys).toContain("cook/2026-12/x.webp");

    const [p] = await db.query<{ username: string; display_name: string; status: string; auth_user_id: string | null; bio: string | null }>(
      "select username, display_name, status, auth_user_id, bio from profiles where id = $1",
      [cook.id],
    );
    expect(p).toMatchObject({ display_name: "Former cook", status: "deleted", auth_user_id: null, bio: null });
    expect(p.username).toMatch(/^deleted_[0-9a-f]{12}$/);
    expect(await db.query("select 1 from cook_logs where user_id = $1", [cook.id])).toHaveLength(0);
    expect(await db.query("select 1 from follows where follower_id = $1 or followee_id = $1", [cook.id])).toHaveLength(0);
    const comments = await db.query<{ body: string; status: string }>("select body, status from comments where user_id = $1", [cook.id]);
    expect(comments).toEqual([{ body: "(deleted)", status: "deleted" }]);
    expect(await db.query("select 1 from comments where body = 'a reply'")).toHaveLength(1);
    expect((await db.query("select id from recipes where author_id = $1 and status = 'published'", [cook.id])).length).toBe(published);

    // Running it twice is harmless.
    expect(await deleteAccountData(db, cook.id)).toEqual({ photoKeys: [], authUserId: null });
  });
});
