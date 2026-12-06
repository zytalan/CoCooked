/**
 * Who may post, and how often (roadmap items 4 and 5). Sign-up is open, so
 * every write goes through canPost(): blocked accounts can't post, and
 * everyone has hourly and daily limits generous enough for real cooks.
 */
import type { Db } from "./db-core";

export type PostKind = "recipe" | "cook_log" | "comment" | "report" | "dish" | "feedback" | "import";

export const LIMITS: Record<PostKind, { perHour: number; perDay: number }> = {
  recipe: { perHour: 10, perDay: 30 },
  cook_log: { perHour: 10, perDay: 40 },
  comment: { perHour: 30, perDay: 150 },
  report: { perHour: 20, perDay: 50 },
  dish: { perHour: 3, perDay: 5 },
  feedback: { perHour: 10, perDay: 30 },
  import: { perHour: 15, perDay: 40 },
};

const TABLE: Record<PostKind, { table: string; user: string }> = {
  recipe: { table: "recipes", user: "author_id" },
  cook_log: { table: "cook_logs", user: "user_id" },
  comment: { table: "comments", user: "user_id" },
  report: { table: "reports", user: "reporter_id" },
  dish: { table: "dishes", user: "created_by" },
  feedback: { table: "feedback", user: "user_id" },
  import: { table: "imports", user: "user_id" },
};

/** null = OK, otherwise a message for the person. Admins are never limited. */
export async function canPost(db: Db, user: { id: string; role: string }, kind: PostKind): Promise<string | null> {
  const [p] = await db.query<{ status: string }>("select status from profiles where id = $1", [user.id]);
  if (p?.status === "blocked") return "Your account can't post right now. If you think this is a mistake, use the feedback link.";
  if (user.role === "admin") return null;
  const { table, user: col } = TABLE[kind];
  const [c] = await db.query<{ hour: number; day: number }>(
    `select count(*) filter (where created_at > now() - interval '1 hour')::int as hour,
            count(*)::int as day
       from ${table} where ${col} = $1 and created_at > now() - interval '1 day'`,
    [user.id],
  );
  const lim = LIMITS[kind];
  if (c.hour >= lim.perHour) return "You're posting very fast. Take a break and try again in an hour.";
  if (c.day >= lim.perDay) return "That's the daily limit for now. Try again tomorrow.";
  return null;
}

export const REPORT_REASONS = {
  unsafe: "Unsafe food advice",
  wrong: "Wrong safety label or ingredient",
  spam: "Spam or advertising",
  abuse: "Rude or abusive",
  copyright: "Copied without permission",
  other: "Something else",
} as const;

export type ReportTarget = "recipe" | "cook_log" | "comment" | "profile";
