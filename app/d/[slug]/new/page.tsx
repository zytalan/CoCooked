import Link from "next/link";
import { notFound } from "next/navigation";
import { RecipeEditor } from "@/components/recipe-editor";
import { requireUser } from "@/lib/auth";
import { canSeeDish, getDish } from "@/lib/queries";

export default async function NewVersionPage({ params }: PageProps<"/d/[slug]/new">) {
  const { slug } = await params;
  const user = await requireUser(`/d/${slug}/new`);
  const dish = await getDish(slug);
  if (!dish || !canSeeDish(dish, user) || dish.status === "rejected") notFound();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <p className="text-sm"><Link href={`/d/${slug}`} className="link">← {dish.name}</Link></p>
      <h1 className="text-2xl font-semibold">Your own {dish.name.toLowerCase()}</h1>
      <p className="text-sm text-muted">
        For a version you didn&apos;t start from one on this site, like a family recipe. If you changed someone&apos;s version here,{" "}
        <Link href={`/d/${slug}`} className="link">fork it instead</Link> so they get the credit.
      </p>
      <RecipeEditor
        mode="new"
        sourceId={dish.id}
        defaults={{ title: "", summary: "", servings: null, totalMinutes: null, difficulty: null, tags: [], ingredients: "", steps: "", sourceNote: "" }}
      />
    </div>
  );
}
