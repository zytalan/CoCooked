import "server-only";
import { formatLine } from "./ingredient-parser";
import { getRecipeLines, type RecipeRow } from "./queries";

export async function editorDefaultsFor(recipe: RecipeRow) {
  const lines = await getRecipeLines(recipe.id);
  return {
    title: recipe.title,
    summary: recipe.summary,
    servings: recipe.servings,
    totalMinutes: recipe.total_minutes,
    difficulty: recipe.difficulty,
    tags: recipe.tags,
    ingredients: lines
      .map((l) => (l.ingredient_id ? formatLine({ quantity: l.quantity, unit: l.unit, name: l.name!, prepNote: l.prep_note, isOptional: l.is_optional }) : l.original_text))
      .join("\n"),
    steps: recipe.steps.map((s) => s.text).join("\n"),
  };
}
