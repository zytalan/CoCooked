import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Comments } from "@/components/comments";
import { BranchList, VersionLight, type BranchRow } from "@/components/branch-list";
import { GroceryButton } from "@/components/grocery-button";
import { Differences, RecipeMeta, Stars, UserLink } from "@/components/ui";
import { currentUser, requireUser } from "@/lib/auth";
import { config, licenceInfo } from "@/lib/config";
import { differencesLine } from "@/lib/diff";
import { ancestry, descendants } from "@/lib/lineage";
import { canSeeDish, getCookLogs, getDish, getDishBoard, getDishRecipesBrief, getIngredientInfo, getRecipe, getRecipeLines, getStoredDiff } from "@/lib/queries";
import { planGoal, swapIdeas, SWAP_GOALS } from "@/lib/substitutions";
import { PREFERENCES } from "@/lib/preferences";
import { hasRawEggRisk, safetyWarnings } from "@/lib/safety";
import { t } from "@/lib/strings";
import { getDb } from "@/lib/db";
import { absoluteUrl, isoDuration, siteUrl } from "@/lib/site";
import { photoUrl } from "@/lib/storage";

async function dishFor(recipeDishId: string) {
  const db = await getDb();
  const [{ slug }] = await db.query<{ slug: string }>("select slug from dishes where id = $1", [recipeDishId]);
  return (await getDish(slug))!;
}

export async function generateMetadata({ params }: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const recipe = await getRecipe(id);
  if (!recipe || recipe.status !== "published") return { title: "Recipe not found", robots: { index: false } };
  const dish = await dishFor(recipe.dish_id);
  if (dish.status !== "active") return { title: "Recipe not found", robots: { index: false } };
  const diff = await getStoredDiff(id);
  const lines = diff ? await getRecipeLines(id) : [];
  const cover = photoUrl(recipe.photo_path) ?? dish.hero_photo_path;
  const meta = new Map(lines.filter((l) => l.ingredient_id).map((l) => [l.ingredient_id!, { flags: l.flags ?? [], category: "" }]));
  const changes = diff ? differencesLine(diff, meta, 3) : [];
  const description = [
    changes.length ? `${dish.name}, changed: ${changes.join(", ")}.` : null,
    recipe.summary || null,
    `By ${recipe.author_name} on TwistDish.`,
  ].filter(Boolean).join(" ");
  return {
    title: `${recipe.title} · ${dish.name}`,
    description,
    alternates: { canonical: `/r/${id}` },
    openGraph: { type: "article", title: recipe.title, description, url: `/r/${id}`, images: cover ? [{ url: cover, alt: recipe.title }] : undefined },
  };
}

