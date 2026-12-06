import { describe, expect, it } from "vitest";
import { checkPhotoBytes, photoKeyOk } from "@/lib/photo-rules";

const bytes = (...xs: (number | string)[]) =>
  new Uint8Array(xs.flatMap((x) => (typeof x === "string" ? [...x].map((c) => c.charCodeAt(0)) : [x])));

describe("photo checks", () => {
  it("accepts common photo formats by their first bytes", () => {
    expect(checkPhotoBytes(bytes(0xff, 0xd8, 0xff, 0xe0))).toBeNull();
    expect(checkPhotoBytes(bytes(0x89, "PNG", 0x0d, 0x0a))).toBeNull();
    expect(checkPhotoBytes(bytes("RIFF", 0, 0, 0, 0, "WEBP"))).toBeNull();
    expect(checkPhotoBytes(bytes(0, 0, 0, 0x18, "ftypheic"))).toBeNull();
  });

  it("refuses anything else, whatever its name", () => {
    expect(checkPhotoBytes(bytes("%PDF-1.7"))).toMatch(/isn't a photo/);
    expect(checkPhotoBytes(bytes("<svg xmlns"))).toMatch(/isn't a photo/);
    expect(checkPhotoBytes(bytes())).toMatch(/isn't a photo/);
  });

  it("only serves keys the app made", () => {
    expect(photoKeyOk("cook/2026-12/0b6c8a52-3f0e-4c55-9d0e-2f7d5a1b9c11.webp")).toBe(true);
    expect(photoKeyOk("recipe/2026-12/0b6c8a52-3f0e-4c55-9d0e-2f7d5a1b9c11.webp")).toBe(true);
    expect(photoKeyOk("../../etc/passwd")).toBe(false);
    expect(photoKeyOk("cook/2026-12/../../secret.webp")).toBe(false);
    expect(photoKeyOk("avatar/2026-12/0b6c8a52-3f0e-4c55-9d0e-2f7d5a1b9c11.webp")).toBe(false);
  });
});
