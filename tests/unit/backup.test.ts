import { describe, expect, it } from "vitest";
import { createPgliteDb, migrate } from "@/lib/db-core";
import { decodeBackup, encodeBackup, exportAll, insertOrder, parentsFirst, restoreAll } from "@/lib/backup-core";
import type { Backup } from "@/lib/backup-core";
import { seedDemo } from "@/supabase/seed/demo";

describe("backup order", () => {
  it("puts parents first and defers a cycle between tables", () => {
    const { order, deferred } = insertOrder(
      ["recipes", "profiles", "invites", "dishes"],
      [
        { table: "recipes", column: "dish_id", references: "dishes" },
        { table: "recipes", column: "author_id", references: "profiles" },
        { table: "invites", column: "created_by", references: "profiles" },
        { table: "profiles", column: "invited_via", references: "invites" },
        { table: "recipes", column: "parent_id", references: "recipes" },
      ],
    );
    expect(order.indexOf("dishes")).toBeLessThan(order.indexOf("recipes"));
    expect(order.indexOf("profiles")).toBeLessThan(order.indexOf("recipes"));
    expect(deferred).toHaveLength(1);
  });

  it("puts parent rows before forks", () => {
    const rows = [{ id: "c", parent_id: "b" }, { id: "b", parent_id: "a" }, { id: "a", parent_id: null }];
    expect(parentsFirst(rows, ["parent_id"]).map((r) => r.id)).toEqual(["a", "b", "c"]);
  });
});

describe("backup round trip", () => {
  it("restores every row of a seeded database into an empty one", async () => {
    const src = await createPgliteDb("memory://");
    await migrate(src);
    await seedDemo(src, "full");
    await src.query("update profiles set invited_via = (select id from invites limit 1) where username = 'mei'");
    const file = encodeBackup(await exportAll(src));

    const dst = await createPgliteDb("memory://");
    await migrate(dst);
    const backup = decodeBackup(file);
    await restoreAll(dst, backup);

    for (const [table, rows] of Object.entries(backup.tables)) {
      const [{ n }] = await dst.query<{ n: number }>(`select count(*)::int as n from "${table}"`);
      expect(n, table).toBe(rows.length);
    }
    expect(backup.tables.recipes.length).toBeGreaterThan(50);
    const [mei] = await dst.query<{ invited_via: string | null }>("select invited_via from profiles where username = 'mei'");
    expect(mei.invited_via).not.toBeNull();
    await expect(restoreAll(dst, backup)).rejects.toThrow(/already has rows/);
  }, 60_000);
});

describe("backup format name", () => {
  it("still reads files saved before the rename", () => {
    const old: Backup = { format: "cocooked-backup", version: 1, created_at: "2026-12-06T09:17:00.000Z", migrations: [], tables: {} };
    expect(decodeBackup(encodeBackup(old)).format).toBe("cocooked-backup");
    expect(() => decodeBackup(encodeBackup({ ...old, format: "other" } as never))).toThrow(/Not a TwistDish backup/);
  });
});
