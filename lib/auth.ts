/**
 * Sign-in. Two modes:
 * - Supabase Auth (production): email + password or email magic link, optional Google. Used when
 *   NEXT_PUBLIC_SUPABASE_URL and a publishable/anon key are set.
 * - Dev sign-in (local only): username, HMAC-signed cookie.
 *   Refused on Vercel unless ALLOW_DEV_AUTH=1.
 * Either way, cooking and forking need a TwistDish profile. Creating one needs
 * an invite code only when config.inviteOnly is on (D5).
 */
import "server-only";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "./db";
import { supabaseEnv, supabaseServer } from "./supabase";

export type AuthMode = "supabase" | "dev";
export const authMode = (): AuthMode => (supabaseEnv() ? "supabase" : "dev");

export type CurrentUser = { id: string; username: string; display_name: string; role: string };
export type Identity = { authUserId: string; email: string | null };

const PROFILE_COLS = "id, username, display_name, role";

// ---------- dev mode ----------
const DEV_COOKIE = "cc_session";
const secret = () => process.env.SESSION_SECRET ?? "dev-only-secret-change-me";
const sign = (v: string) => crypto.createHmac("sha256", secret()).update(v).digest("base64url");

export function devAuthAllowed() {
  return authMode() === "dev" && (!process.env.VERCEL || process.env.ALLOW_DEV_AUTH === "1");
}

export async function setDevSession(profileId: string) {
  if (!devAuthAllowed()) throw new Error("Dev sign-in is disabled here.");
  (await cookies()).set(DEV_COOKIE, `${profileId}.${sign(profileId)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

async function devUser(): Promise<CurrentUser | null> {
  const raw = (await cookies()).get(DEV_COOKIE)?.value;
  if (!raw || !devAuthAllowed()) return null;
  const [id, mac] = raw.split(".");
  const expected = sign(id);
  if (!mac || mac.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(mac), Buffer.from(expected)))
    return null;
  const db = await getDb();
  const [u] = await db.query<CurrentUser>(`select ${PROFILE_COLS} from profiles where id = $1 and status <> 'deleted'`, [id]);
  return u ?? null;
}

// ---------- supabase mode ----------
/** The signed-in Supabase account, whether or not it has a TwistDish profile yet. */
export async function currentIdentity(): Promise<Identity | null> {
  if (authMode() !== "supabase") return null;
  const supabase = await supabaseServer();
  const { data } = await supabase.auth.getClaims();
  const c = data?.claims;
  if (!c?.sub) return null;
  return { authUserId: c.sub, email: typeof c.email === "string" ? c.email.toLowerCase() : null };
}

/**
 * The seed creates the site owner's profile (username "alan") before anyone
 * can sign in. The first sign-in with ADMIN_EMAIL claims it.
 */
async function claimOwnerProfile(identity: Identity): Promise<CurrentUser | null> {
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!admin || identity.email !== admin) return null;
  // Password sign-ups can carry an email nobody has proven they own.
  const { data } = await (await supabaseServer()).auth.getUser();
  if (!data.user?.email_confirmed_at) return null;
  const db = await getDb();
  const [u] = await db.query<CurrentUser>(
    `update profiles set auth_user_id = $1
      where id = (select id from profiles where role = 'admin' and auth_user_id is null order by created_at limit 1)
      returning ${PROFILE_COLS}`,
    [identity.authUserId],
  );
  return u ?? null;
}

export async function currentUser(): Promise<CurrentUser | null> {
  if (authMode() === "dev") return devUser();
  const identity = await currentIdentity();
  if (!identity) return null;
  const db = await getDb();
  const [u] = await db.query<CurrentUser>(`select ${PROFILE_COLS} from profiles where auth_user_id = $1`, [identity.authUserId]);
  return u ?? (await claimOwnerProfile(identity));
}

/** Only same-site paths, so ?next= can't send people to another site. */
export function safeNext(next: unknown): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}

/**
 * For pages and actions that need an account. Browsing doesn't (public
 * reading, see config.publicBrowsing); cooking, forking and editing do.
 */
export async function requireUser(next = "/"): Promise<CurrentUser> {
  const u = await currentUser();
  if (u) return u;
  if (await currentIdentity()) redirect("/welcome");
  redirect(`/signin?next=${encodeURIComponent(safeNext(next))}`);
}

export async function signOutEverywhere() {
  (await cookies()).delete(DEV_COOKIE);
  if (authMode() === "supabase") await (await supabaseServer()).auth.signOut();
}

/** Invite code remembered between /join/[code] and finishing sign-up on /welcome. */
export const INVITE_COOKIE = "cc_invite";
/** Page to return to after Supabase sign-in. */
export const NEXT_COOKIE = "cc_next";
