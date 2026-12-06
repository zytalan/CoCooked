import Link from "next/link";
import type { Metadata } from "next";
import { PantryPicker } from "@/components/pantry-picker";
import { listIngredientNames, pantrySearch } from "@/lib/queries";

export const metadata: Metadata = { title: "Cook from your kitchen" };

export default async function PantryPage({ searchParams }: PageProps<"/pantry">) {
  const sp = await searchParams;
  const haveRaw = typeof sp.have === "string" ? sp.have.slice(0, 1000) : "";
  const have = haveRaw.split(/[,\n]/).map((s) => s.trim()).filter(Boolean).slice(0, 40);
  const basics = sp.basics !== "0";
  const maxMissing = sp.missing === "3" ? 3 : 2;
  const [names, found] = await Promise.all([
    listIngredientNames(),
    pantrySearch(have, { basics, maxMissing }),
  ]);
  const groups = [0, 1, 2, 3]
    .filter((n) => n <= maxMissing)
    .map((n) => ({ n, items: found.results.filter((r) => r.missing.length === n) }));

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold">What&apos;s in your kitchen?</h1>
        <p className="text-muted">Type what you have, separated by commas. We&apos;ll show versions you can cook now, or with one or two more things.</p>
      </header>
      <form action="/pantry" className="card flex flex-col gap-3">
        <p className="label">I have</p>
        <PantryPicker initial={have.map((h) => h.toLowerCase())} names={names.map((n) => n.name)} />
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="basics" value="1" defaultChecked={basics} className="accent-[var(--accent)]" />
            I have oil, sugar, salt and pepper
          </label>
          <input type="hidden" name="basics" value="0" />
          <label className="flex items-center gap-2">
            <input type="checkbox" name="missing" value="3" defaultChecked={maxMissing === 3} className="accent-[var(--accent)]" />
            Show versions missing 3
          </label>
        </div>
        <button className="btn self-start">Find recipes</button>
      </form>

      {have.length > 0 && (
        <p className="text-sm text-muted">
          {found.recognised.length > 0 && <>Using: {found.recognised.map((r) => r.name).join(", ")}. </>}
          {found.unknown.length > 0 && <>Didn&apos;t recognise: {found.unknown.join(", ")}.</>}
        </p>
      )}

      {have.length > 0 && found.results.length === 0 && (
        <p className="card text-sm">No version fits yet. Add a few more things you have, or tick “missing 3”.</p>
      )}

      {groups.map((g) =>
        g.items.length ? (
          <section key={g.n}>
            <h2 className="mb-2 text-lg font-medium">
              {g.n === 0 ? "Cook it now" : g.n === 1 ? "Missing one thing" : `Missing ${g.n} things`}
            </h2>
            <ul className="flex flex-col gap-2">
              {g.items.map((r) => (
                <li key={r.id} className="card flex gap-3">
                  {r.hero_photo_path && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.hero_photo_path} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-md object-cover" />
                  )}
                  <div className="flex-1">
                    <Link href={`/r/${r.id}`} className="font-medium hover:text-accent">{r.title}</Link>
                    <p className="text-sm text-muted">
                      <Link href={`/d/${r.dish_slug}`} className="link">{r.dish_name}</Link>
                      {r.cooks > 0 && <> · {r.cooks} cooks</>}
                    </p>
                    {r.missing.length > 0 && <p className="text-sm">Need: {r.missing.join(", ")}</p>}
                    {r.swaps.length > 0 && <p className="text-sm text-muted">Swap: {r.swaps.join("; ")}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
    </div>
  );
}
