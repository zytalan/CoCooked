import { describe, expect, it } from "vitest";
import { createPgliteDb, migrate } from "@/lib/db-core";
import { config, licenceInfo } from "@/lib/config";
import { publishRecipe } from "@/lib/write";
import { seedDemo } from "@/supabase/seed/demo";

describe("recipe licences", () => {
  it("new originals use the site licence; forks keep their parent's (ShareAlike)", async () => {
    const db = await createPgliteDb("memory://");
    await migrate(db);
    await seedDemo(db, "full");
    expect(config.recipeLicence.id).toBe("CC-BY-NC-SA-4.0");

    const [owner] = await db.query<{ n: number }>(
      "select count(*)::int as n from recipes r join profiles p on p.id = r.author_id where p.role = 'admin' and r.licence <> 'CC-BY-NC-SA-4.0'",
    );
    expect(owner.n).toBe(0);

    const [other] = await db.query<{ id: string; dish_id: string; author_id: string }>(
      "select r.id, r.dish_id, r.author_id from recipes r join profiles p on p.id = r.author_id where p.role <> 'admin' limit 1",
    );
    await db.query("update recipes set licence = 'CC-BY-SA-4.0' where id = $1", [other.id]);
    const base = {
      dishId: other.dish_id, authorId: other.author_id, title: "t", summary: "", servings: null, totalMinutes: null,
      difficulty: null, steps: ["Cook."], tags: [], sourceNote: null, lines: [],
    };
    const fork = await publishRecipe(db, { ...base, parentId: other.id });
    const original = await publishRecipe(db, { ...base, parentId: null });
    const rows = await db.query<{ id: string; licence: string }>("select id, licence from recipes where id = any($1::uuid[])", [[fork, original]]);
    const by = Object.fromEntries(rows.map((r) => [r.id, r.licence]));
    expect(by[fork]).toBe("CC-BY-SA-4.0");
    expect(by[original]).toBe("CC-BY-NC-SA-4.0");
    expect(licenceInfo("CC-BY-SA-4.0").label).toBe("CC BY-SA 4.0");
  });
});
