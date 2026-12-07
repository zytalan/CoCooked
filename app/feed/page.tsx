import type { Metadata } from "next";
import Link from "next/link";
import { FollowButton } from "@/components/follow-button";
import { Stars } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { getFeed, getSuggestedCooks, listChallenges } from "@/lib/queries";
import { photoUrl } from "@/lib/storage";

export const metadata: Metadata = { title: "Your feed", robots: { index: false } };

function ago(iso: string) {
  const h = Math.round((Date.now() - new Date(iso).getTime()) / 3_600_000);
  if (h < 1) return "just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d < 14 ? `${d}d ago` : new Date(iso).toLocaleDateString("en-CA", { month: "short", day: "numeric" });
}

export default async function FeedPage() {
  const user = await requireUser("/feed");
  const [feed, suggested, challenges] = await Promise.all([getFeed(user.id), getSuggestedCooks(user.id), listChallenges()]);
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Your feed</h1>
      {challenges.current.map((c) => (
        <Link key={c.id} href={`/challenges/${c.slug}`} className="card block hover:border-accent">
          <span className="text-xs font-medium uppercase tracking-wide text-accent">This week&apos;s challenge</span>
          <span className="block font-medium">{c.title}</span>
          <span className="text-sm text-muted">{c.entries} cooked so far · ends {c.ends_on}</span>
        </Link>
      ))}
      {feed.length === 0 ? (
        <p className="text-sm text-muted">Nothing here yet. Follow a few cooks and their cooks and new versions show up here.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {feed.map((f) => (
            <li key={`${f.kind}:${f.id}`} className="card flex gap-3 text-sm">
              <div className="flex-1">
                <p>
                  <Link href={`/u/${f.username}`} className="link">{f.display_name}</Link>{" "}
                  {f.kind === "cook" ? "cooked" : f.parent_title ? "twisted" : "published"}{" "}
                  <Link href={`/r/${f.recipe_id}`} className="font-medium hover:text-accent">{f.title}</Link>
                  <span className="text-muted"> · {f.dish_name} · {ago(f.at)}</span>
                </p>
                {f.kind === "cook" && (
                  <p className="mt-1"><Stars value={f.rating} />{f.changes_text && <span className="ml-2 text-muted">“{f.changes_text}”</span>}</p>
                )}
                {f.kind === "version" && f.parent_title && <p className="mt-1 text-muted">from {f.parent_title}</p>}
              </div>
              {f.photo_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl(f.photo_path)!} alt="" loading="lazy" className="h-20 w-20 shrink-0 rounded-md object-cover" />
              )}
            </li>
          ))}
        </ul>
      )}
      {suggested.length > 0 && (
        <section>
          <h2 className="mb-2 font-medium">Cooks to follow</h2>
          <ul className="flex flex-col gap-2">
            {suggested.map((s) => (
              <li key={s.id} className="card flex items-center justify-between gap-2 text-sm">
                <span>
                  <Link href={`/u/${s.username}`} className="link">{s.display_name}</Link>
                  <span className="text-muted"> · {s.cooks} cooks · {s.versions} versions</span>
                </span>
                <FollowButton username={s.username} following={false} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
