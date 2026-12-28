import { gunzipSync, gzipSync } from "node:zlib";
import type { Db } from "./db-core";

/**
 * Whole-database snapshot as gzipped JSON: every table in the public schema.
 * Shared by the daily cron (app/api/cron/backup), the admin page and `npm run db:restore`.
 * No "server-only" here so the restore script can use it.
 */

export type Backup = {
  format: "twistdish-backup" | "cocooked-backup";
  version: 1;
  created_at: string;
  migrations: string[];
  tables: Record<string, Record<string, unknown>[]>;
};

type Fk = { table: string; column: string; references: string };

async function publicTables(db: Db) {
  const rows = await db.query<{ table_name: string }>(
    `select table_name from information_schema.tables
      where table_schema = 'public' and table_type = 'BASE TABLE' and table_name <> '_migrations'
      order by table_name`,
  );
  return rows.map((r) => r.table_name);
}

async function foreignKeys(db: Db): Promise<Fk[]> {
  return db.query<Fk>(
    `select tc.table_name as table, kcu.column_name as column, ccu.table_name as references
       from information_schema.table_constraints tc
       join information_schema.key_column_usage kcu
         on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema
       join information_schema.constraint_column_usage ccu
         on ccu.constraint_name = tc.constraint_name and ccu.table_schema = tc.table_schema
      where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'`,
  );
}

/**
 * Parents before children, so a restore never breaks a foreign key. Self-references are
 * handled per row (parentsFirst); a cycle between tables (profiles.invited_via ↔
 * invites.created_by) is broken by filling those columns in after every row is in.
 */
export function insertOrder(tables: string[], fks: Fk[]): { order: string[]; deferred: Fk[] } {
  const deps = new Map(tables.map((t) => [t, new Set<string>()]));
  for (const fk of fks) if (fk.table !== fk.references && deps.has(fk.table) && deps.has(fk.references)) deps.get(fk.table)!.add(fk.references);
  const out: string[] = [];
  const seen = new Set<string>();
  const visit = (t: string, stack: Set<string>) => {
    if (seen.has(t) || stack.has(t)) return;
    stack.add(t);
    for (const d of [...deps.get(t)!].sort()) visit(d, stack);
    stack.delete(t);
    seen.add(t);
    out.push(t);
  };
  for (const t of [...tables].sort()) visit(t, new Set());
  const pos = new Map(out.map((t, i) => [t, i]));
  const deferred = fks.filter((f) => f.table !== f.references && pos.has(f.table) && pos.has(f.references) && pos.get(f.references)! > pos.get(f.table)!);
  return { order: out, deferred };
}

/** Rows whose self-referencing column points at a row not yet placed go later (forks after parents). */
export function parentsFirst(rows: Record<string, unknown>[], selfCols: string[]): Record<string, unknown>[] {
  if (!selfCols.length) return rows;
  const placed = new Set<unknown>();
  const out: Record<string, unknown>[] = [];
  let pending = rows;
  while (pending.length) {
    const next: Record<string, unknown>[] = [];
    for (const r of pending) {
      const ready = selfCols.every((c) => r[c] == null || placed.has(r[c]));
      if (ready) { out.push(r); placed.add(r.id); } else next.push(r);
    }
    if (next.length === pending.length) { out.push(...next); break; } // a cycle: let the database say so
    pending = next;
  }
  return out;
}

export async function exportAll(db: Db): Promise<Backup> {
  const tables: Backup["tables"] = {};
  for (const t of await publicTables(db)) {
    const rows = await db.query<{ r: Record<string, unknown> }>(`select row_to_json(x) as r from "${t}" x`);
    tables[t] = rows.map((r) => r.r);
  }
  const migrations = (await db.query<{ name: string }>("select name from _migrations order by name")).map((r) => r.name);
  return { format: "twistdish-backup", version: 1, created_at: new Date().toISOString(), migrations, tables };
}

export const encodeBackup = (b: Backup) => gzipSync(JSON.stringify(b));
export function decodeBackup(bytes: Uint8Array): Backup {
  const b = JSON.parse(gunzipSync(bytes).toString("utf8")) as Backup;
  // "cocooked-backup" is the format name from before the rename; those files still restore.
  if (b.format !== "twistdish-backup" && b.format !== "cocooked-backup") throw new Error("Not a TwistDish backup file.");
  return b;
}

/** Loads a backup into a database that has the migrations applied and no data. */
export async function restoreAll(db: Db, backup: Backup, log: (s: string) => void = () => {}) {
  const tables = await publicTables(db);
  const fks = await foreignKeys(db);
  const { order, deferred } = insertOrder(tables, fks);
  await db.transaction(async (tx) => {
    for (const t of order) {
      const [{ n }] = await tx.query<{ n: number }>(`select count(*)::int as n from "${t}"`);
      if (n > 0) throw new Error(`Table ${t} already has rows. Restore into an empty database.`);
    }
    for (const t of order) {
      const selfCols = fks.filter((f) => f.table === t && f.references === t).map((f) => f.column);
      const later = deferred.filter((f) => f.table === t).map((f) => f.column);
      const rows = parentsFirst(backup.tables[t] ?? [], selfCols).map((r) =>
        later.length ? { ...r, ...Object.fromEntries(later.map((c) => [c, null])) } : r,
      );
      for (let i = 0; i < rows.length; i += 500) {
        await tx.query(`insert into "${t}" select * from json_populate_recordset(null::"${t}", $1::json)`, [JSON.stringify(rows.slice(i, i + 500))]);
      }
      if (rows.length) log(`${t}: ${rows.length} rows`);
    }
    for (const f of deferred) {
      for (const r of backup.tables[f.table] ?? []) {
        if (r[f.column] != null) await tx.query(`update "${f.table}" set "${f.column}" = $2 where id = $1`, [r.id, r[f.column]]);
      }
    }
  });
}