export default async function RecipePage({ params, searchParams }: PageProps<"/r/[id]">) {
  const user = config.publicBrowsing ? await currentUser() : await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const recipe = await getRecipe(id);
  if (!recipe || (recipe.status !== "published" && recipe.author_id !== user?.id)) notFound();

  const dish = await dishFor(recipe.dish_id);
  if (!canSeeDish(dish, user)) notFound();
  const [lines, logs, family, board, storedDiff, info] = await Promise.all([
    getRecipeLines(id),
    getCookLogs(id),
    getDishRecipesBrief(dish.id),
    getDishBoard(dish),
    getStoredDiff(id),
    getIngredientInfo(),
  ]);
  const byId = new Map(family.map((r) => [r.id, r]));
  const parents = ancestry(id, byId);
  const forks = descendants(id, family);
  const stats = board.stats.get(id);
  const meta = new Map(lines.filter((l) => l.ingredient_id).map((l) => [l.ingredient_id!, { flags: l.flags ?? [], category: "" }]));
  const vsParent = storedDiff ? differencesLine(storedDiff, meta, 5) : [];
  const warnings = safetyWarnings(lines.map((l) => l.flags ?? []), recipe.tags);
  const allFlags = [...new Set(lines.flatMap((l) => l.flags ?? []))];
  const unmatched = lines.filter((l) => !l.ingredient_id).length;
  const fitsList = unmatched
    ? []
    : PREFERENCES.filter((p) => !p.hides({ flags: allFlags, tags: recipe.tags, unmatched })).map((p) => p.label.toLowerCase());
  // "Make it …" drafts (curated swaps) and per-line swap ideas.
  const rawEgg = hasRawEggRisk(allFlags, recipe.tags);
  const makeIt = SWAP_GOALS.filter((g) => g.id !== "no-raw-egg" || rawEgg)
    .map((g) => ({ goal: g, plan: planGoal(g, lines, info.byId, info.byName) }))
    .filter((m) => m.plan.needed);
  const ideas = swapIdeas(lines, info.byId, info.byName);
  const groceryLines = lines.map((l) => {
    const ing = l.ingredient_id ? info.byId.get(l.ingredient_id) : undefined;
    return { name: ing?.name ?? null, text: l.original_text, quantity: l.quantity, unit: l.unit, category: ing?.category ?? null, staple: ing?.is_staple ?? false, optional: l.is_optional };
  });
  const ownPhoto = photoUrl(recipe.photo_path);
  const cover = ownPhoto ?? dish.hero_photo_path;
  const olderRevisionLogs = logs.filter((l) => l.recipe_revision < recipe.revision).length;
  const rankAt = config.ranking.needsCooksBelow;
  const cooks = stats?.cookCount ?? 0;

  // "Where it grows": the line back to the original, this version, and up to 3 of its own twists.
  const boardById = new Map(board.recipes.map((r) => [r.id, r]));
  const children = family.filter((r) => r.parentId === id && r.status === "published");
  const shownChildren = [...children]
    .sort((a, b) => (board.stats.get(b.id)?.cookCount ?? 0) - (board.stats.get(a.id)?.cookCount ?? 0))
    .slice(0, 3);
  const rowFor = (r: { id: string; parentId: string | null; title: string; author_name: string }, current = false): BranchRow => {
    const s2 = board.stats.get(r.id);
    return {
      id: r.id,
      parentId: r.parentId,
      title: r.title,
      cooks: s2?.cookCount ?? 0,
      avg: s2?.avg ?? null,
      ranked: (s2?.n ?? 0) >= rankAt,
      top: r.id === board.topId,
      author: r.author_name,
      note: r.parentId ? (boardById.get(r.id) ? board.differences.get(r.id)?.slice(0, 2).join(" · ") || null : null) : "the original",
      current,
    };
  };
  const lineageRows: BranchRow[] = [
    ...parents.map((p) => rowFor(p)),
    rowFor({ id, parentId: recipe.parent_id, title: recipe.title, author_name: recipe.author_name }, true),
    ...shownChildren.map((c) => rowFor(c)),
  ];
  const moreTwists = children.length > shownChildren.length ? children.length - shownChildren.length : 0;

  // schema.org Recipe for search engines (roadmap item 16). Ratings only from counted cook logs.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: recipe.title,
    description: recipe.summary || dish.description,
    author: { "@type": "Person", name: recipe.author_name, url: `${siteUrl()}/u/${recipe.author_username}` },
    datePublished: recipe.published_at,
    image: cover ? [absoluteUrl(cover)] : undefined,
    recipeCategory: dish.category,
    recipeYield: recipe.servings ? `${recipe.servings} servings` : undefined,
    totalTime: isoDuration(recipe.total_minutes),
    keywords: recipe.tags.join(", ") || undefined,
    license: licenceInfo(recipe.licence).url,
    recipeIngredient: lines.map((l) => l.original_text),
    recipeInstructions: recipe.steps.map((s) => ({ "@type": "HowToStep", text: s.text })),
    aggregateRating:
      stats?.avg != null && stats.cookCount > 0
        ? { "@type": "AggregateRating", ratingValue: Number(stats.avg.toFixed(2)), ratingCount: stats.cookCount, bestRating: 5, worstRating: 1 }
        : undefined,
  };

  return (
    <article className="flex flex-col gap-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="text-sm text-muted">
        <Link href={`/d/${dish.slug}`} className="link">{dish.name}</Link>
        {parents.map((p) => (
          <span key={p.id}> › <Link href={`/r/${p.id}`} className="link">{p.title}</Link></span>
        ))}
      </nav>

      {sp.logged && (
        <p role="status" data-surface="night" className="flex items-center gap-4 rounded-2xl bg-[var(--td-c-night)] px-5 py-4 text-[15px] text-[var(--td-c-night-ink)]">
          <VersionLight cooks={Math.max(1, cooks)} rankAt={rankAt} fresh />
          <span>
            <span className="font-semibold">Cook logged.</span> You lit {recipe.title}.{" "}
            <span className="text-[var(--td-c-night-muted)]">
              {cooks >= rankAt ? "It's ranked now: your rating counts." : `${rankAt - cooks} more cook${rankAt - cooks === 1 ? "" : "s"} will rank it.`}
            </span>
          </span>
        </p>
      )}

      <header className="grid gap-6 md:grid-cols-[1fr_20rem] md:items-start">
        <div className="flex flex-col gap-3">
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted">
          {recipe.parent_id ? `A twist on ${parents.at(-1)?.title ?? dish.name}` : `${dish.name} · the original`}
        </p>
        <h1 className="text-[34px] leading-[1.08] md:text-[44px]">{recipe.title}</h1>
        <p className="text-[15px] text-muted">
          by <UserLink username={recipe.author_username} name={recipe.author_name} />
          {recipe.revision > 1 && <> · revision {recipe.revision}</>}
          {" · "}
          <a href={licenceInfo(recipe.licence).url} className="link" rel="license">{licenceInfo(recipe.licence).label}</a>
        </p>
        {recipe.summary && <p className="text-[17px] md:text-[19px]">{recipe.summary}</p>}
        <RecipeMeta servings={recipe.servings} minutes={recipe.total_minutes} difficulty={recipe.difficulty} />
        <div className="flex flex-wrap items-center gap-3 text-[15px]">
          <VersionLight cooks={cooks} top={id === board.topId} rankAt={rankAt} />
          <Stars value={stats?.avg ?? null} />
          <span className="text-muted">
            {t.cooks(stats?.cookCount ?? 0)}
            {stats?.score != null ? ` · score ${stats.score.toFixed(2)}` : ` · ${t.needsCooks.toLowerCase()}`}
            {" · "}{t.forks(forks.length)} descend from this
          </span>
        </div>
        {recipe.tags.length > 0 && (
          <div className="flex flex-wrap gap-1">{recipe.tags.map((tag) => <span key={tag} className="chip">{tag}</span>)}</div>
        )}
        {vsParent.length > 0 && (
          <div className="text-sm">
            <span className="text-muted">Changes from {parents.at(-1)?.title}: </span>
            <Differences items={vsParent} />
          </div>
        )}
        {board.topId && board.topId !== id && board.differences.get(id)?.length ? (
          <div className="text-sm">
            <span className="text-muted">Vs the top version: </span>
            <Differences items={board.differences.get(id)} />
          </div>
        ) : null}
        <div className="mt-2 flex flex-wrap gap-2">
          <Link href={`/r/${id}/cooked`} className="btn">{t.iCookedIt}</Link>
          <Link href={`/r/${id}/cook`} className="btn-ghost">Cook mode</Link>
          <Link href={`/r/${id}/fork`} className="btn-ghost">{t.fork}</Link>
          {recipe.author_id === user?.id && config.allowRecipeEdits && (
            <Link href={`/r/${id}/edit`} className="btn-ghost">Edit</Link>
          )}
          <Link href={`/d/${dish.slug}/compare?ids=${id}${board.topId && board.topId !== id ? `&ids=${board.topId}` : ""}`} className="btn-ghost">
            {t.compare}
          </Link>
          <a href="#comments" className="btn-ghost">Ask a question</a>
          <GroceryButton title={recipe.title} lines={groceryLines} />
        </div>
        {!user && (
          <p className="text-[13px] text-muted">
            <Link href={`/signin?next=/r/${id}`} className="link">Sign in</Link> to log a cook or twist this recipe.
          </p>
        )}
        </div>
        {cover && (
          <figure className="md:order-last">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt={ownPhoto ? recipe.title : dish.name} className="aspect-[4/3] w-full rounded-2xl object-cover" />
            {!ownPhoto && <figcaption className="mt-1 text-[13px] text-muted">Photo of {dish.name}{dish.hero_photo_credit ? ` · ${dish.hero_photo_credit}` : ""}, not this exact version.</figcaption>}
          </figure>
        )}
      </header>

      <section aria-labelledby="where-it-grows" className="flex flex-col gap-2 border-t border-line pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="where-it-grows" className="text-[22px]">Where it grows</h2>
          <Link href={`/d/${dish.slug}?view=map`} className="link text-[15px]">See every branch of {dish.name} →</Link>
        </div>
        <BranchList
          rows={lineageRows}
          rankAt={rankAt}
          twistHref={(rid) => `/r/${rid}/fork`}
          more={moreTwists ? { [id]: <Link href={`/d/${dish.slug}`} className="link">{moreTwists} more twist{moreTwists === 1 ? "" : "s"} of this →</Link> } : undefined}
        />
      </section>

      {(warnings.length > 0 || unmatched > 0) && (
        <aside className="rounded-xl bg-warn-bg p-4 text-sm text-warn-fg">
          <ul className="flex flex-col gap-1">
            {warnings.map((w) => <li key={w}>⚠ {w}</li>)}
            {unmatched > 0 && (
              <li>⚠ {unmatched} ingredient{unmatched === 1 ? "" : "s"} below {unmatched === 1 ? "isn't" : "aren't"} in our ingredient list yet, so {unmatched === 1 ? "it isn't" : "they aren't"} checked for allergens.</li>
            )}
          </ul>
          <p className="mt-2 text-xs opacity-80">Labels come from the ingredient list. Brands differ: check the labels on packaged ingredients.</p>
        </aside>
      )}
      {fitsList.length > 0 && <p className="-mt-3 text-sm text-muted">Fits: {fitsList.join(" · ")}</p>}
      {makeIt.length > 0 && (
        <nav aria-label="Make it" className="-mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Make it:</span>
          {makeIt.map(({ goal, plan }) => (
            <Link key={goal.id} href={`/r/${id}/fork?make=${goal.id}`} className="chip hover:bg-accent hover:text-white" title={plan.unresolved.length ? `${plan.unresolved.length} line(s) need your own swap` : undefined}>
              {goal.id === "no-raw-egg" ? "with pasteurized eggs" : goal.label}
              {plan.unresolved.length > 0 && <span className="ml-1 text-xs opacity-70">({plan.unresolved.length} to fix)</span>}
            </Link>
          ))}
        </nav>
      )}

      <div className="grid gap-8 border-t border-line pt-6 md:grid-cols-[1fr_1.5fr]">
        <section>
          <h2 className="mb-3 text-[22px]">Ingredients</h2>
          <ul className="flex flex-col divide-y divide-line text-[16px]">
            {lines.map((l) => (
              <li key={l.position} className="py-1.5">
                {l.original_text /* as the author wrote it; the matched ingredient drives labels and diffs */}
              </li>
            ))}
          </ul>
          {ideas.length > 0 && (
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer text-muted">Swap ideas ({ideas.length})</summary>
              <ul className="mt-2 flex flex-col gap-2">
                {ideas.map((i) => (
                  <li key={i.line}>
                    <span className="font-medium">{i.line}</span>
                    {i.options.map((o) => (
                      <span key={o.to} className="block pl-3">
                        → {o.to}
                        {o.note && <span className="block text-xs text-muted">{o.note}</span>}
                        {o.safety && <span className="block text-xs text-warn-fg">⚠ {o.safety}</span>}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-muted">Swaps are starting points, not tested in this recipe. Log a cook to say how it went.</p>
            </details>
          )}
        </section>
        <section>
          <h2 className="mb-3 text-[22px]">Steps</h2>
          <ol className="flex list-decimal flex-col gap-3 pl-5 text-[16px] leading-relaxed marker:font-semibold marker:text-muted">
            {recipe.steps.map((s) => <li key={s.n}>{s.text}</li>)}
          </ol>
        </section>
      </div>

      {recipe.source_note && <p className="text-xs text-muted">Note: {recipe.source_note}</p>}

      <section>
        <h2 className="mb-3 text-[22px]">Cook logs</h2>
        {olderRevisionLogs > 0 && (
          <p className="mb-2 text-sm text-muted">{t.cooks(olderRevisionLogs)} rated an earlier revision.</p>
        )}
        {logs.length === 0 && <p className="text-sm text-muted">Nobody has logged a cook yet. Be the first.</p>}
        <ul className="flex flex-col divide-y divide-line border-y border-line">
          {logs.map((l) => (
            <li key={l.id} className="py-4 text-[15px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <UserLink username={l.username} name={l.display_name} /> <Stars value={l.rating} />
                  {l.user_id === recipe.author_id && <span className="ml-2 text-xs text-muted">(author, not counted)</span>}
                </span>
                <span className="text-xs text-muted">{l.cooked_on}</span>
              </div>
              {l.tags.length > 0 && (
                <div className="mt-1 flex flex-wrap gap-1">{l.tags.map((tag) => <span key={tag} className="chip">{t.tag[tag] ?? tag}</span>)}</div>
              )}
              {l.changes_text && <p className="mt-1">Changed: {l.changes_text}</p>}
              {l.photo_path && (
                <a href={photoUrl(l.photo_path)!} target="_blank" rel="noopener" className="mt-2 block w-fit">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photoUrl(l.photo_path)!} alt={`${l.display_name}'s cook`} loading="lazy" className="h-40 w-auto rounded-md object-cover" />
                </a>
              )}
              {user?.id !== l.user_id && (
                <Link href={`/report/cook_log/${l.id}`} className="mt-1 inline-block text-xs text-muted hover:text-accent">Report</Link>
              )}
            </li>
          ))}
        </ul>
      </section>

      <Comments target={{ recipeId: id }} user={user} back={`/r/${id}`} cookedLabel="cooked this version" />

      {recipe.author_id !== user?.id && (
        <p className="text-xs text-muted">
          Something wrong or unsafe here? <Link href={`/report/recipe/${id}`} className="link">Report this recipe</Link>
        </p>
      )}
    </article>
  );
}
