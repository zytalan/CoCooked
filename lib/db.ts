/**
 * Database access. Uses Postgres from DATABASE_URL (e.g. Supabase) when set,
 * otherwise an embedded Postgres (PGlite) stored in .data/pglite so the app
 * runs with no accounts or Docker. Same SQL either way.
 */
import "server-only";
import fs from "node:fs";
import path from "node:path";
import { io } from "next/cache";

export type Row = Record<string, unknown>;
export interface Db {
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  exec(sql: string): Promise<void>;
  transaction<T>(fn: (tx: Db) => Promise<T>): Promise<T>;
}

async function createPgliteDb(dataDir: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  if (dataDir !== "memory://") fs.mkdirSync(dataDir, { recursive: true });
  const pg = await PGlite.create(dataDir);
  const wrap = (c: { query: typeof pg.query; exec: typeof pg.exec }): Db => ({
    query: async (sql, params) => (await c.query(sql, params)).rows as never,
    exec: async (sql) => void (await c.exec(sql)),
    transaction: (fn) => pg.transaction((tx) => fn(wrap(tx as never))),
  });
  return wrap(pg);
}

async function createPgDb(url: string): Promise<Db> {
  const { Pool } = await import("pg");
  const pool = new Pool({ connectionString: url, max: 5 });
  const wrapClient = (c: { query: (s: string, p?: unknown[]) => Promise<{ rows: Row[] }> }): Db => ({
    query: async (sql, params) => (await c.query(sql, params)).rows as never,
    exec: async (sql) => void (await c.query(sql)),
    transaction: async () => {
      throw new Error("nested transactions are not supported");
    },
  });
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

async function migrate(db: Db) {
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
  }
}

async function init(): Promise<Db> {
  const db = process.env.DATABASE_URL
    ? await createPgDb(process.env.DATABASE_URL)
    : await createPgliteDb(process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite"));
  await migrate(db);
  if (process.env.SEED_DEMO !== "false") {
    const [{ n }] = await db.query<{ n: number }>("select count(*)::int as n from dishes");
    if (n === 0) {
      const { seedDemo } = await import("@/supabase/seed/demo");
      await seedDemo(db);
    }
  }
  return db;
}

// One instance per server process (dev hot reload re-evaluates modules).
const g = globalThis as unknown as { __cocookedDb?: Promise<Db> };

/**
 * Every DB read is request-time data. `io()` tells Cache Components so
 * (PGlite reads the clock synchronously, which would otherwise trip the
 * prerender checks). Resolves immediately inside requests and actions.
 */
export async function getDb(): Promise<Db> {
  await io();
  g.__cocookedDb ??= init().catch((e) => {
    g.__cocookedDb = undefined;
    throw e;
  });
  return g.__cocookedDb;
}
