import "server-only";
import { isPreviewDeploy } from "./db-core";

/**
 * Removes the Supabase sign-in for a deleted account. Needs the service key.
 * Previews share production's Supabase Auth but not its database, so a
 * deletion on a preview must never touch the real sign-in.
 */
export async function deleteSignIn(authUserId: string): Promise<"deleted" | "skipped" | "failed"> {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (isPreviewDeploy() || !url || !key) return "skipped";
  try {
    const { createClient } = await import("@supabase/supabase-js");
    const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await admin.auth.admin.deleteUser(authUserId);
    if (error) {
      console.error("deleteSignIn failed", error.message);
      return "failed";
    }
    return "deleted";
  } catch (e) {
    console.error("deleteSignIn failed", e);
    return "failed";
  }
}
