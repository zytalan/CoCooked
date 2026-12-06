import Link from "next/link";
import { notFound } from "next/navigation";
import { RecipeEditor } from "@/components/recipe-editor";
import { requireUser } from "@/lib/auth";
import { editorDefaultsFor } from "@/lib/editor-defaults";
import { getRecipe } from "@/lib/queries";

export default async function ForkPage({ params }: PageProps<"/r/[id]/fork">) {
  const { id } = await params;
  await requireUser(`/r/${id}/fork`);
  const recipe = await getRecipe(id);
  if (!recipe || recipe.status !== "published") notFound();
  const defaults = await editorDefaultsFor(recipe);
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <p className="text-sm"><Link href={`/r/${id}`} className="link">← {recipe.title}</Link></p>
      <h1 className="text-2xl font-semibold">Fork “{recipe.title}”</h1>
      <p className="text-sm text-muted">
        Change what you like. Your version joins the family tree under {recipe.author_name}&apos;s, and needs 3 cooks before it ranks.
      </p>
      <RecipeEditor mode="fork" sourceId={id} defaults={{ ...defaults, title: `${recipe.title} (my version)`, summary: "", sourceNote: "" }} />
    </div>
  );
}
