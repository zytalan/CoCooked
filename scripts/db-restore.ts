/**
 * Load a backup (from Admin → Backups, or `npm run db:backup`) into an EMPTY database.
 *   DATABASE_SETUP_URL=postgres://… npm run db:restore -- twistdish-2026-12-06T09-17-00Z.json.gz
 * Without a URL it restores into the local embedded database (.data/pglite must be fresh:
 * run `npm run db:reset` first and set SEED_DEMO=none so nothing is seeded).
 */
import fs from "node:fs";
import path from "node:path";
import { decodeBackup, restoreAll } from "../lib/backup-core";
import { createPgDb, createPgliteDb, migrate } from "../lib/db-core";

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Usage: npm run db:restore -- <backup.json.gz>");
  const backup = decodeBackup(fs.readFileSync(file));
  const url = process.env.DATABASE_SETUP_URL ?? process.env.DATABASE_URL;
  const db = url ? await createPgDb(url, 1) : await createPgliteDb(path.join(process.cwd(), ".data", "pglite"));
  const log = (s: string) => console.log(`db:restore: ${s}`);
  await migrate(db, log);
  const known = new Set((await db.query<{ name: string }>("select name from _migrations")).map((r) => r.name));
  const missing = backup.migrations.filter((m) => !known.has(m));
  if (missing.length) throw new Error(`This backup needs newer code (migrations ${missing.join(", ")}). Check out a newer version first.`);
  log(`backup from ${backup.created_at}`);
  await restoreAll(db, backup, log);
  log("done");
  process.exit(0);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
