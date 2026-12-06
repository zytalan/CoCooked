import { isPreviewDeploy } from "./db-core";

/** Shared by the app (lib/storage.ts) and `npm run db:setup`, so no "server-only" here. */

export const BUCKET = "photos";

/** Supabase Storage is used only on the production database; previews and local dev keep photos on disk. */
export function supabaseCreds() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!url || !key || isPreviewDeploy() || process.env.PHOTO_STORAGE === "local") return null;
  return { url: url.replace(/\/$/, ""), key };
}

export async function storage() {
  const creds = supabaseCreds();
  if (!creds) return null;
  const { createClient } = await import("@supabase/supabase-js");
  return createClient(creds.url, creds.key, { auth: { persistSession: false, autoRefreshToken: false } }).storage;
}

export const BACKUP_BUCKET = "backups";

async function ensureBucket(name: string, opts: { public: boolean; fileSizeLimit: string; allowedMimeTypes?: string[] }, log: (m: string) => void) {
  const s = await storage();
  if (!s) return;
  const { data } = await s.getBucket(name);
  if (data) {
    if (data.public !== opts.public) throw new Error(`Bucket "${name}" should be ${opts.public ? "public" : "private"}; change it in Supabase → Storage.`);
    return;
  }
  const { error } = await s.createBucket(name, opts);
  if (error && !/exists/i.test(error.message)) throw new Error(`Could not create bucket "${name}": ${error.message}`);
  log(`created storage bucket "${name}"`);
}

/** Creates the public photo bucket and the private backup bucket if missing. Safe to run on every deploy. */
export async function ensureBuckets(log: (m: string) => void = () => {}) {
  await ensureBucket(BUCKET, { public: true, fileSizeLimit: "3MB", allowedMimeTypes: ["image/webp"] }, log);
  await ensureBucket(BACKUP_BUCKET, { public: false, fileSizeLimit: "50MB" }, log);
}
