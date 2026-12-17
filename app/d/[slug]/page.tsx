import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comments } from "@/components/comments";
import { BranchList, VersionLight } from "@/components/branch-list";
import { BranchMap } from "@/components/branch-map";
import { currentUser, requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { fitsPreferences, parsePreferences, PREFERENCES, togglePreferenceHref } from "@/lib/preferences";
import { canSeeDish, getDish, getDishBoard, getDishQuestions, getRecipeFlags } from "@/lib/queries";
import { t } from "@/lib/strings";
import { branchMap, branchRows } from "@/lib/tree/dish-branches";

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

const COUNTRY: Record<string, string> = { CN: "China", JP: "Japan", KR: "Korea", US: "USA", IT: "Italy", FR: "France" };

export default async function DishPage({ params, searchParams }: PageProps<"/d/[slug]">) {
  const user = config.publicBrowsing ? await currentUser() : await requireUser();
  const { slug } = await params;
  const sp = await searchParams;
  const view = sp.view === "map" ? "map" : "list";
  const dish = await getDish(slug);
  if (!dish || !canSeeDish(dish, user)) notFound();
  const [board, questions] = await Promise.all([getDishBoard(dish), getDishQuestions(dish.id)]);
  const prefs = parsePreferences(sp.pref);
  const flags = await getRecipeFlags(board.recipes.map((r) => r.id));
  const tagsOf = new Map(board.recipes.map((r) => [r.id, r.tags]));
  const fits = (id: string) =>
    fitsPreferences({ flags: flags.get(id)?.flags ?? [], unmatched: flags.get(id)?.unmatched ?? 0, tags: tagsOf.get(id) ?? [] }, prefs);
  const unchecked = (id: string) => (prefs.length ? flags.get(id)?.unmatched ?? 0 : 0);
  const misfits = prefs.length ? board.recipes.filter((r) => !fits(r.id)).length : 0;
  const rankAt = config.ranking.needsCooksBelow;
  const viewExtra: Record<string, string> = view === "map" ? { view } : {};
  const country = dish.country ? COUNTRY[dish.country] ?? null : null;

  const totalCooks = board.recipes.reduce((n, r) => n + (board.stats.get(r.id)?.cookCount ?? 0), 0);
  const twists = board.recipes.filter((r) => r.parent_id).length;
  const lit = board.recipes.filter((r) => (board.stats.get(r.id)?.cookCount ?? 0) > 0).length;
  const top = board.topId ? board.recipes.find((r) => r.id === board.topId) : null;
  const topStats = top ? board.stats.get(top.id) : null;

  const rows = branchRows(board, { dim: prefs.length ? (id) => !fits(id) : undefined }).map((r) => ({
    ...r,
    extra: <Unchecked n={unchecked(r.id)} />,
    aside: (
      <label className="-my-2.5 inline-flex min-h-11 cursor-pointer items-center gap-2 px-2 text-[14px] text-muted" title="Pick two or more to compare">
        <input type="checkbox" name="ids" value={r.id} aria-label={`Compare ${r.title}`} className="size-4 accent-[var(--accent)]" />
        <span className="hidden sm:inline">Compare</span>
      </label>
    ),
  }));
  const map = view === "map" ? branchMap(board, { dish: dish.name, origin: country }) : null;

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0 flex-1">
          <nav className="mb-4 text-[13px]" aria-label="Breadcrumb">
            <Link href="/" className="link">Dishes</Link>
            {country && dish.country && (
              <>
                <span className="mx-1.5 text-muted" aria-hidden="true">›</span>
                <Link href={`/?country=${dish.country}`} className="link">{country}</Link>
              </>
            )}
          </nav>
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">
            {[dish.category, country].filter(Boolean).join(" · ")}
          </p>
          <h1 className="mt-1 text-[40px] leading-[1.05] md:text-[56px]">
            {dish.name}
            {dish.local_name && <span className="ml-3 text-[24px] font-normal italic text-muted md:text-[30px]">{dish.local_name}</span>}
          </h1>
          <p className="mt-3 max-w-2xl text-[17px] md:text-[19px]">{dish.description}</p>
          <p className="mt-2 text-[15px] text-muted">
            {board.recipes.length} version{board.recipes.length === 1 ? "" : "s"} · {t.forks(twists)} · {t.cooks(totalCooks)}
            {top && topStats?.avg != null && <> · top rated: {top.title} ★ {topStats.avg.toFixed(1)}</>}
          </p>
          {dish.status !== "active" && (
            <p className="card mt-3 bg-warn-bg text-sm text-warn-fg">
              {dish.status === "requested"
                ? "This dish is waiting for approval. Only you and the admin can see it. Add your version now so it's ready."
                : "This dish suggestion wasn't approved."}
            </p>
          )}
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href={`/d/${slug}/new`} className="btn">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                <path d="M8 21V4" />
                <path d="M8 15c0-4 8-3.5 8-8.5" />
                <circle cx="16.5" cy="5" r="1.6" fill="currentColor" stroke="none" />
              </svg>
              Add your own twist
            </Link>
            <Link href={`/d/${slug}/compare`} className="btn-ghost">Compare top versions</Link>
          </div>
        </div>
        {dish.hero_photo_path && (
          <figure className="w-full shrink-0 md:w-80">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={dish.hero_photo_path} alt={dish.name} className="aspect-[4/3] w-full rounded-2xl object-cover" />
            {dish.hero_photo_credit && <figcaption className="mt-1 text-[13px] text-muted">{dish.hero_photo_credit}</figcaption>}
          </figure>
        )}
      </header>

      <form action={`/d/${slug}/compare`} className="flex flex-col gap-4 border-t border-line pt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[30px] leading-tight">Branches</h2>
          <nav aria-label="Branches view" className="inline-flex rounded-full bg-surface-sunk p-1 text-[15px] font-semibold">
            {(["list", "map"] as const).map((v) => (
              <Link
                key={v}
                href={`/d/${slug}?${new URLSearchParams({ ...(v === "map" ? { view: v } : {}), ...(prefs.length ? { pref: prefs.join(",") } : {}) })}`}
                aria-current={view === v ? "page" : undefined}
                className={`inline-flex min-h-10 items-center rounded-full px-4 ${view === v ? "bg-surface shadow-sm" : "text-muted hover:text-foreground"}`}
                scroll={false}
              >
                {v === "list" ? "List" : "Map"}
              </Link>
            ))}
          </nav>
        </div>

        <section aria-label="Preferences" className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            {PREFERENCES.map((p) => {
              const on = prefs.includes(p.id);
              return (
                <Link
                  key={p.id}
                  href={togglePreferenceHref(`/d/${slug}`, prefs, p.id, viewExtra)}
                  aria-pressed={on}
                  className={`chip ${on ? "border-accent bg-accent text-on-accent" : "hover:bg-surface-sunk"}`}
                  scroll={false}
                >
                  {on ? "✓ " : ""}{p.label}
                </Link>
              );
            })}
          </div>
          {prefs.length > 0 && (
            <p className="text-[13px] text-muted">
              {misfits === 0 ? "Every version fits." : `${misfits} version${misfits === 1 ? " doesn't" : "s don't"} fit, shown faded.`}{" "}
              Based on the ingredient list; check labels on packaged ingredients.{" "}
              <Link href={view === "map" ? `/d/${slug}?view=map` : `/d/${slug}`} className="link" scroll={false}>Clear</Link>
            </p>
          )}
        </section>

        {map ? (
          <div className="td-night-panel overflow-hidden px-1 py-3 md:px-4" data-surface="night">
            <BranchMap svg={map.svg} svgPhone={map.svgPhone} peek={map.peek} label={`${dish.name} branch map`} />
            <p className="px-3 pb-2 text-[13px] text-[var(--td-c-night-muted)]">
              {lit} of {board.recipes.length} versions lit. Hover or focus a light to see the dish; brighter lights have more cooks.
            </p>
          </div>
        ) : (
          <BranchList rows={rows} rankAt={rankAt} twistHref={(id) => `/r/${id}/fork`} />
        )}

        <div className="flex flex-col gap-1 border-t border-line pt-3 text-[13px] text-muted">
          <p className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="inline-flex items-center gap-2"><VersionLight cooks={0} rankAt={rankAt} /> Not cooked yet</span>
            <span className="inline-flex items-center gap-2"><VersionLight cooks={2} rankAt={rankAt} /> Lit by cooks, brighter with each</span>
            <span>Ranked by rating at {rankAt} cooks</span>
          </p>
          {board.ranked.length === 0 && <p>No version has {rankAt} cooks yet, so they&apos;re in family order. Cook one and your rating decides where it lands.</p>}
        </div>
        {view === "list" && (
          <div className="sticky bottom-3 flex justify-end">
            <button className="btn shadow">Compare selected</button>
          </div>
        )}
      </form>

      {questions.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-[22px]">Questions on these versions</h2>
          <ul className="flex flex-col gap-2">
            {questions.map((q) => (
              <li key={q.id} className="card text-sm">
                <Link href={`/r/${q.recipe_id}#c-${q.id}`} className="hover:text-link">{q.body}</Link>
                <p className="text-[13px] text-muted">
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
  return <p className="text-[13px] text-muted">{n} ingredient{n === 1 ? "" : "s"} we couldn&apos;t check: read the list before you cook.</p>;
}
