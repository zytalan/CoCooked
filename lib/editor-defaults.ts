import "server-only";
import { licenceInfo } from "./config";
import { photoUrl } from "./storage";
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
    // As the author wrote them ("3 cloves garlic"), not the canonical name.
    ingredients: lines.map((l) => l.original_text).join("\n"),
    steps: recipe.steps.map((s) => s.text).join("\n"),
    sourceNote: recipe.source_note ?? "",
    photo: photoUrl(recipe.photo_path),
    licenceLabel: licenceInfo(recipe.licence).label,
  };
}
