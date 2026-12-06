import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import type { ImportedRecipe } from "./recipe-import";

// The PRD picks a Haiku-class model for parsing: fast and cheap, and the cook checks every line.
const MODEL = "claude-haiku-5-5";

const Schema = z.object({
  title: z.string().describe("The recipe's name as written; empty if there is none"),
  summary: z.string().describe("One or two sentences from the text about the recipe; empty if none. Never invent."),
  servings: z.number().int().nullable(),
  total_minutes: z.number().int().nullable().describe("Total time in minutes if stated or clearly derivable from stated times; else null"),
  ingredients: z.array(z.string()).describe("One ingredient per item, as written: quantity, unit, ingredient, prep note"),
  steps: z.array(z.string()).describe("One step per item, without numbering"),
});

const SYSTEM = `You turn recipe text that a home cook pasted into structured fields.
Copy the cook's wording. Do not add ingredients, steps, amounts or times that aren't in the text, and don't fix or "improve" the recipe.
Keep the text's language. Put each ingredient on its own item ("2 cloves garlic, minced"); split combined lines like "salt and pepper" into two.
Drop headings, numbering, ads, nutrition panels, links and chatter that isn't part of the recipe.
If the text isn't a recipe, return empty arrays.`;

export const aiImportAvailable = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** Returns null when AI isn't configured or the call fails, so the caller falls back to the rules. */
export async function parseWithAi(text: string): Promise<ImportedRecipe | null> {
  if (!aiImportAvailable()) return null;
  const client = new Anthropic({ timeout: 30_000, maxRetries: 1 });
  try {
    const res = await client.messages.parse({
      model: MODEL,
      max_tokens: 8000,
      output_config: { effort: "low", format: zodOutputFormat(Schema) },
      system: SYSTEM,
      messages: [{ role: "user", content: `<recipe_text>\n${text}\n</recipe_text>` }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) return null;
    const p = res.parsed_output;
    return {
      title: p.title.slice(0, 120),
      summary: p.summary.slice(0, 500),
      servings: p.servings && p.servings > 0 && p.servings <= 100 ? p.servings : null,
      totalMinutes: p.total_minutes && p.total_minutes > 0 && p.total_minutes <= 10000 ? p.total_minutes : null,
      ingredients: p.ingredients.map((s) => s.trim()).filter(Boolean).slice(0, 80),
      steps: p.steps.map((s) => s.trim()).filter(Boolean).slice(0, 60),
      by: "ai",
    };
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) console.warn("paste-a-recipe: rate limited, using rules");
    else if (e instanceof Anthropic.APIError) console.warn(`paste-a-recipe: API error ${e.status}, using rules`);
    else console.warn("paste-a-recipe: AI parse failed, using rules", e);
    return null;
  }
}
