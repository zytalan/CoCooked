/**
 * Database access for the app. See lib/db-core.ts for the drivers.
 * With DATABASE_URL (production) migrations and seed are NOT run here; they
 * run once per deploy in `npm run db:setup` (wired into `vercel-build`).
 */
import "server-only";
import path from "node:path";
import { io } from "next/cache";
import { createPgDb, createPgliteDb, databaseUrl, isPreviewDeploy, migrate, seedIfEmpty, syncReferenceData, type Db } from "./db-core";

export type { Db, Row } from "./db-core";

async function init(): Promise<Db> {
  const url = databaseUrl();
  if (url) {
    // Serverless: one small pool per instance; Supabase's pooler does the fan-in.
    return createPgDb(url, process.env.VERCEL ? 1 : 5);
  }
  if (process.env.VERCEL && !isPreviewDeploy()) {
    throw new Error("DATABASE_URL is not set. The embedded database can't run in production; see docs/deploy.md.");
  }
  // Local dev, or a pull-request preview: a throwaway embedded database with demo data.
  const dir = isPreviewDeploy() ? "/tmp/twistdish-pglite" : process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  const db = await createPgliteDb(dir);
  await migrate(db);
  await seedIfEmpty(db);
  await syncReferenceData(db);
  return db;
}

// One instance per server process (dev hot reload re-evaluates modules).
const g = globalThis as unknown as { __twistdishDb?: Promise<Db> };

/**
 * Every DB read is request-time data. `io()` tells Cache Components so
 * (PGlite reads the clock synchronously, which would otherwise trip the
 * prerender checks). Resolves immediately inside requests and actions.
 */
export async function getDb(): Promise<Db> {
  await io();
  g.__twistdishDb ??= init().catch((e) => {
    g.__twistdishDb = undefined;
    throw e;
  });
  return g.__twistdishDb;
}
