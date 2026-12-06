/** Pure photo checks, shared by the server and unit tests. */

export type PhotoKind = "cook" | "recipe";

/** Raw upload cap. The browser shrinks photos first, so most arrive well under 1 MB. */
export const PHOTO_MAX_BYTES = 8 * 1024 * 1024;

/** Keys look like `cook/2026-12/<uuid>.webp`. Anything else is refused (no `..`, no odd names). */
export function photoKeyOk(key: string) {
  return /^(cook|recipe)\/\d{4}-\d{2}\/[0-9a-f-]{36}\.webp$/.test(key);
}

/** Checks the first bytes so a renamed PDF or script never reaches the image decoder. */
export function checkPhotoBytes(b: Uint8Array): string | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const png = b[0] === 0x89 && ascii(1, 4) === "PNG";
  const webp = ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP";
  const gif = ascii(0, 4) === "GIF8";
  const avifOrHeic = ascii(4, 8) === "ftyp";
  if (jpeg || png || webp || gif || avifOrHeic) return null;
  return "That file isn't a photo. Use a JPEG, PNG or WebP.";
}
