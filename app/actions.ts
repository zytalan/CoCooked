"use server";

import { cookies, headers } from "next/headers";
import { deletePhoto, savePhotoFrom } from "@/lib/storage";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authMode, currentIdentity, currentUser, devAuthAllowed, INVITE_COOKIE, NEXT_COOKIE, requireUser, safeNext, setDevSession, signOutEverywhere } from "@/lib/auth";
import { config } from "@/lib/config";
import { getDb, type Db } from "@/lib/db";
import { computeDiff, type RecipeDiff } from "@/lib/diff";
import { canPost } from "@/lib/moderation";
import { supabaseServer } from "@/lib/supabase";
import { addCookLog, diffLinesFor, loadAliasIndex, publishRecipe, resolveLines, updateRecipe, type ResolvedLine } from "@/lib/write";

const username = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/, "Username: 3–24 letters, numbers or _");

const profileForm = z.object({
  code: z.string().trim().default(""),
  username,
  display_name: z.string().trim().min(1, "Add a display name").max(60),
});

/**
 * Create the profile. With config.inviteOnly the code must be valid; otherwise
 * a valid code is just recorded (who invited whom) and a bad or missing one is ignored.
 */
async function createProfile(db: Db, form: z.infer<typeof profileForm>, authUserId: string | null) {
  return db.transaction(async (tx) => {
    const [found] = form.code
      ? await tx.query<{ id: string; max_uses: number | null; uses: number; expires_at: string | null }>(
          "select id, max_uses, uses, expires_at from invites where code = $1 for update",
          [form.code],
        )
      : [];
    let problem: string | null = null;
    if (!found) problem = form.code ? "That invite code isn't valid." : "Enter your invite code.";
    else if (found.expires_at && new Date(found.expires_at) < new Date()) problem = "This invite has expired.";
    else if (found.max_uses != null && found.uses >= found.max_uses) problem = "This invite is used up.";
    if (problem && config.inviteOnly) return { error: problem };
    const inv = problem ? null : found!;
    const [taken] = await tx.query("select 1 from profiles where username = $1", [form.username]);
    if (taken) return { error: "That username is taken." };
    const [{ id }] = await tx.query<{ id: string }>(
      "insert into profiles (username, display_name, invited_via, auth_user_id) values ($1,$2,$3,$4) returning id",
      [form.username, form.display_name, inv?.id ?? null, authUserId],
    );
    if (inv) await tx.query("update invites set uses = uses + 1 where id = $1", [inv.id]);
    return { id };
  });
}

// ---------- dev sign-in (local only) ----------

export async function signIn(_: unknown, form: FormData) {
  if (!devAuthAllowed()) return { error: "Dev sign-in is off here." };
  const parsed = username.safeParse(form.get("username"));
  if (!parsed.success) return { error: "Enter your username." };
  const db = await getDb();
  const [p] = await db.query<{ id: string }>("select id from profiles where username = $1 and status <> 'deleted'", [parsed.data]);
  if (!p) return { error: "No cook with that username. New here? Create an account below." };
  await setDevSession(p.id);
  redirect(safeNext(form.get("next")));
}

export async function joinWithInvite(_: unknown, form: FormData) {
  if (!devAuthAllowed()) return { error: "Dev sign-in is off here." };
  const parsed = profileForm.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await createProfile(await getDb(), parsed.data, null);
  if ("error" in result) return result;
  await setDevSession(result.id!);
  redirect("/");
}

// ---------- Supabase Auth ----------

async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return h.get("origin") ?? `${proto}://${host}`;
}

/**
 * Where to go after sign-in is kept in a cookie rather than the callback URL,
 * so the callback URL stays exactly what's allow-listed in Supabase.
 */
async function callbackUrl(form: FormData) {
  (await cookies()).set(NEXT_COOKIE, safeNext(form.get("next")), { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 });
  return `${await siteOrigin()}/auth/callback`;
}

async function rememberInvite(form: FormData) {
  const code = String(form.get("invite") ?? "").trim();
  if (code)
    (await cookies()).set(INVITE_COOKIE, code, { httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 * 60 * 24 });
}

export type EmailAuthState = { error?: string; sentTo?: string; confirm?: boolean };

/** Supabase error codes → what to tell people. */
function authErrorText(error: { code?: string; message: string }) {
  switch (error.code) {
    case "invalid_credentials":
      return "Wrong email or password. Signed up with an email link? Use \u201cEmail me a sign-in link\u201d below once, then set a password on your Account page.";
    case "email_not_confirmed":
      return "Confirm your email first: open the link we sent you.";
    case "over_email_send_rate_limit":
      return "Too many emails sent just now. Try again in a little while, or sign in with your password.";
    case "user_already_exists":
    case "email_exists":
      return "There's already an account with this email. Sign in instead.";
    default:
      return error.message;
  }
}

const emailField = z.email("Enter a valid email address.");

