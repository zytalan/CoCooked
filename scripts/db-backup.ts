/**
 * Save a backup file of a database to the current folder, e.g. for an off-site copy.
 *   DATABASE_SETUP_URL=postgres://… npm run db:backup
 */
import fs from "node:fs";
import path from "node:path";
import { encodeBackup, exportAll } from "../lib/backup-core";
import { createPgDb, createPgliteDb } from "../lib/db-core";

async function main() {
  const url = process.env.DATABASE_SETUP_URL ?? process.env.DATABASE_URL;
  const db = url ? await createPgDb(url, 1) : await createPgliteDb(path.join(process.cwd(), ".data", "pglite"));
  const backup = await exportAll(db);
  const name = `twistdish-${backup.created_at.slice(0, 19).replace(/:/g, "-")}Z.json.gz`;
  fs.writeFileSync(name, encodeBackup(backup));
  const rows = Object.values(backup.tables).reduce((n, t) => n + t.length, 0);
  console.log(`db:backup: wrote ${name} (${rows} rows)`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
