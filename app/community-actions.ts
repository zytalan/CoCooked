"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { deleteSignIn } from "@/lib/account";
import { deleteAccountData } from "@/lib/account-core";
import { currentUser, requireUser, safeNext, signOutEverywhere } from "@/lib/auth";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db";
import { canPost, REPORT_REASONS } from "@/lib/moderation";
import { deletePhoto } from "@/lib/storage";

export type FormState = { error?: string; ok?: boolean } | null;

const commentForm = z.object({
  recipe_id: z.uuid().optional().or(z.literal("")),
  dish_id: z.uuid().optional().or(z.literal("")),
  parent_id: z.uuid().optional().or(z.literal("")),
  kind: z.enum(["comment", "question"]).default("comment"),
  body: z.string().trim().min(2, "Write a little more").max(2000, "Keep it under 2,000 characters"),
  back: z.string().default("/"),
});

export async function postComment(_: FormState, form: FormData): Promise<FormState> {
  const back = safeNext(form.get("back"));
  const user = await requireUser(back);
  const parsed = commentForm.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const db = await getDb();
  const blocked = await canPost(db, user, "comment");
  if (blocked) return { error: blocked };

  let recipeId = d.recipe_id || null;
  let dishId = d.dish_id || null;
  let kind = d.kind;
  if (d.parent_id) {
    const [parent] = await db.query<{ recipe_id: string | null; dish_id: string | null; parent_id: string | null; status: string }>(
      "select recipe_id, dish_id, parent_id, status from comments where id = $1",
      [d.parent_id],
    );
    if (!parent || parent.parent_id || parent.status !== "visible") return { error: "That comment is gone." };
    recipeId = parent.recipe_id;
    dishId = parent.dish_id;
    kind = "comment";
  }
  if (!recipeId === !dishId) return { error: "Nothing to comment on." };
  if (recipeId) {
    const [r] = await db.query<{ status: string }>("select status from recipes where id = $1", [recipeId]);
    if (r?.status !== "published") return { error: "Recipe not found." };
  }
  await db.query(
    "insert into comments (recipe_id, dish_id, parent_id, user_id, kind, body) values ($1,$2,$3,$4,$5,$6)",
    [recipeId, dishId, d.parent_id || null, user.id, kind, d.body],
  );
  refresh();
  return { ok: true };
}

export async function deleteComment(form: FormData) {
  const back = safeNext(form.get("back"));
  const user = await requireUser(back);
  const id = z.uuid().parse(form.get("id"));
  const db = await getDb();
  await db.query("update comments set status = 'deleted', body = '(deleted)' where id = $1 and user_id = $2", [id, user.id]);
  refresh();
}

const reportForm = z.object({
  target_type: z.enum(["recipe", "cook_log", "comment", "profile"]),
  target_id: z.uuid(),
  reason: z.enum(Object.keys(REPORT_REASONS) as [keyof typeof REPORT_REASONS]),
  details: z.string().trim().max(1000).optional(),
});

export async function reportContent(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/");
  const parsed = reportForm.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Pick a reason." };
  const db = await getDb();
  const blocked = await canPost(db, user, "report");
  if (blocked) return { error: blocked };
  const d = parsed.data;
  await db.query(
    `insert into reports (reporter_id, target_type, target_id, reason, details) values ($1,$2,$3,$4,$5)
     on conflict (reporter_id, target_type, target_id) do update set reason = excluded.reason, details = excluded.details, status = 'open', created_at = now()`,
    [user.id, d.target_type, d.target_id, d.reason, d.details || null],
  );
  return { ok: true };
}

/* ---------- admin ---------- */

async function requireAdmin() {
  const user = await requireUser("/admin");
  if (user.role !== "admin") redirect("/");
  return user;
}

const TARGET_TABLE = { recipe: "recipes", cook_log: "cook_logs", comment: "comments" } as const;
const VISIBLE = { recipe: "published", cook_log: "visible", comment: "visible" } as const;

/** Hide or restore one post; resolves its open reports. */
export async function moderate(form: FormData) {
  const admin = await requireAdmin();
  const type = z.enum(["recipe", "cook_log", "comment"]).parse(form.get("target_type"));
  const id = z.uuid().parse(form.get("target_id"));
  const action = z.enum(["hide", "restore"]).parse(form.get("action"));
  const db = await getDb();
  const status = action === "hide" ? "hidden" : VISIBLE[type];
  await db.query(`update ${TARGET_TABLE[type]} set status = $2 where id = $1`, [id, status]);
  if (action === "hide")
    await db.query(
      "update reports set status = 'actioned', resolved_by = $3, resolved_at = now() where target_type = $1 and target_id = $2 and status = 'open'",
      [type, id, admin.id],
    );
  refresh();
}

