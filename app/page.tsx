import Link from "next/link";
import { redirect } from "next/navigation";
import { SearchBox } from "@/components/search-box";
import { currentIdentity, currentUser, requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { getDishBoard, getHomeActivity, listChallenges, listDishes, listVersionShapes } from "@/lib/queries";
import { Stars } from "@/components/ui";
import { photoUrl } from "@/lib/storage";
import { t } from "@/lib/strings";
import { BranchMap } from "@/components/branch-map";
import { VersionLight } from "@/components/branch-list";
import { branchMap } from "@/lib/tree/dish-branches";
import { renderSprig } from "@/lib/tree/lit-branches";

const COUNTRIES: Record<string, string> = { CN: "China", JP: "Japan", KR: "Korea", US: "USA", IT: "Italy", FR: "France" };

export default async function Home({ searchParams }: PageProps<"/">) {
  const user = config.publicBrowsing ? await currentUser() : await requireUser();
  // Signed in to Supabase but hasn't finished joining yet.
  if (!user && (await currentIdentity())) redirect("/welcome");

  const { country, error } = await searchParams;
  const [all, activity, challenges, shapes] = await Promise.all([listDishes(), getHomeActivity(), listChallenges(), listVersionShapes()]);
  const dishes = typeof country === "string" && COUNTRIES[country] ? all.filter((d) => d.country === country) : all;

  // The hero shows the most-cooked dish that has branched (listDishes is sorted by cooks).
  const featured = all.find((d) => d.variants >= 2) ?? null;
  const featuredBoard = featured ? await getDishBoard(featured) : null;
  const hero = featured && featuredBoard ? branchMap(featuredBoard, { dish: featured.name, origin: featured.country ? COUNTRIES[featured.country] : null, width: 540, height: 500, phoneHeight: 440 }) : null;

  return (
    <div className="flex flex-col gap-10">
      <section data-surface="night" className="td-night-band relative left-1/2 -mt-6 w-screen -translate-x-1/2 bg-[var(--td-c-night)] text-[var(--td-c-night-ink)]">
        <div className="mx-auto grid max-w-5xl items-center gap-8 px-4 py-12 md:grid-cols-[1fr_1.15fr] md:py-16">
          <div className="flex flex-col gap-5">
            <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[var(--td-c-night-muted)]">Recipes that branch</p>
            <h1 className="text-[44px] leading-[1.02] md:text-[60px]">Every recipe is a branch.</h1>
            <p className="max-w-md text-[17px] text-[var(--td-c-night-muted)] md:text-[19px]">
              Cook a version to light it up, or twist it into your own. The versions people actually make glow brightest.
            </p>
            <SearchBox />
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-[15px]">
              <Link href="/pantry" className="link">Cook from what&apos;s in your kitchen</Link>
              <Link href="/dishes/new" className="link">Missing a dish? Add it</Link>
            </p>
            {!user && (
              <p className="text-[15px] text-[var(--td-c-night-muted)]">
                {error && <span className="block text-[var(--td-c-accent-night)]">Sign-in didn&apos;t work. The link may have expired; try again.</span>}
                <Link href="/signup" className="link">Create an account</Link> or <Link href="/signin" className="link">sign in</Link> to log a cook or twist a recipe. Free, takes a minute.
              </p>
            )}
          </div>
          {featured && hero && (
            <div>
              <div className="mb-1 flex items-baseline justify-between gap-4">
                <p>
                  <span className="block text-[13px] font-semibold uppercase tracking-[0.08em] text-[var(--td-c-night-muted)]">Most cooked</span>
                  <span className="font-display text-[24px]">{featured.name}</span>
                </p>
                <Link href={`/d/${featured.slug}?view=map`} className="link text-[15px] font-semibold">
                  See all {featured.variants} branches →
                </Link>
              </div>
              <BranchMap svg={hero.svg} svgPhone={hero.svgPhone} peek={hero.peek} label={`${featured.name} branch map`} />
            </div>
          )}
        </div>
      </section>

      {!country && challenges.current.map((c) => (
        <Link key={c.id} href={`/challenges/${c.slug}`} className="card flex items-center gap-3 hover:border-accent">
          <span className="flex-1">
            <span className="block text-[13px] font-semibold uppercase tracking-[0.08em] text-link">This week&apos;s challenge</span>
            <span className="block font-semibold">{c.title}</span>
            <span className="text-[15px] text-muted">Cook any version of {c.dish_name} by {c.ends_on} · {c.entries} cooked so far</span>
          </span>
          <span aria-hidden className="text-link">→</span>
        </Link>
      ))}

      <section className="flex flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-[30px] leading-tight">Dishes</h2>
          <Link href="/challenges" className="link text-[15px]">Weekly challenges →</Link>
        </div>
        <nav aria-label="Countries" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 text-[15px]">
          {[["", "All dishes"], ...Object.entries(COUNTRIES)].map(([code, label]) => {
            const on = (country ?? "") === code;
            return (
              <Link
                key={code || "all"}
                href={code ? `/?country=${code}` : "/"}
                aria-current={on ? "page" : undefined}
                className={`inline-flex min-h-10 shrink-0 items-center rounded-full border px-4 ${on ? "border-foreground bg-foreground text-background" : "border-line bg-surface hover:bg-surface-sunk"}`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-7 md:grid-cols-3 lg:grid-cols-4">
          {dishes.map((d) => {
            const versions = shapes.get(d.id) ?? [];
            const sprig = versions.length >= 2 ? renderSprig(versions, { surface: "day", size: 32 }) : "";
            const nightSprig = !d.hero_photo_path && versions.length >= 2 ? renderSprig(versions, { surface: "night", size: 120 }) : "";
            return (
              <li key={d.id}>
                <Link href={`/d/${d.slug}`} className="group block">
                  <div className={`aspect-[4/3] overflow-hidden rounded-2xl ${nightSprig ? "bg-[var(--td-c-night)]" : "bg-surface-sunk"}`}>
                    {d.hero_photo_path ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={d.hero_photo_path} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
                    ) : nightSprig ? (
                      <div className="flex h-full items-center justify-center" dangerouslySetInnerHTML={{ __html: nightSprig }} />
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
                        <VersionLight cooks={d.cooks} rankAt={config.ranking.needsCooksBelow} />
                        <span className="font-display text-[20px] leading-tight text-muted">{d.name}</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-[17px] leading-snug group-hover:text-link">
                        {d.name}
                        {d.local_name && <span className="ml-1.5 font-normal text-muted">{d.local_name}</span>}
                      </h3>
                      <p className="text-[13px] text-muted">{t.versions(d.variants)} · {t.cooks(d.cooks)}</p>
                    </div>
                    {sprig && <span className="shrink-0" dangerouslySetInnerHTML={{ __html: sprig }} />}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {!country && (activity.cooks.length > 0 || activity.versions.length > 0) && (
        <div className="grid gap-8 border-t border-line pt-8 md:grid-cols-2">
          {activity.cooks.length > 0 && (
            <section>
              <h2 className="mb-3 text-[22px]">Just cooked</h2>
              <ul className="flex flex-col divide-y divide-line text-[15px]">
                {activity.cooks.map((c) => (
                  <li key={c.id} className="flex gap-3 py-3">
                    <div className="flex-1">
                      <Link href={`/u/${c.username}`} className="link">{c.display_name}</Link> cooked{" "}
                      <Link href={`/r/${c.recipe_id}`} className="font-semibold hover:text-link">{c.title}</Link>{" "}
                      <Stars value={c.rating} />
                      {c.changes_text && <p className="mt-1 line-clamp-2 text-muted">“{c.changes_text}”</p>}
                    </div>
                    {c.photo_path && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={photoUrl(c.photo_path)!} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {activity.versions.length > 0 && (
            <section>
              <h2 className="mb-3 text-[22px]">New versions</h2>
              <ul className="flex flex-col divide-y divide-line text-[15px]">
                {activity.versions.map((v) => (
                  <li key={v.id} className="py-3">
                    <Link href={`/r/${v.id}`} className="font-semibold hover:text-link">{v.title}</Link>
                    <p className="text-muted">
                      {v.dish_name} · by <Link href={`/u/${v.username}`} className="link">{v.display_name}</Link>
                      {v.parent_title && <> · a twist on {v.parent_title}</>}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

