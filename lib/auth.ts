/**
 * DEV SIGN-IN — placeholder until Supabase Auth (magic link + Google, spec F1).
 * Sign-up needs an invite code (D5); sign-in is by username only, with an
 * HMAC-signed cookie. Refuses to run on Vercel unless ALLOW_DEV_AUTH=1, so a
 * deploy can't silently ship username-only login.
 */
import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";

const COOKIE = "cc_session";
const secret = () => process.env.SESSION_SECRET ?? "dev-only-secret-change-me";

export function devAuthAllowed() {
  return !process.env.VERCEL || process.env.ALLOW_DEV_AUTH === "1";
}

const sign = (v: string) => crypto.createHmac("sha256", secret()).update(v).digest("base64url");

export async function setSession(profileId: string) {
  if (!devAuthAllowed()) throw new Error("Dev sign-in is disabled in this deployment.");
  (await cookies()).set(COOKIE, `${profileId}.${sign(profileId)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export type CurrentUser = { id: string; username: string; display_name: string; role: string };

export async function currentUser(): Promise<CurrentUser | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw || !devAuthAllowed()) return null;
  const [id, mac] = raw.split(".");
  const expected = sign(id);
  if (!mac || mac.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected)))
    return null;
  const db = await getDb();
  const [u] = await db.query<CurrentUser>("select id, username, display_name, role from profiles where id = $1", [id]);
  return u ?? null;
}

export async function requireUser(): Promise<CurrentUser> {
  const u = await currentUser();
  if (!u) redirect("/");
  return u;
}
