"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser, safeNext } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { canPost, REPORT_REASONS } from "@/lib/moderation";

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