/** Email + password: the sign-in that doesn't send an email every time. */
export async function passwordAuth(_: unknown, form: FormData): Promise<EmailAuthState> {
  if (authMode() !== "supabase") return { error: "Email sign-in isn't configured." };
  const signUp = form.get("intent") === "signup";
  const parsed = z
    .object({
      email: emailField,
      password: signUp
        ? z.string().min(8, "Pick a password of at least 8 characters.").max(72)
        : z.string().min(1, "Enter your password."),
    })
    .safeParse({ email: String(form.get("email") ?? "").trim().toLowerCase(), password: String(form.get("password") ?? "") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (signUp && form.get("password_again") !== parsed.data.password) return { error: "The two passwords don't match." };
  await rememberInvite(form);
  const supabase = await supabaseServer();
  if (signUp) {
    const { data, error } = await supabase.auth.signUp({ ...parsed.data, options: { emailRedirectTo: await callbackUrl(form) } });
    if (error) return { error: authErrorText(error) };
    // Supabase answers a sign-up for an existing email with an empty user, not an error.
    if (data.user && data.user.identities?.length === 0) return { error: authErrorText({ code: "user_already_exists", message: "" }) };
    if (!data.session) return { sentTo: parsed.data.email, confirm: true };
  } else {
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error) return { error: authErrorText(error) };
  }
  // /signin sends people on: to `next`, or to /welcome to pick a username first.
  redirect(`/signin?next=${encodeURIComponent(safeNext(form.get("next")))}`);
}

/** Account page: set or change the password (people who joined by email link have none). */
export async function setPassword(_: unknown, form: FormData): Promise<{ error?: string; ok?: boolean }> {
  await requireUser("/account");
  if (authMode() !== "supabase") return { error: "Passwords are only used on the live site." };
  const password = String(form.get("password") ?? "");
  if (password.length < 8) return { error: "Pick a password of at least 8 characters." };
  if (password.length > 72) return { error: "That password is too long (72 characters at most)." };
  if (password !== form.get("password_again")) return { error: "The two passwords don't match." };
  const { error } = await (await supabaseServer()).auth.updateUser({ password });
  if (error) return { error: error.code === "same_password" ? "That's already your password." : authErrorText(error) };
  return { ok: true };
}

export async function sendMagicLink(_: unknown, form: FormData): Promise<EmailAuthState> {
  if (authMode() !== "supabase") return { error: "Email sign-in isn't configured." };
  const email = emailField.safeParse(String(form.get("email") ?? "").trim().toLowerCase());
  if (!email.success) return { error: email.error.issues[0].message };
  await rememberInvite(form);
  const supabase = await supabaseServer();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: { emailRedirectTo: await callbackUrl(form) },
  });
  if (error) return { error: authErrorText(error) };
  return { sentTo: email.data };
}

export async function signInWithGoogle(form: FormData) {
  if (authMode() !== "supabase") return;
  await rememberInvite(form);
  const supabase = await supabaseServer();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: await callbackUrl(form) },
  });
  if (error || !data.url) redirect("/?error=google");
  redirect(data.url);
}

/** After the first Supabase sign-in: name + username (+ invite code if required) → TwistDish profile. */
export async function completeProfile(_: unknown, form: FormData) {
  const identity = await currentIdentity();
  if (!identity) redirect("/");
  if (await currentUser()) redirect("/");
  const parsed = profileForm.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const result = await createProfile(await getDb(), parsed.data, identity.authUserId);
  if ("error" in result) return result;
  (await cookies()).delete(INVITE_COOKIE);
  redirect("/");
}

export async function signOut() {
  await signOutEverywhere();
  redirect("/");
}

export async function logCook(_: unknown, form: FormData) {
  const user = await requireUser();
  const schema = z.object({
    recipe_id: z.uuid(),
    rating: z.coerce.number().int().min(1, "Pick a rating").max(5),
    changes_text: z.string().trim().max(2000).optional(),
    cooked_on: z.iso.date().optional().or(z.literal("")),
  });
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const tags = form.getAll("tags").map(String).filter((t) => (config.cookLogTags as readonly string[]).includes(t));
  const db = await getDb();
  const blocked = await canPost(db, user, "cook_log");
  if (blocked) return { error: blocked };
  const [r] = await db.query<{ status: string }>("select status from recipes where id = $1", [parsed.data.recipe_id]);
  if (r?.status !== "published") return { error: "Recipe not found." };
  const photo = await savePhotoFrom(form, "photo", "cook");
  if ("error" in photo) return { error: photo.error };
  await addCookLog(db, {
    recipeId: parsed.data.recipe_id,
    userId: user.id,
    rating: parsed.data.rating,
    tags,
    changesText: parsed.data.changes_text || null,
    cookedOn: parsed.data.cooked_on || null,
    photoPath: photo.key,
  });
  redirect(`/r/${parsed.data.recipe_id}?logged=1`);
}

