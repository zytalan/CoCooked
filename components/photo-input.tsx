"use client";

import { useEffect, useState } from "react";

const MAX_SIDE = 1600;

/** Shrinks a big phone photo in the browser so uploads stay small on mobile data. */
async function shrink(file: File): Promise<File | null> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 1_000_000) return null;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
    return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : null;
  } catch {
    return null; // The browser can't decode it (e.g. HEIC outside Safari): send as is, the server decides.
  }
}

export function PhotoInput({ id, label, hint, current }: { id: string; label: string; hint?: string; current?: string | null }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [remove, setRemove] = useState(false);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return setPreview(null);
    setBusy(true);
    const small = await shrink(file);
    if (small) {
      const dt = new DataTransfer();
      dt.items.add(small);
      input.files = dt.files;
    }
    setPreview(URL.createObjectURL(input.files![0]));
    setBusy(false);
  }

  const shown = preview ?? (remove ? null : current ?? null);
  return (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      {shown && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={shown} alt="" className="mb-2 aspect-[4/3] w-full max-w-xs rounded-md object-cover" />
      )}
      <input id={id} name="photo" type="file" accept="image/*" onChange={onChange} className="input file:mr-3 file:rounded file:border-0 file:bg-accent/10 file:px-2 file:py-1" />
      {busy && <p className="mt-1 text-xs text-muted">Shrinking photo…</p>}
      {current && !preview && (
        <label className="mt-1 flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" name="remove_photo" checked={remove} onChange={(e) => setRemove(e.target.checked)} /> Remove current photo
        </label>
      )}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
