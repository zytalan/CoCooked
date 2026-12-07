import { exportAccountData } from "@/lib/account-core";
import { currentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";

/** "Download your data": everything the signed-in person wrote, as JSON. */
export async function GET() {
  const user = await currentUser();
  if (!user) return new Response("Sign in first.", { status: 401 });
  const data = await exportAccountData(await getDb(), user.id);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="twistdish-${user.username}.json"`,
      "cache-control": "private, no-store",
    },
  });
}
