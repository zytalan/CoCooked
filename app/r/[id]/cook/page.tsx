import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CookMode } from "@/components/cook-mode";
import { currentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { canSeeDish, getDish, getIngredientInfo, getRecipe, getRecipeLines } from "@/lib/queries";
import { safetyWarnings } from "@/lib/safety";

export const metadata: Metadata = { title: "Cook mode" };

export default async function CookPage({ params, searchParams }: PageProps<"/r/[id]/cook">) {
  const { id } = await params;
  const sp = await searchParams;
  const recipe = await getRecipe(id);
  if (!recipe || recipe.status !== "published") notFound();
  const db = await getDb();
  const [{ slug }] = await db.query<{ slug: string }>("select slug from dishes where id = $1", [recipe.dish_id]);
  const dish = (await getDish(slug))!;
  if (!canSeeDish(dish, await currentUser())) notFound();
  const [lines, info] = await Promise.all([getRecipeLines(id), getIngredientInfo()]);
  const serves = Number(sp.serves);
  return (
    <CookMode
      recipeId={id}
      title={recipe.title}
      baseServings={recipe.servings}
      initialServings={Number.isInteger(serves) && serves > 0 && serves <= 100 ? serves : recipe.servings}
      ingredients={lines.map((l) => {
        const ing = l.ingredient_id ? info.byId.get(l.ingredient_id) : undefined;
        return {
          text: l.original_text,
          optional: l.is_optional,
          grocery: { name: ing?.name ?? null, text: l.original_text, quantity: l.quantity, unit: l.unit, category: ing?.category ?? null, staple: ing?.is_staple ?? false, optional: l.is_optional },
        };
      })}
      steps={recipe.steps.map((s) => s.text)}
      warnings={safetyWarnings(lines.map((l) => l.flags ?? []), recipe.tags)}
    />
  );
}
