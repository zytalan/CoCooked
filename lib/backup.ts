import "server-only";
import { mkdir, readdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { encodeBackup, exportAll } from "./backup-core";
import { getDb } from "./db";
import { BACKUP_BUCKET, storage } from "./storage-core";

/**
 * Daily snapshots of the whole database (roadmap item 6: Supabase's free plan has no backups).
 * Production: private Supabase Storage bucket "backups" (service key only, never public).
 * Local dev and previews: .data/backups or /tmp. Keeps the newest KEEP files.
 */

export const KEEP = 14;
// Files made before the rename start with "cocooked-"; they are still listed and restorable.
const NAME = /^(?:twistdish|cocooked)-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}Z\.json\.gz$/;

export const backupNameOk = (name: string) => NAME.test(name);

/** The timestamp part of a backup name, so old and new prefixes sort together by date. */
const stamp = (name: string) => name.replace(/^(?:twistdish|cocooked)-/, "");

function localDir() {
  return process.env.BACKUP_DIR ?? (process.env.VERCEL ? "/tmp/twistdish-backups" : path.join(process.cwd(), ".data", "backups"));
}

export type BackupInfo = { name: string; size: number; created_at: string };

export async function listBackups(): Promise<BackupInfo[]> {
  const s = await storage();
  let items: BackupInfo[];
  if (s) {
    const { data, error } = await s.from(BACKUP_BUCKET).list("", { limit: 100, sortBy: { column: "name", order: "desc" } });
    if (error) throw new Error(error.message);
    items = (data ?? []).map((o) => ({ name: o.name, size: Number(o.metadata?.size ?? 0), created_at: o.created_at ?? "" }));
  } else {
    const names = await readdir(localDir()).catch(() => [] as string[]);
    items = await Promise.all(
      names.map(async (name) => {
        const st = await stat(path.join(localDir(), name));
        return { name, size: st.size, created_at: st.mtime.toISOString() };
      }),
    );
  }
  return items.filter((b) => backupNameOk(b.name)).sort((a, b) => stamp(b.name).localeCompare(stamp(a.name)));
}

export async function readBackupFile(name: string): Promise<Buffer | null> {
  if (!backupNameOk(name)) return null;
  const s = await storage();
  if (s) {
    const { data } = await s.from(BACKUP_BUCKET).download(name);
    return data ? Buffer.from(await data.arrayBuffer()) : null;
  }
  return readFile(path.join(localDir(), name)).catch(() => null);
}

/** Takes a snapshot, stores it, and deletes all but the newest KEEP. */
export async function makeBackup(): Promise<BackupInfo> {
  const db = await getDb();
  const backup = await exportAll(db);
  const bytes = encodeBackup(backup);
  const name = `twistdish-${backup.created_at.slice(0, 19).replace(/:/g, "-")}Z.json.gz`;
  const s = await storage();
  if (s) {
    const { error } = await s.from(BACKUP_BUCKET).upload(name, bytes, { contentType: "application/gzip", upsert: true });
    if (error) throw new Error(`Backup upload failed: ${error.message}`);
  } else {
    await mkdir(localDir(), { recursive: true });
    await writeFile(path.join(localDir(), name), bytes);
  }
  const old = (await listBackups()).slice(KEEP).map((b) => b.name);
  if (old.length) {
    if (s) await s.from(BACKUP_BUCKET).remove(old);
    else await Promise.all(old.map((n) => unlink(path.join(localDir(), n)).catch(() => {})));
  }
  return { name, size: bytes.length, created_at: backup.created_at };
}
