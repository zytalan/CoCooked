import Link from "next/link";
import { SignInForm } from "@/components/auth-forms";
import { currentUser } from "@/lib/auth";
import { listDishes } from "@/lib/queries";
import { t } from "@/lib/strings";

export default async function Home() {
  const user = await currentUser();
  if (!user) return <Landing />;

  const dishes = await listDishes();
  return (
    <div className="flex flex-col gap-6">
      <section>
        <h1 className="text-2xl font-semibold">Dishes</h1>
        <p className="text-muted">Pick a dish, compare its versions, cook one, then make it yours.</p>
      </section>
      <ul className="grid gap-3 sm:grid-cols-2">
        {dishes.map((d) => (
          <li key={d.id}>
            <Link href={`/d/${d.slug}`} className="card block hover:border-accent">
              <h2 className="text-lg font-medium">{d.name}</h2>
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

function Landing() {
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
        <SignInForm />
      </section>
    </div>
  );
}
