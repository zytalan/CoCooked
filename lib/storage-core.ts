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

/** Creates the public bucket if it doesn't exist yet. Safe to run on every deploy. */
export async function ensurePhotoBucket(log: (m: string) => void = () => {}) {
  const s = await storage();
  if (!s) return;
  const { data } = await s.getBucket(BUCKET);
  if (data) return;
  const { error } = await s.createBucket(BUCKET, {
    public: true,
    fileSizeLimit: "3MB",
    allowedMimeTypes: ["image/webp"],
  });
  if (error && !/exists/i.test(error.message)) throw new Error(`Could not create photo bucket: ${error.message}`);
  log(`created storage bucket "${BUCKET}"`);
}
