/**
 * Database core with no Next.js imports, shared by the app (lib/db.ts) and
 * the setup script (scripts/db-setup.ts).
 *
 * - DATABASE_URL set → Postgres over `pg` (Supabase on Vercel).
 * - otherwise → embedded PGlite in .data/pglite (local dev only).
 */
import fs from "node:fs";
import path from "node:path";

export type Row = Record<string, unknown>;
export interface Db {
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  exec(sql: string): Promise<void>;
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
}

/**
 * Which Postgres this deployment uses. Pull-request previews must never
 * write to the live database: on a Vercel preview, PREVIEW_DATABASE_URL is
 * used when set; otherwise previews read the live database but never migrate
 * or seed it (scripts/db-setup.ts skips), and server actions refuse writes.
 */
export function databaseUrl(): string | undefined {
  if (isPreviewDeploy()) return process.env.PREVIEW_DATABASE_URL ?? process.env.DATABASE_URL;
  return process.env.DATABASE_URL;
}

export function isPreviewDeploy() {
  return process.env.VERCEL_ENV === "preview";
}

/** True on a preview that has no database of its own (it's looking at live data, read-only). */
export function previewIsReadOnly() {
  return isPreviewDeploy() && !process.env.PREVIEW_DATABASE_URL;
}

export async function createPgliteDb(dataDir: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (dataDir !== "memory://") fs.mkdirSync(dataDir, { recursive: true });
  const pg = await PGlite.create(dataDir);
  // Inside a transaction, a nested transaction() just joins the outer one.
  const wrapTx = (c: { query: typeof pg.query; exec: typeof pg.exec }): Db => {
    const self: Db = {
      query: async (sql, params) => (await c.query(sql, params)).rows as never,
      exec: async (sql) => void (await c.exec(sql)),
      transaction: (fn) => fn(self),
    };
    return self;
  };
  return { ...wrapTx(pg), transaction: (fn) => pg.transaction((tx) => fn(wrapTx(tx as never))) };
}

/** SSL for hosted Postgres. Supabase serves its own CA; pass it in DATABASE_CA_CERT to verify fully. */
function sslFor(url: string) {
  const host = new URL(url).hostname;
  if (host === "localhost" || host === "127.0.0.1") return undefined;
  const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, "\n");
  return ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: false };
}

export async function createPgDb(url: string, max = 5): Promise<Db> {
  const { Pool } = await import("pg");
  // sslmode in the URL would override the ssl object below, so drop it.
  const u = new URL(url);
  u.searchParams.delete("sslmode");
  const pool = new Pool({ connectionString: u.toString(), max, ssl: sslFor(url), idleTimeoutMillis: 10_000 });
  // Inside a transaction, a nested transaction() just joins the outer one.
  const wrapClient = (c: { query: (s: string, p?: unknown[]) => Promise<{ rows: Row[] }> }): Db => {
    const self: Db = {
      query: async (sql, params) => (await c.query(sql, params)).rows as never,
      exec: async (sql) => void (await c.query(sql)),
      transaction: (fn) => fn(self),
    };
    return self;
  };
  return {
    ...wrapClient(pool),
    transaction: async (fn) => {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const out = await fn(wrapClient(client));
        await client.query("commit");
        return out;
      } catch (e) {
        await client.query("rollback");
        throw e;
      } finally {
        client.release();
      }
    },
  };
}

export async function migrate(db: Db, log: (s: string) => void = () => {}) {
  await db.exec(
    "create table if not exists _migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const dir = path.join(process.cwd(), "supabase", "migrations");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  const done = new Set((await db.query<{ name: string }>("select name from _migrations")).map((r) => r.name));
  for (const f of files) {
    if (done.has(f)) continue;
    const sql = fs.readFileSync(path.join(dir, f), "utf8");
    await db.transaction(async (tx) => {
      await tx.exec(sql);
      await tx.query("insert into _migrations(name) values ($1)", [f]);
    });
    log(`applied ${f}`);
  }
}

export type SeedMode = "full" | "starter" | "none";

/**
 * full    — demo cooks and fake cook logs (local dev, tests)
 * starter — dishes and starter recipes owned by the site owner, no fake people or logs (production)
 * none    — nothing
 */
export function seedMode(): SeedMode {
  const v = process.env.SEED_DEMO;
  if (v === "false" || v === "none") return "none";
  if (v === "full" || v === "starter") return v;
  return databaseUrl() ? "starter" : "full";
}

export async function seedIfEmpty(db: Db, log: (s: string) => void = () => {}) {
  const mode = seedMode();
  if (mode === "none") return;
  const [{ n }] = await db.query<{ n: number }>("select count(*)::int as n from dishes");
  if (n > 0) return;
  const { seedDemo } = await import("../supabase/seed/demo");
  log(`seeding (${mode})…`);
  // All or nothing, so a failed seed doesn't leave a half-filled database that later runs skip.
  await db.transaction((tx) => seedDemo(tx, mode));
  log("seeded");
}

/** Curated reference data (ingredient table) that later deploys extend; see supabase/seed/sync-ingredients.ts. */
export async function syncReferenceData(db: Db, log: (s: string) => void = () => {}) {
  const { syncIngredients } = await import("../supabase/seed/sync-ingredients");
  await db.transaction((tx) => syncIngredients(tx, log));
}
