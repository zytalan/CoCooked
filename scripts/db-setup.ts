/**
 * Apply migrations and, on an empty database, the seed.
 * Runs on every Vercel deploy via `vercel-build`; safe to re-run.
 *   DATABASE_URL=... npm run db:setup
 */
import { createPgDb, migrate, seedIfEmpty, seedMode, syncReferenceData, databaseUrl, isPreviewDeploy } from "../lib/db-core";
import { ensurePhotoBucket } from "../lib/storage-core";

async function main() {
  if (isPreviewDeploy() && !process.env.PREVIEW_DATABASE_URL) {
    console.log("db:setup: preview build without PREVIEW_DATABASE_URL, skipping so the live database is never touched.");
    return;
  }
  const url = process.env.DATABASE_SETUP_URL ?? databaseUrl();
  if (!url) {
    if (process.env.VERCEL) {
      console.error("DATABASE_URL is not set in this Vercel project. See docs/deploy.md.");
      process.exit(1);
    }
    console.log("db:setup: no DATABASE_URL, skipping (local dev uses the embedded database).");
    return;
  }
  const db = await createPgDb(url, 1);
  const log = (s: string) => console.log(`db:setup: ${s}`);
  await migrate(db, log);
  log(`seed mode: ${seedMode()}`);
  await seedIfEmpty(db, log);
  await syncReferenceData(db, log);
  // Photos still work for reading if this fails, so warn instead of failing the deploy.
  await ensurePhotoBucket(log).catch((e) => console.warn(`db:setup: WARNING ${e instanceof Error ? e.message : e}`));
  log("done");
  process.exit(0);
}

main().catch((e) => {
  console.error("db:setup failed:", e);
  process.exit(1);
});
