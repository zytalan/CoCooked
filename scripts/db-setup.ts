/**
 * Apply migrations and, on an empty database, the seed.
 * Runs on every Vercel deploy via `vercel-build`; safe to re-run.
 *   DATABASE_URL=... npm run db:setup
 */
import { createPgDb, migrate, seedIfEmpty, seedMode } from "../lib/db-core";

async function main() {
  const url = process.env.DATABASE_SETUP_URL ?? process.env.DATABASE_URL;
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
  log("done");
  process.exit(0);
}

main().catch((e) => {
  console.error("db:setup failed:", e);
  process.exit(1);
});
