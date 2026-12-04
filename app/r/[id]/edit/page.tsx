import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { RecipeEditor } from "@/components/recipe-editor";
import { requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { editorDefaultsFor } from "@/lib/editor-defaults";
import { getRecipe } from "@/lib/queries";

export default async function EditPage({ params }: PageProps<"/r/[id]/edit">) {
  const { id } = await params;
  const user = await requireUser(`/r/${id}/edit`);
  const recipe = await getRecipe(id);
  if (!recipe || recipe.status !== "published") notFound();
  if (recipe.author_id !== user.id || !config.allowRecipeEdits) redirect(`/r/${id}`);
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <p className="text-sm"><Link href={`/r/${id}`} className="link">← {recipe.title}</Link></p>
      <h1 className="text-2xl font-semibold">Edit your version</h1>
      <p className="text-sm text-muted">Saving makes revision {recipe.revision + 1}. Earlier cook logs stay and are marked as rating an earlier revision.</p>
      <RecipeEditor mode="edit" sourceId={id} defaults={await editorDefaultsFor(recipe)} />
    </div>
  );
}
