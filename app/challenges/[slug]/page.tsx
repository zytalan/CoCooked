import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteChallenge } from "@/app/community-actions";
import { Stars } from "@/components/ui";
import { currentUser } from "@/lib/auth";
import { getChallenge } from "@/lib/queries";
import { photoUrl } from "@/lib/storage";

export async function generateMetadata({ params }: PageProps<"/challenges/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getChallenge(slug);
  if (!data) return { title: "Challenge not found", robots: { index: false } };
  const c = data.challenge;
  const description = c.description || `Cook ${c.dish_name} between ${c.starts_on} and ${c.ends_on} and log how it went.`;
  return {
    title: c.title,
    description,
    openGraph: { title: c.title, description, url: `/challenges/${slug}`, images: c.hero_photo_path ? [{ url: c.hero_photo_path, alt: c.dish_name }] : undefined },
  };
}

export default async function ChallengePage({ params }: PageProps<"/challenges/[slug]">) {
  const { slug } = await params;
  const [data, user] = await Promise.all([getChallenge(slug), currentUser()]);
  if (!data) notFound();
  const { challenge: c, entries, versions } = data;
  const today = new Date().toISOString().slice(0, 10);
  const state = today < c.starts_on ? "upcoming" : today > c.ends_on ? "over" : "on";
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm"><Link href="/challenges" className="link">← Challenges</Link></p>
      <header className="flex flex-col gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-accent">
          {state === "on" ? "On now" : state === "upcoming" ? "Coming up" : "Finished"} · {c.starts_on} to {c.ends_on}
        </span>
        <h1 className="text-2xl font-semibold">{c.title}</h1>
        {c.description && <p>{c.description}</p>}
        <p className="text-sm text-muted">
          Cook any version of <Link href={`/d/${c.dish_slug}`} className="link">{c.dish_name}</Link>, or write your own, and log it
          with a date inside the challenge. {entries.length} cooked so far.
        </p>
        {state !== "over" && (
          <div><Link href={`/d/${c.dish_slug}`} className="btn">Pick a version to cook</Link></div>
        )}
      </header>

      {versions.length > 0 && (
        <section>
          <h2 className="mb-2 font-medium">Most cooked this {state === "over" ? "challenge" : "week"}</h2>
          <ol className="flex flex-col gap-1 text-sm">
            {versions.slice(0, 5).map((v) => (
              <li key={v.recipe_id}>
                <Link href={`/r/${v.recipe_id}`} className="link">{v.title}</Link>
                <span className="text-muted"> · {v.n} cook{v.n === 1 ? "" : "s"} · avg {(v.sum / v.n).toFixed(1)}★</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section>
        <h2 className="mb-2 font-medium">Entries</h2>
        {entries.length === 0 && <p className="text-sm text-muted">No cooks logged yet. Be the first.</p>}
        <ul className="grid gap-3 sm:grid-cols-2">
          {entries.map((e) => (
            <li key={e.id} className="card flex flex-col gap-2 text-sm">
              {e.photo_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl(e.photo_path)!} alt={`${e.display_name}'s ${c.dish_name}`} loading="lazy" className="aspect-[4/3] w-full rounded-md object-cover" />
              )}
              <p>
                <Link href={`/u/${e.username}`} className="link">{e.display_name}</Link> cooked{" "}
                <Link href={`/r/${e.recipe_id}`} className="font-medium hover:text-accent">{e.title}</Link> <Stars value={e.rating} />
              </p>
              {e.changes_text && <p className="text-muted">“{e.changes_text}”</p>}
            </li>
          ))}
        </ul>
      </section>

      {user?.role === "admin" && (
        <form action={deleteChallenge}>
          <input type="hidden" name="id" value={c.id} />
          <button className="btn-ghost px-3 py-1 text-xs">Delete challenge (cook logs stay)</button>
        </form>
      )}
    </div>
  );
}
