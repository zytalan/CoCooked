"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { clearSession, requireUser, setSession } from "@/lib/auth";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db";
import { computeDiff, type RecipeDiff } from "@/lib/diff";
import { addCookLog, diffLinesFor, loadAliasIndex, publishRecipe, resolveLines, updateRecipe, type ResolvedLine } from "@/lib/write";

const username = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,24}$/, "3–24 letters, numbers or _");

export async function signIn(_: unknown, form: FormData) {
  const parsed = username.safeParse(form.get("username"));
  if (!parsed.success) return { error: "Enter your username." };
  const db = await getDb();
  const [p] = await db.query<{ id: string }>("select id from profiles where username = $1", [parsed.data]);
  if (!p) return { error: "No cook with that username. New here? You need an invite link." };
  await setSession(p.id);
  redirect("/");
}

export async function joinWithInvite(_: unknown, form: FormData) {
  const schema = z.object({
    code: z.string().min(1),
    username,
    display_name: z.string().trim().min(1, "Add a display name").max(60),
  });
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { code, username: u, display_name } = parsed.data;
  const db = await getDb();
  const result = await db.transaction(async (tx) => {
    const [inv] = await tx.query<{ id: string; max_uses: number | null; uses: number; expires_at: string | null }>(
      "select id, max_uses, uses, expires_at from invites where code = $1 for update",
      [code],
    );
    if (!inv) return { error: "This invite link isn't valid." };
    if (inv.expires_at && new Date(inv.expires_at) < new Date()) return { error: "This invite link has expired." };
    if (inv.max_uses != null && inv.uses >= inv.max_uses) return { error: "This invite link is used up." };
    const [taken] = await tx.query("select 1 from profiles where username = $1", [u]);
    if (taken) return { error: "That username is taken." };
    const [{ id }] = await tx.query<{ id: string }>(
      "insert into profiles (username, display_name, invited_via) values ($1,$2,$3) returning id",
      [u, display_name, inv.id],
    );
    await tx.query("update invites set uses = uses + 1 where id = $1", [inv.id]);
    return { id };
  });
  if ("error" in result) return result;
  await setSession(result.id);
  redirect("/");
}

export async function signOut() {
  await clearSession();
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
  const [r] = await db.query<{ status: string }>("select status from recipes where id = $1", [parsed.data.recipe_id]);
  if (r?.status !== "published") return { error: "Recipe not found." };
  await addCookLog(db, {
    recipeId: parsed.data.recipe_id,
    userId: user.id,
    rating: parsed.data.rating,
    tags,
    changesText: parsed.data.changes_text || null,
    cookedOn: parsed.data.cooked_on || null,
  });
  redirect(`/r/${parsed.data.recipe_id}?logged=1`);
}

const recipeForm = z.object({
  mode: z.enum(["fork", "edit"]),
  source_id: z.uuid(),
  title: z.string().trim().min(3, "Give it a title").max(120),
  summary: z.string().trim().max(500).default(""),
  servings: z.coerce.number().int().min(1).max(100).optional().or(z.literal("")),
  total_minutes: z.coerce.number().int().min(1).max(10000).optional().or(z.literal("")),
  difficulty: z.coerce.number().int().min(1).max(3).optional().or(z.literal("")),
  tags: z.string().default(""),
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

  let parentId: string | null = p.d.source_id;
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
  const [src] = await db.query<{ dish_id: string; author_id: string; status: string }>(
    "select dish_id, author_id, status from recipes where id = $1",
    [d.source_id],
  );
  if (!src || src.status !== "published") return { error: "Recipe not found." };

  const fields = {
    title: d.title,
    summary: d.summary,
    servings: p.num(d.servings),
    totalMinutes: p.num(d.total_minutes),
    difficulty: p.num(d.difficulty),
    steps: p.steps,
    tags: p.tags,
    sourceNote: null,
    lines: p.lines,
  };

  let id = d.source_id;
  if (d.mode === "edit") {
    if (!config.allowRecipeEdits) return { error: "Editing is turned off." };
    if (src.author_id !== user.id) return { error: "Only the author can edit this version. Fork it instead." };
    await updateRecipe(db, d.source_id, fields);
  } else {
    id = await publishRecipe(db, { ...fields, dishId: src.dish_id, parentId: d.source_id, authorId: user.id });
  }
  redirect(`/r/${id}`);
}