export async function dismissReports(form: FormData) {
  const admin = await requireAdmin();
  const type = z.string().parse(form.get("target_type"));
  const id = z.uuid().parse(form.get("target_id"));
  const db = await getDb();
  await db.query(
    "update reports set status = 'dismissed', resolved_by = $3, resolved_at = now() where target_type = $1 and target_id = $2 and status = 'open'",
    [type, id, admin.id],
  );
  refresh();
}

/** Block (optionally hiding everything they posted) or unblock an account. */
export async function setBlocked(form: FormData) {
  const admin = await requireAdmin();
  const id = z.uuid().parse(form.get("profile_id"));
  const block = form.get("block") === "1";
  const hideAll = form.get("hide_all") === "1";
  if (id === admin.id) return;
  const db = await getDb();
  await db.transaction(async (tx) => {
    await tx.query(
      "update profiles set status = $2, blocked_at = case when $2 = 'blocked' then now() else null end where id = $1 and role <> 'admin'",
      [id, block ? "blocked" : "active"],
    );
    if (block && hideAll) {
      await tx.query("update recipes set status = 'hidden' where author_id = $1 and status = 'published'", [id]);
      await tx.query("update cook_logs set status = 'hidden' where user_id = $1", [id]);
      await tx.query("update comments set status = 'hidden' where user_id = $1 and status = 'visible'", [id]);
    }
    if (block)
      await tx.query(
        "update reports set status = 'actioned', resolved_by = $2, resolved_at = now() where target_type = 'profile' and target_id = $1 and status = 'open'",
        [id, admin.id],
      );
  });
  refresh();
}

/* ---------- dish suggestions (roadmap item 10) ---------- */

const dishForm = z.object({
  name: z.string().trim().min(2, "Name the dish").max(80),
  local_name: z.string().trim().max(80).default(""),
  country: z.string().trim().toUpperCase().regex(/^([A-Z]{2})?$/, "Country: two letters, like JP").default(""),
  category: z.enum(config.categories),
  description: z.string().trim().min(10, "Describe it in a sentence").max(400),
});

function slugify(name: string) {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "dish";
}

export async function suggestDish(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/dishes/new");
  const parsed = dishForm.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const db = await getDb();
  const blocked = await canPost(db, user, "dish");
  if (blocked) return { error: blocked };
  const [same] = await db.query<{ slug: string; status: string }>(
    "select slug, status from dishes where lower(name) = lower($1) and status <> 'rejected'",
    [d.name],
  );
  if (same?.status === "active") redirect(`/d/${same.slug}?exists=1`);
  if (same) return { error: "Someone already suggested this dish. It's waiting for approval." };
  const base = slugify(d.name);
  const taken = new Set((await db.query<{ slug: string }>("select slug from dishes where slug like $1", [`${base}%`])).map((r) => r.slug));
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  const status = config.dishSuggestions === "open" || user.role === "admin" ? "active" : "requested";
  await db.query(
    `insert into dishes (slug, name, local_name, country, category, description, status, created_by)
     values ($1,$2,$3,$4,$5,$6,$7,$8)`,
    [slug, d.name, d.local_name || null, d.country || null, d.category, d.description, status, user.id],
  );
  redirect(`/d/${slug}/new`);
}

export async function reviewDish(form: FormData) {
  await requireAdmin();
  const id = z.uuid().parse(form.get("dish_id"));
  const approve = form.get("approve") === "1";
  const db = await getDb();
  await db.query("update dishes set status = $2, reviewed_at = now() where id = $1 and status = 'requested'", [id, approve ? "active" : "rejected"]);
  refresh();
}

/* ---------- feedback (roadmap item 18) ---------- */

