import { readLocalPhoto } from "@/lib/storage";

// Serves photos stored on disk (local dev, tests, PR previews). Production photos come
// straight from Supabase Storage, so this route only ever finds local files.
export async function GET(_req: Request, ctx: RouteContext<"/media/[...path]">) {
  const { path } = await ctx.params;
  const bytes = await readLocalPhoto(path.join("/"));
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": "image/webp",
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
