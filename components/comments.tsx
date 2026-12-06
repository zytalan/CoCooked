import Link from "next/link";
import { deleteComment } from "@/app/community-actions";
import { CommentForm } from "@/components/comment-form";
import { UserLink } from "@/components/ui";
import type { CurrentUser } from "@/lib/auth";
import { getComments, type CommentRow } from "@/lib/queries";

function when(iso: string) {
  return new Date(iso).toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" });
}

function One({ c, user, back, cookedLabel }: { c: CommentRow; user: CurrentUser | null; back: string; cookedLabel: string }) {
  if (c.status === "deleted") return <p className="text-sm italic text-muted">Deleted comment</p>;
  return (
    <div className="flex flex-col gap-1" id={`c-${c.id}`}>
      <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <UserLink username={c.username} name={c.display_name} />
        {c.cooked && <span className="rounded-full bg-good/15 px-2 py-0.5 text-good">✓ {cookedLabel}</span>}
        {c.kind === "question" && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-accent">Question</span>}
        <span>{when(c.created_at)}</span>
      </p>
      <p className="whitespace-pre-line text-sm">{c.body}</p>
      <div className="flex gap-3 text-xs text-muted">
        {user?.id === c.user_id ? (
          <form action={deleteComment}>
            <input type="hidden" name="id" value={c.id} />
            <input type="hidden" name="back" value={back} />
            <button className="hover:text-accent">Delete</button>
          </form>
        ) : (
          <Link href={`/report/comment/${c.id}`} className="hover:text-accent">Report</Link>
        )}
      </div>
    </div>
  );
}

export async function Comments({
  target, user, back, title = "Questions and comments", cookedLabel = "cooked this",
}: {
  target: { recipeId: string } | { dishId: string };
  user: CurrentUser | null;
  back: string;
  title?: string;
  cookedLabel?: string;
}) {
  const threads = await getComments(target);
  const formTarget = "recipeId" in target ? { recipeId: target.recipeId } : { dishId: target.dishId };
  return (
    <section className="flex flex-col gap-3" id={"recipeId" in target ? "comments" : "discussion"}>
      <h2 className="text-lg font-medium">{title}{threads.length > 0 && <span className="ml-2 text-sm font-normal text-muted">{threads.length}</span>}</h2>
      {user ? (
        <CommentForm target={formTarget} back={back} />
      ) : (
        <p className="text-sm text-muted">
          <Link href={`/signin?next=${encodeURIComponent(back)}`} className="link">Sign in</Link> to ask a question or leave a tip.
        </p>
      )}
      {threads.length === 0 && <p className="text-sm text-muted">No questions yet.</p>}
      <ul className="flex flex-col gap-3">
        {threads.map((t) => (
          <li key={t.id} className="card flex flex-col gap-3">
            <One c={t} user={user} back={back} cookedLabel={cookedLabel} />
            {t.kind === "question" && t.replies.length === 0 && <p className="text-xs text-muted">No answer yet. Cooked this? Help out.</p>}
            {t.replies.length > 0 && (
              <ul className="flex flex-col gap-3 border-l-2 border-line pl-4">
                {t.replies.map((r) => (
                  <li key={r.id}><One c={r} user={user} back={back} cookedLabel={cookedLabel} /></li>
                ))}
              </ul>
            )}
            {user && t.status !== "deleted" && (
              <div className="pl-4"><CommentForm target={formTarget} parentId={t.id} back={back} compact /></div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
