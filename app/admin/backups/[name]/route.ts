import { currentUser } from "@/lib/auth";
import { readBackupFile } from "@/lib/backup";

// Admin-only download of one snapshot, so a copy can be kept off Supabase too.
export async function GET(_req: Request, ctx: RouteContext<"/admin/backups/[name]">) {
  const user = await currentUser();
  if (user?.role !== "admin") return new Response("Not found", { status: 404 });
  const { name } = await ctx.params;
  const bytes = await readBackupFile(name);
  if (!bytes) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "content-type": "application/gzip",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "private, no-store",
    },
  });
}
