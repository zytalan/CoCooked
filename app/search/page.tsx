import Link from "next/link";
import type { Metadata } from "next";
import { SearchBox } from "@/components/search-box";
import { searchSite } from "@/lib/queries";
import { t } from "@/lib/strings";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const { dishes, recipes } = await searchSite(q);
  return (
    <div className="flex flex-col gap-6">
      <SearchBox defaultValue={q} autoFocus={!q} />
      {q && dishes.length === 0 && recipes.length === 0 && (
        <div className="card text-sm">
          <p>Nothing matches “{q}” yet.</p>
          <p className="mt-1 text-muted">
            Try a shorter word, <Link href="/pantry" className="link">search by what&apos;s in your kitchen</Link>, or{" "}
            <Link href="/dishes/new" className="link">add the dish</Link>.
          </p>
        </div>
      )}
      {dishes.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-medium">Dishes</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {dishes.map((d) => (
              <li key={d.id}>
                <Link href={`/d/${d.slug}`} className="card flex gap-3 hover:border-accent">
                  {d.hero_photo_path && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={d.hero_photo_path} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-md object-cover" />
                  )}
                  <span>
                    <span className="font-medium">{d.name}</span>
                    {d.local_name && <span className="ml-2 text-sm text-muted">{d.local_name}</span>}
                    <span className="block text-xs text-muted">{t.versions(d.variants)} · {t.cooks(d.cooks)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {recipes.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-medium">Versions</h2>
          <ul className="flex flex-col gap-2">
            {recipes.map((r) => (
              <li key={r.id} className="card">
                <Link href={`/r/${r.id}`} className="font-medium hover:text-accent">{r.title}</Link>
                <p className="text-sm text-muted">{r.dish_name} · by {r.author_name}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
