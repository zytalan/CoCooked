import { makeBackup } from "@/lib/backup";

// Vercel Cron calls this daily (vercel.json) with "Authorization: Bearer $CRON_SECRET".
// The daily database read also keeps a free Supabase project from pausing for inactivity.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const b = await makeBackup();
  return Response.json({ ok: true, name: b.name, bytes: b.size });
}
