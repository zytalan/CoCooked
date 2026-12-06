import { beforeAll, describe, expect, it } from "vitest";
import { createPgliteDb, migrate, type Db } from "@/lib/db-core";
import { canPost, LIMITS } from "@/lib/moderation";

let db: Db;
let user: { id: string; role: string };
let dishId: string;

beforeAll(async () => {
  db = await createPgliteDb("memory://");
  await migrate(db);
  [user] = await db.query<{ id: string; role: string }>("insert into profiles (username, display_name) values ('pat','Pat') returning id, role");
  [{ id: dishId }] = await db.query<{ id: string }>("insert into dishes (slug, name, category) values ('x','X','main') returning id");
}, 30_000);

describe("canPost", () => {
  it("allows a normal account, then stops it at the hourly comment limit", async () => {
    expect(await canPost(db, user, "comment")).toBeNull();
    for (let i = 0; i < LIMITS.comment.perHour; i++)
      await db.query("insert into comments (dish_id, user_id, body) values ($1,$2,'hi')", [dishId, user.id]);
    expect(await canPost(db, user, "comment")).toMatch(/fast/);
    expect(await canPost(db, { ...user, role: "admin" }, "comment")).toBeNull();
  });
  it("refuses blocked accounts", async () => {
    await db.query("update profiles set status = 'blocked' where id = $1", [user.id]);
    expect(await canPost(db, user, "recipe")).toMatch(/can't post/);
  });
});
