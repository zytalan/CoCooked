/**
 * Database access for the app. See lib/db-core.ts for the drivers.
 * With DATABASE_URL (production) migrations and seed are NOT run here; they
 * run once per deploy in `npm run db:setup` (wired into `vercel-build`).
 */
import "server-only";
import path from "node:path";
import { io } from "next/cache";
import { createPgDb, createPgliteDb, databaseUrl, previewIsReadOnly, migrate, seedIfEmpty, syncReferenceData, type Db } from "./db-core";

export type { Db, Row } from "./db-core";

async function init(): Promise<Db> {
  const url = databaseUrl();
  if (url) {
    // Serverless: one small pool per instance; Supabase's pooler does the fan-in.
    const db = await createPgDb(url, process.env.VERCEL ? 1 : 5);
    return previewIsReadOnly() ? readOnly(db) : db;
  }
  if (process.env.VERCEL) {
    throw new Error("DATABASE_URL is not set. The embedded database can't run on Vercel; see docs/deploy.md.");
  }
  const db = await createPgliteDb(process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite"));
  await migrate(db);
  await seedIfEmpty(db);
  await syncReferenceData(db);
  return db;
}

const WRITE = /^\s*(insert|update|delete|create|alter|drop|truncate|grant|revoke)\b|\b(insert\s+into|update\s+\w+\s+set|delete\s+from)\b/i;

/** A preview looking at the live database may read it but never change it. */
function readOnly(db: Db): Db {
  const guard = (sql: string) => {
    if (WRITE.test(sql)) throw new Error("This is a preview build looking at the live database, so saving is turned off.");
  };
  const wrap = (d: Db): Db => ({
    query: (sql, params) => (guard(sql), d.query(sql, params)),
    exec: (sql) => (guard(sql), d.exec(sql)),
    transaction: (fn) => d.transaction((tx) => fn(wrap(tx))),
  });
  return wrap(db);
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
