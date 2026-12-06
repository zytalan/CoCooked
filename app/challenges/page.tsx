import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { listDishes, listChallenges, type Challenge } from "@/lib/queries";
import { NewChallengeForm } from "@/components/new-challenge-form";

export const metadata: Metadata = {
  title: "Weekly challenges",
  description: "Cook the same dish as everyone else this week, pick a version, and log how it went.",
};

function Card({ c, label }: { c: Challenge; label?: string }) {
  return (
    <li>
      <Link href={`/challenges/${c.slug}`} className="card flex gap-3 hover:border-accent">
        {c.hero_photo_path && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.hero_photo_path} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-md object-cover" />
        )}
        <span className="flex-1">
          {label && <span className="block text-xs font-medium uppercase tracking-wide text-accent">{label}</span>}
          <span className="block font-medium">{c.title}</span>
          <span className="text-sm text-muted">{c.dish_name} · {c.starts_on} to {c.ends_on} · {c.entries} cooked</span>
        </span>
      </Link>
    </li>
  );
}

export default async function ChallengesPage() {
  const [{ current, upcoming, past }, user] = await Promise.all([listChallenges(), currentUser()]);
  const dishes = user?.role === "admin" ? await listDishes() : [];
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-semibold">Weekly challenges</h1>
        <p className="text-sm text-muted">
          One dish a week. Pick any version (or write your own), cook it, and log it with a photo. Every cook log of that dish
          dated inside the week counts.
        </p>
      </header>
      {current.length === 0 && upcoming.length === 0 && past.length === 0 && <p className="text-sm text-muted">No challenges yet.</p>}
      {current.length > 0 && <ul className="flex flex-col gap-2">{current.map((c) => <Card key={c.id} c={c} label="On now" />)}</ul>}
      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-2 font-medium">Coming up</h2>
          <ul className="flex flex-col gap-2">{upcoming.map((c) => <Card key={c.id} c={c} />)}</ul>
        </section>
      )}
      {past.length > 0 && (
        <section>
          <h2 className="mb-2 font-medium">Past</h2>
          <ul className="flex flex-col gap-2">{past.map((c) => <Card key={c.id} c={c} />)}</ul>
        </section>
      )}
      {user?.role === "admin" && <NewChallengeForm dishes={dishes.map((d) => ({ slug: d.slug, name: d.name }))} />}
    </div>
  );
}