export async function sendFeedback(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({
      body: z.string().trim().min(2, "Tell us a little more").max(3000),
      contact: z.string().trim().max(200).default(""),
      page: z.string().trim().max(300).default(""),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const user = await currentUser();
  const db = await getDb();
  if (user) {
    const blocked = await canPost(db, user, "feedback");
    if (blocked) return { error: blocked };
  } else {
    // Signed-out feedback has no per-person limit, so cap it site-wide.
    const [{ n }] = await db.query<{ n: number }>(
      "select count(*)::int as n from feedback where user_id is null and created_at > now() - interval '1 hour'",
    );
    if (n >= 30) return { error: "Lots of feedback right now. Please try again in an hour." };
  }
  const d = parsed.data;
  await db.query("insert into feedback (user_id, page, body, contact) values ($1,$2,$3,$4)", [
    user?.id ?? null, safeNext(d.page), d.body, d.contact || null,
  ]);
  return { ok: true };
}

export async function markFeedbackDone(form: FormData) {
  await requireAdmin();
  const id = z.uuid().parse(form.get("id"));
  const db = await getDb();
  await db.query("update feedback set status = 'done' where id = $1", [id]);
  refresh();
}

export async function backupNow() {
  await requireAdmin();
  const { makeBackup } = await import("@/lib/backup");
  await makeBackup();
  refresh();
}

/* ---------- follows and challenges ---------- */

export async function toggleFollow(form: FormData) {
  const username = z.string().regex(/^[a-z0-9_]{3,24}$/).parse(form.get("username"));
  const user = await requireUser(`/u/${username}`);
  const db = await getDb();
  const [target] = await db.query<{ id: string }>("select id from profiles where username = $1 and status = 'active'", [username]);
  if (!target || target.id === user.id) return;
  const [me] = await db.query<{ status: string }>("select status from profiles where id = $1", [user.id]);
  if (me?.status === "blocked") return;
  const removed = await db.query("delete from follows where follower_id = $1 and followee_id = $2 returning 1", [user.id, target.id]);
  if (!removed.length) {
    const [{ n }] = await db.query<{ n: number }>("select count(*)::int as n from follows where follower_id = $1", [user.id]);
    if (n >= 1000) return;
    await db.query("insert into follows (follower_id, followee_id) values ($1, $2) on conflict do nothing", [user.id, target.id]);
  }
  refresh();
}

const challengeForm = z.object({
  title: z.string().trim().min(3, "Give it a title").max(120),
  description: z.string().trim().max(1000).default(""),
  dish_slug: z.string().min(1, "Pick a dish"),
  starts_on: z.iso.date("Pick a start date"),
  days: z.coerce.number().int().min(1).max(31).default(7),
});

export async function createChallenge(_: unknown, form: FormData) {
  const admin = await requireAdmin();
  const parsed = challengeForm.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  const db = await getDb();
  const [dish] = await db.query<{ id: string }>("select id from dishes where slug = $1 and status = 'active'", [d.dish_slug]);
  if (!dish) return { error: "Dish not found." };
  const start = new Date(`${d.starts_on}T00:00:00Z`);
  const end = new Date(start.getTime() + (d.days - 1) * 86_400_000).toISOString().slice(0, 10);
  const base = `${slugify(d.title).slice(0, 48) || "challenge"}-${d.starts_on.slice(0, 7)}`;
  const taken = new Set((await db.query<{ slug: string }>("select slug from challenges where slug like $1", [`${base}%`])).map((r) => r.slug));
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  await db.query(
    "insert into challenges (slug, title, description, dish_id, starts_on, ends_on, created_by) values ($1,$2,$3,$4,$5,$6,$7)",
    [slug, d.title, d.description, dish.id, d.starts_on, end, admin.id],
  );
  redirect(`/challenges/${slug}`);
}

export async function deleteChallenge(form: FormData) {
  await requireAdmin();
  const id = z.uuid().parse(form.get("id"));
  const db = await getDb();
  await db.query("delete from challenges where id = $1", [id]);
  redirect("/challenges");
}

/* ---------- paste a recipe ---------- */

export type ImportState = { error?: string; recipe?: import("@/lib/recipe-import").ImportedRecipe; n?: number };

export async function importRecipe(prev: ImportState, form: FormData): Promise<ImportState> {
  const user = await requireUser();
  const text = String(form.get("text") ?? "").trim();
  const { IMPORT_MAX_CHARS, parseByRules } = await import("@/lib/recipe-import");
  if (text.length < 20) return { error: "Paste the whole recipe: title, ingredients and steps." };
  if (text.length > IMPORT_MAX_CHARS) return { error: `That's too long. Paste one recipe (under ${IMPORT_MAX_CHARS.toLocaleString()} characters).` };
  const db = await getDb();
  const blocked = await canPost(db, user, "import");
  const { parseWithAi } = await import("@/lib/recipe-import-ai");
  // Over the limit, still parse with the free rules instead of refusing.
  const ai = blocked ? null : await parseWithAi(text);
  await db.query("insert into imports (user_id, used_ai) values ($1, $2)", [user.id, !!ai]);
  const recipe = ai ?? parseByRules(text);
  if (!recipe.ingredients.length && !recipe.steps.length) return { error: "We couldn't find ingredients or steps in that text." };
  return { recipe, n: (prev.n ?? 0) + 1 };
}

/** Delete my account (roadmap item 17). See lib/account-core.ts for what goes and what stays. */
export async function deleteAccount(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser("/account");
  if (user.role === "admin") return { error: "The site owner's account can't be deleted from here." };
  const typed = String(form.get("confirm") ?? "").trim().replace(/^@/, "").toLowerCase();
  if (typed !== user.username) return { error: `Type your username, ${user.username}, to confirm.` };
  const { photoKeys, authUserId } = await deleteAccountData(await getDb(), user.id);
  await Promise.all(photoKeys.map((k) => deletePhoto(k)));
  try {
    await signOutEverywhere();
  } catch {
    // The session is useless now anyway: no profile points at it.
  }
  if (authUserId) await deleteSignIn(authUserId);
  redirect("/goodbye");
}
