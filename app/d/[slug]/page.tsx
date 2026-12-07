import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comments } from "@/components/comments";
import { Differences, Stars, UserLink } from "@/components/ui";
import { currentUser, requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { fitsPreferences, parsePreferences, PREFERENCES, togglePreferenceHref } from "@/lib/preferences";
import { canSeeDish, getDish, getDishBoard, getDishQuestions, getRecipeFlags } from "@/lib/queries";
import type { SortMode } from "@/lib/ranking";
import { photoUrl } from "@/lib/storage";
import { t } from "@/lib/strings";

const SORTS: SortMode[] = ["top", "newest", "forked"];

export async function generateMetadata({ params }: PageProps<"/d/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const dish = await getDish(slug);
  if (!dish || dish.status !== "active") return { title: "Dish not found", robots: { index: false } };
  const title = dish.local_name ? `${dish.name} (${dish.local_name})` : dish.name;
  const description = `${dish.description} Every version, ranked by people who cooked it.`;
  return {
    title,
    description,
    alternates: { canonical: `/d/${slug}` },
    openGraph: { title: `${title} · TwistDish`, description, url: `/d/${slug}`, images: dish.hero_photo_path ? [{ url: dish.hero_photo_path, alt: dish.name }] : undefined },
  };
}

export default async function DishPage({ params, searchParams }: PageProps<"/d/[slug]">) {
  const user = config.publicBrowsing ? await currentUser() : await requireUser();
  const { slug } = await params;
  const sp = await searchParams;
  const sort = SORTS.includes(sp.sort as SortMode) ? (sp.sort as SortMode) : "top";
  const dish = await getDish(slug);
  if (!dish || !canSeeDish(dish, user)) notFound();
  const [board, questions] = await Promise.all([getDishBoard(dish, sort), getDishQuestions(dish.id)]);
  const prefs = parsePreferences(sp.pref);
  const flags = await getRecipeFlags(board.recipes.map((r) => r.id));
  const tagsOf = new Map(board.recipes.map((r) => [r.id, r.tags]));
  const fits = (id: string) =>
    fitsPreferences({ flags: flags.get(id)?.flags ?? [], unmatched: flags.get(id)?.unmatched ?? 0, tags: tagsOf.get(id) ?? [] }, prefs);
  const unchecked = (id: string) => (prefs.length ? flags.get(id)?.unmatched ?? 0 : 0);
  const ranked = board.ranked.filter((r) => fits(r.id));
  const needsCooks = board.needsCooks.filter((r) => fits(r.id));
  const hidden = board.ranked.length + board.needsCooks.length - ranked.length - needsCooks.length;
  const sortExtra: Record<string, string> = sort === "top" ? {} : { sort };

  return (
    <div className="flex flex-col gap-6">
      <header>
        {dish.hero_photo_path && (
          <figure className="mb-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dish.hero_photo_path} alt={dish.name} className="aspect-[16/9] w-full rounded-lg object-cover" />
            {dish.hero_photo_credit && <figcaption className="mt-1 text-xs text-muted">{dish.hero_photo_credit}</figcaption>}
          </figure>
        )}
        <h1 className="text-3xl font-semibold">
          {dish.name}
          {dish.local_name && <span className="ml-3 text-xl font-normal text-muted">{dish.local_name}</span>}
        </h1>
        <p className="text-muted">{dish.description}</p>
        {dish.status !== "active" && (
          <p className="card mt-3 bg-warn-bg text-sm text-warn-fg">
            {dish.status === "requested"
              ? "This dish is waiting for approval. Only you and the admin can see it. Add your version now so it's ready."
              : "This dish suggestion wasn't approved."}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <Link href={`/d/${slug}/tree`} className="link">{t.familyTree}</Link>
          <Link href={`/d/${slug}/compare`} className="link">Compare top versions</Link>
          <Link href={`/d/${slug}/new`} className="link">+ Add your own version</Link>
        </div>
      </header>

      <section aria-label="Preferences" className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          {PREFERENCES.map((p) => {
            const on = prefs.includes(p.id);
            return (
              <Link
                key={p.id}
                href={togglePreferenceHref(`/d/${slug}`, prefs, p.id, sortExtra)}
                aria-pressed={on}
                className={`chip ${on ? "bg-accent text-white" : "hover:bg-accent-soft"}`}
                scroll={false}
              >
                {on ? "✓ " : ""}{p.label}
              </Link>
            );
          })}
        </div>
        {prefs.length > 0 && (
          <p className="text-sm text-muted">
            {hidden === 0 ? "Every version fits." : `${hidden} version${hidden === 1 ? "" : "s"} hidden.`}{" "}
            Based on the ingredient list; check labels on packaged ingredients.{" "}
            <Link href={sort === "top" ? `/d/${slug}` : `/d/${slug}?sort=${sort}`} className="link" scroll={false}>Clear</Link>
          </p>
        )}
      </section>

      <form action={`/d/${slug}/compare`} className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-medium">Ranked by cooks</h2>
          <nav className="flex gap-1 text-sm">
            {SORTS.map((s) => (
              <Link
                key={s}
                href={`/d/${slug}?${new URLSearchParams({ sort: s, ...(prefs.length ? { pref: prefs.join(",") } : {}) })}`}
                className={`rounded-full px-3 py-1 ${s === sort ? "bg-accent text-white" : "hover:bg-accent-soft"}`}
              >
                {t.sort[s]}
              </Link>
            ))}
          </nav>
        </div>
        {ranked.length === 0 && (
          <p className="text-sm text-muted">
            {board.ranked.length === 0
              ? `No version has ${config.ranking.needsCooksBelow} cooks yet.`
              : "No ranked version fits these preferences yet."}
          </p>
        )}
        <ol className="flex flex-col gap-2">
          {ranked.map((r, i) => {
            const s = board.stats.get(r.id)!;
            return (
              <li key={r.id} className="card flex gap-3">
                <input type="checkbox" name="ids" value={r.id} aria-label={`Compare ${r.title}`} className="mt-1.5 accent-[var(--accent)]" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link href={`/r/${r.id}`} className="font-medium hover:text-accent">
                      {sort === "top" && <span className="mr-2 text-muted">#{i + 1}</span>}
                      {r.title}
                    </Link>
                    <span className="flex items-center gap-2 text-sm">
                      <Stars value={s.avg} />
                      <span className="text-muted">{s.score!.toFixed(2)} · {t.cooks(s.cookCount)} · {t.forks(r.forkCount)}</span>
                    </span>
                  </div>
                  <p className="text-sm text-muted">by <UserLink username={r.author_username} name={r.author_name} /></p>
                  {r.id === board.topId ? (
                    <p className="text-sm text-good">Top version</p>
                  ) : (
                    <Differences items={board.differences.get(r.id)} />
                  )}
                  <Unchecked n={unchecked(r.id)} />
                </div>
                <Thumb path={r.photo_path} />
              </li>
            );
          })}
        </ol>

        <h2 className="mt-4 text-lg font-medium">{t.needsCooks}</h2>
        <p className="-mt-2 text-sm text-muted">{t.needsCooksHint(config.ranking.needsCooksBelow)}</p>
        <ul className="flex flex-col gap-2">
          {needsCooks.length === 0 && board.needsCooks.length > 0 && (
            <li className="text-sm text-muted">None of these fit your preferences.</li>
          )}
          {needsCooks.map((r) => {
            const s = board.stats.get(r.id)!;
            return (
              <li key={r.id} className="card flex gap-3">
                <input type="checkbox" name="ids" value={r.id} aria-label={`Compare ${r.title}`} className="mt-1.5 accent-[var(--accent)]" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link href={`/r/${r.id}`} className="font-medium hover:text-accent">{r.title}</Link>
                    <span className="text-sm text-muted">{s.n}/{config.ranking.needsCooksBelow} cooks to rank</span>
                  </div>
                  <p className="text-sm text-muted">by <UserLink username={r.author_username} name={r.author_name} /></p>
                  <Differences items={board.differences.get(r.id)} />
                  <Unchecked n={unchecked(r.id)} />
                </div>
                <Thumb path={r.photo_path} />
              </li>
            );
          })}
        </ul>
        <div className="sticky bottom-3 flex justify-end">
          <button className="btn shadow">Compare selected</button>
        </div>
      </form>

      {questions.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-medium">Questions on these versions</h2>
          <ul className="flex flex-col gap-2">
            {questions.map((q) => (
              <li key={q.id} className="card text-sm">
                <Link href={`/r/${q.recipe_id}#c-${q.id}`} className="hover:text-accent">{q.body}</Link>
                <p className="text-xs text-muted">
                  on {q.recipe_title} · {q.display_name} · {q.replies === 0 ? "no answer yet" : q.replies === 1 ? "1 answer" : `${q.replies} answers`}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Comments target={{ dishId: dish.id }} user={user} back={`/d/${slug}`} title={`Talk about ${dish.name.toLowerCase()}`} cookedLabel="cooked a version" />
    </div>
  );
}

function Unchecked({ n }: { n: number }) {
  if (!n) return null;
  return <p className="text-xs text-muted">{n} ingredient{n === 1 ? "" : "s"} we couldn&apos;t check: read the list before you cook.</p>;
}

function Thumb({ path }: { path: string | null }) {
  const src = photoUrl(path);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-md object-cover" /> : null;
}
