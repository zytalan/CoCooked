import Link from "next/link";
import { notFound } from "next/navigation";
import { CookLogForm } from "@/components/cook-log-form";
import { requireUser } from "@/lib/auth";
import { cookLogTagsFor } from "@/lib/config";
import { getDb } from "@/lib/db";
import { getActiveChallengesForDish, getRecipe } from "@/lib/queries";

export default async function CookedPage({ params }: PageProps<"/r/[id]/cooked">) {
  const { id } = await params;
  await requireUser(`/r/${id}/cooked`);
  const recipe = await getRecipe(id);
  if (!recipe || recipe.status !== "published") notFound();
  const db = await getDb();
  const [dish] = await db.query<{ category: string }>("select category from dishes where id = $1", [recipe.dish_id]);
  const challenges = await getActiveChallengesForDish(recipe.dish_id);
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <p className="text-sm"><Link href={`/r/${id}`} className="link">← {recipe.title}</Link></p>
      <h1 className="text-2xl font-semibold">How did it go?</h1>
      <p className="text-sm text-muted">Only logged cooks rank recipes. Your latest log on this version is the one that counts.</p>
      {challenges.map((c) => (
        <p key={c.slug} className="card border-accent text-sm">
          This cook counts toward <Link href={`/challenges/${c.slug}`} className="link">{c.title}</Link> (until {c.ends_on}). Add a photo!
        </p>
      ))}
      <CookLogForm recipeId={id} tags={cookLogTagsFor(dish?.category)} />
    </div>
  );
}
