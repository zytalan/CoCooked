import Link from "next/link";
import { redirect } from "next/navigation";
import { SearchBox } from "@/components/search-box";
import { currentIdentity, currentUser, requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { listDishes } from "@/lib/queries";
import { t } from "@/lib/strings";

const COUNTRIES: Record<string, string> = { CN: "China", JP: "Japan", KR: "Korea", US: "USA", IT: "Italy", FR: "France" };

export default async function Home({ searchParams }: PageProps<"/">) {
  const user = config.publicBrowsing ? await currentUser() : await requireUser();
  // Signed in to Supabase but hasn't finished joining yet.
  if (!user && (await currentIdentity())) redirect("/welcome");

  const { country, error } = await searchParams;
  const all = await listDishes();
  const dishes = typeof country === "string" && COUNTRIES[country] ? all.filter((d) => d.country === country) : all;
  return (
    <div className="flex flex-col gap-6">
      {!user && <Intro error={error ? "Sign-in didn't work. The link may have expired; try again." : null} />}
      <section>
        <h1 className="text-2xl font-semibold">Dishes</h1>
        <p className="text-muted">Pick a dish, compare its versions, cook one, then make it yours.</p>
        <div className="mt-3 flex flex-col gap-2">
          <SearchBox />
          <p className="flex flex-wrap gap-x-4 text-sm">
            <Link href="/pantry" className="link">Search by what&apos;s in your kitchen →</Link>
            <Link href="/dishes/new" className="link">Missing a dish? Add it</Link>
          </p>
        </div>
        <nav className="mt-3 flex flex-wrap gap-1 text-sm">
          {[["", "All"], ...Object.entries(COUNTRIES)].map(([code, label]) => (
            <Link
              key={code || "all"}
              href={code ? `/?country=${code}` : "/"}
              className={`rounded-full px-3 py-1 ${(country ?? "") === code ? "bg-accent text-white" : "hover:bg-accent-soft"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </section>
      <ul className="grid gap-3 sm:grid-cols-2">
        {dishes.map((d) => (
          <li key={d.id}>
            <Link href={`/d/${d.slug}`} className="card block hover:border-accent">
              {d.hero_photo_path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={d.hero_photo_path} alt="" loading="lazy" className="mb-3 aspect-[4/3] w-full rounded-md object-cover" />
              )}
              <h2 className="text-lg font-medium">
                {d.name}
                {d.local_name && <span className="ml-2 text-sm font-normal text-muted">{d.local_name}</span>}
              </h2>
              <p className="text-sm text-muted">{d.description}</p>
              <p className="mt-2 text-xs text-muted">
                {t.versions(d.variants)} · {t.cooks(d.cooks)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Intro({ error }: { error: string | null }) {
  return (
    <section className="card flex flex-col gap-2 bg-accent-soft">
      <h2 className="text-xl font-semibold leading-tight">{t.tagline}</h2>
      <p className="text-sm">
        Every dish on CoCooked is a family tree. Browse and compare versions freely; sign in to log a
        cook, fork a recipe or make your own version.
      </p>
      {error && <p className="text-sm text-accent">{error}</p>}
      <p className="text-sm">
        <Link href="/signup" className="link">Create an account</Link>
        <span className="text-muted"> or </span>
        <Link href="/signin" className="link">sign in</Link>
        <span className="text-muted"> · free, takes a minute</span>
      </p>
    </section>
  );
}
