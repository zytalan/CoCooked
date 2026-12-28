import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { BUCKET, storage, supabaseCreds } from "./storage-core";
import { checkPhotoBytes, photoKeyOk, PHOTO_MAX_BYTES, type PhotoKind } from "./photo-rules";

/**
 * Photos for cook logs and recipes.
 *
 * Production: Supabase Storage, public bucket "photos" (created by `npm run db:setup`).
 * Local dev, tests and PR previews: files on disk, served by app/media/[...path]/route.ts.
 *
 * Every upload is re-encoded on the server (sharp): rotated upright, shrunk to at most
 * 1600px, saved as WebP. Re-encoding drops EXIF, so a phone's GPS position never ships.
 */

function localDir() {
  return process.env.UPLOAD_DIR ?? (process.env.VERCEL ? "/tmp/twistdish-uploads" : path.join(process.cwd(), ".data", "uploads"));
}

export function localPhotoPath(key: string) {
  if (!photoKeyOk(key)) return null;
  return path.join(localDir(), ...key.split("/"));
}

/** Public URL for a stored photo key. Absolute paths and URLs (seed hero photos) pass through. */
export function photoUrl(key: string | null | undefined): string | null {
  if (!key) return null;
  if (key.startsWith("/") || /^https?:\/\//.test(key)) return key;
  const creds = supabaseCreds();
  return creds ? `${creds.url}/storage/v1/object/public/${BUCKET}/${key}` : `/media/${key}`;
}

/** Shrinks and re-encodes an uploaded image. Returns the bytes to store, or a message for the cook. */
export async function processPhoto(file: File): Promise<{ bytes: Buffer } | { error: string }> {
  if (file.size > PHOTO_MAX_BYTES) return { error: "That photo is too big. Try one under 8 MB." };
  const raw = Buffer.from(await file.arrayBuffer());
  const bad = checkPhotoBytes(raw);
  if (bad) return { error: bad };
  const { default: sharp } = await import("sharp");
  try {
    const bytes = await sharp(raw, { limitInputPixels: 50_000_000 })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    return { bytes };
  } catch {
    return { error: "We couldn't read that photo. Try a JPEG or PNG." };
  }
}

/** Stores processed bytes and returns the key to save in the database. */
export async function storePhoto(kind: PhotoKind, bytes: Buffer): Promise<string> {
  const key = `${kind}/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.webp`;
  const s = await storage();
  if (s) {
    const { error } = await s.from(BUCKET).upload(key, bytes, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
    if (error) throw new Error(`Photo upload failed: ${error.message}`);
  } else {
    const file = localPhotoPath(key)!;
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, bytes);
  }
  return key;
}

/** Process + store in one go. `null` file or empty input means "no photo". */
export async function savePhotoFrom(form: FormData, field: string, kind: PhotoKind) {
  const f = form.get(field);
  if (!(f instanceof File) || f.size === 0) return { key: null } as const;
  const p = await processPhoto(f);
  if ("error" in p) return p;
  return { key: await storePhoto(kind, p.bytes) } as const;
}

export async function deletePhoto(key: string | null | undefined) {
  if (!key || !photoKeyOk(key)) return;
  try {
    const s = await storage();
    if (s) await s.from(BUCKET).remove([key]);
    else await unlink(localPhotoPath(key)!);
  } catch {
    // A missing file is fine: the row no longer points at it.
  }
}

export async function readLocalPhoto(key: string) {
  const file = localPhotoPath(key);
  if (!file) return null;
  try {
    return await readFile(file);
  } catch {
    return null;
  }
}
