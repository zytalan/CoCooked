import Link from "next/link";
import { notFound } from "next/navigation";
import { CookLogForm } from "@/components/cook-log-form";
import { requireUser } from "@/lib/auth";
import { getRecipe } from "@/lib/queries";

export default async function CookedPage({ params }: PageProps<"/r/[id]/cooked">) {
  const { id } = await params;
  await requireUser(`/r/${id}/cooked`);
  const recipe = await getRecipe(id);
  if (!recipe || recipe.status !== "published") notFound();
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4">
      <p className="text-sm"><Link href={`/r/${id}`} className="link">← {recipe.title}</Link></p>
      <h1 className="text-2xl font-semibold">How did it go?</h1>
      <p className="text-sm text-muted">Only logged cooks rank recipes. Your latest log on this version is the one that counts.</p>
      <CookLogForm recipeId={id} />
    </div>
  );
}
