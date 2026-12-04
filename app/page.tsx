import Link from "next/link";
import { redirect } from "next/navigation";
import { EmailSignIn, SignInForm } from "@/components/auth-forms";
import { authMode, currentIdentity, currentUser } from "@/lib/auth";
import { listDishes } from "@/lib/queries";
import { t } from "@/lib/strings";

const COUNTRIES: Record<string, string> = { CN: "China", JP: "Japan", KR: "Korea", US: "USA", IT: "Italy", FR: "France" };

export default async function Home({ searchParams }: PageProps<"/">) {
  const user = await currentUser();
  if (!user) {
    if (await currentIdentity()) redirect("/welcome");
    const { error } = await searchParams;
    return <Landing error={error ? "Sign-in didn't work. The link may have expired; try again." : null} />;
  }

  const { country } = await searchParams;
  const all = await listDishes();
  const dishes = typeof country === "string" && COUNTRIES[country] ? all.filter((d) => d.country === country) : all;
  return (
    <div className="flex flex-col gap-6">
      <section>
        <h1 className="text-2xl font-semibold">Dishes</h1>
        <p className="text-muted">Pick a dish, compare its versions, cook one, then make it yours.</p>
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
                {d.variants} versions · {t.cooks(d.cooks)}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Landing({ error }: { error: string | null }) {
  return (
    <div className="grid gap-8 sm:grid-cols-[1.4fr_1fr] sm:items-start">
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold leading-tight">{t.tagline}</h1>
        <p className="text-muted">
          Every dish on CoCooked is a family tree. Fork a recipe, change what you like, and let the
          people who actually cook it decide which versions rise.
        </p>
        <p className="text-sm text-muted">CoCooked is invite-only while the founding cooks get started.</p>
      </section>
      <section className="card">
        <h2 className="mb-3 font-medium">Sign in</h2>
        {error && <p className="mb-3 text-sm text-accent">{error}</p>}
        {authMode() === "supabase" ? (
          <EmailSignIn google={process.env.NEXT_PUBLIC_AUTH_GOOGLE === "1"} />
        ) : (
          <SignInForm />
        )}
      </section>
    </div>
  );
}