const recipeForm = z.object({
  mode: z.enum(["fork", "edit", "new"]),
  source_id: z.uuid(),
  title: z.string().trim().min(3, "Give it a title").max(120),
  summary: z.string().trim().max(500).default(""),
  servings: z.coerce.number().int().min(1).max(100).optional().or(z.literal("")),
  total_minutes: z.coerce.number().int().min(1).max(10000).optional().or(z.literal("")),
  difficulty: z.coerce.number().int().min(1).max(3).optional().or(z.literal("")),
  tags: z.string().default(""),
  source_note: z.string().trim().max(300).default(""),
  ingredients: z.string().trim().min(1, "Add at least one ingredient"),
  steps: z.string().trim().min(1, "Add at least one step"),
});

export type EditorState = {
  error?: string;
  preview?: {
    lines: (ResolvedLine & { name: string | null })[];
    diff: RecipeDiff | null;
  };
};

async function parseRecipeForm(form: FormData) {
  const parsed = recipeForm.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message } as const;
  const d = parsed.data;
  const db = await getDb();
  const lines = resolveLines(d.ingredients, await loadAliasIndex(db));
  return {
    d,
    db,
    lines,
    steps: d.steps.split("\n").map((s) => s.trim()).filter(Boolean),
    tags: d.tags.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 12),
    num: (v: number | "" | undefined) => (v === "" || v == null ? null : v),
  } as const;
}

/** Preview: parse ingredient lines, show matches and the diff against the parent, without saving. */
export async function previewRecipe(_: EditorState, form: FormData): Promise<EditorState> {
  await requireUser();
  const p = await parseRecipeForm(form);
  if ("error" in p) return { error: p.error };
  const names = await p.db.query<{ id: string; name: string }>("select id, name from ingredients");
  const nameOf = new Map(names.map((n) => [n.id, n.name]));
  const lines = p.lines.map((l) => ({ ...l, name: l.ingredientId ? nameOf.get(l.ingredientId) ?? null : null }));

  let parentId: string | null = p.d.mode === "new" ? null : p.d.source_id;
  if (p.d.mode === "edit") {
    const [r] = await p.db.query<{ parent_id: string | null }>("select parent_id from recipes where id = $1", [p.d.source_id]);
    parentId = r?.parent_id ?? null;
  }
  let diff: RecipeDiff | null = null;
  if (parentId) {
    diff = computeDiff(
      await diffLinesFor(p.db, parentId),
      lines.map((l) => ({ ingredientId: l.ingredientId, name: l.name ?? l.ingredientText, quantity: l.quantity, unit: l.unit, isOptional: l.isOptional })),
    );
  }
  return { preview: { lines, diff } };
}

export async function saveRecipe(_: EditorState, form: FormData): Promise<EditorState> {
  const user = await requireUser();
  const p = await parseRecipeForm(form);
  if ("error" in p) return { error: p.error };
  const { d, db } = p;
  const blocked = await canPost(db, user, "recipe");
  if (blocked) return { error: blocked };
  const photo = await savePhotoFrom(form, "photo", "recipe");
  if ("error" in photo) return { error: photo.error };
  const fieldsBase = {
    title: d.title,
    summary: d.summary,
    servings: p.num(d.servings),
    totalMinutes: p.num(d.total_minutes),
    difficulty: p.num(d.difficulty),
    steps: p.steps,
    tags: p.tags,
    sourceNote: d.source_note || null,
    lines: p.lines,
  };
  if (d.mode === "new") {
    // A first-generation version of a dish (no parent): family recipes don't start as forks.
    const [dish] = await db.query<{ status: string; created_by: string | null }>("select status, created_by from dishes where id = $1", [d.source_id]);
    const mayPost = dish && (dish.status === "active" || (dish.status === "requested" && (dish.created_by === user.id || user.role === "admin")));
    if (!mayPost) { await deletePhoto(photo.key); return { error: "Dish not found." }; }
    const id = await publishRecipe(db, { ...fieldsBase, photoPath: photo.key, dishId: d.source_id, parentId: null, authorId: user.id });
    redirect(`/r/${id}`);
  }
  const [src] = await db.query<{ dish_id: string; author_id: string; status: string; photo_path: string | null }>(
    "select dish_id, author_id, status, photo_path from recipes where id = $1",
    [d.source_id],
  );
  if (!src || src.status !== "published") { await deletePhoto(photo.key); return { error: "Recipe not found." }; }

  const fields = fieldsBase;

  let id = d.source_id;
  if (d.mode === "edit") {
    if (!config.allowRecipeEdits) { await deletePhoto(photo.key); return { error: "Editing is turned off." }; }
    if (src.author_id !== user.id) { await deletePhoto(photo.key); return { error: "Only the author can edit this version. Twist it instead." }; }
    const removing = form.get("remove_photo") === "on";
    const photoPath = photo.key ?? (removing ? null : undefined);
    await updateRecipe(db, d.source_id, { ...fields, photoPath });
    if (photoPath !== undefined && src.photo_path) await deletePhoto(src.photo_path);
  } else {
    // A fork starts without a photo: the parent's photo shows someone else's cook.
    id = await publishRecipe(db, { ...fields, photoPath: photo.key, dishId: src.dish_id, parentId: d.source_id, authorId: user.id });
  }
  redirect(`/r/${id}`);
}
