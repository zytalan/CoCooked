import Link from "next/link";
import { notFound } from "next/navigation";
import { RecipeEditor } from "@/components/recipe-editor";
import { requireUser } from "@/lib/auth";
import { editorDefaultsFor } from "@/lib/editor-defaults";
import { getIngredientInfo, getRecipe, getRecipeLines } from "@/lib/queries";
import { goalById, planGoal, planSummary, rewriteSteps } from "@/lib/substitutions";

export default async function ForkPage({ params, searchParams }: PageProps<"/r/[id]/fork">) {
  const { id } = await params;
  const { make } = await searchParams;
  const goal = typeof make === "string" ? goalById(make) : null;
  await requireUser(`/r/${id}/fork${goal ? `?make=${goal.id}` : ""}`);
  const recipe = await getRecipe(id);
  if (!recipe || recipe.status !== "published") notFound();
  const defaults = await editorDefaultsFor(recipe);

  // "Make it vegan / alcohol-free / …": a draft fork with the curated swaps applied.
  let draft = { ...defaults, title: `${recipe.title} (my version)`, summary: "", sourceNote: "" };
  let plan = null;
  if (goal) {
    const [lines, info] = await Promise.all([getRecipeLines(id), getIngredientInfo()]);
    plan = planGoal(goal, lines, info.byId, info.byName);
    draft = {
      ...draft,
      title: `${recipe.title} (${goal.id === "no-raw-egg" ? "pasteurized eggs" : goal.label})`.slice(0, 120),
      summary: planSummary(plan),
      ingredients: plan.lines.join("\n"),
      steps: rewriteSteps(recipe.steps.map((s) => s.text), plan.swaps).join("\n"),
      tags: [...new Set([...defaults.tags, goal.id === "no-raw-egg" ? "pasteurized-eggs" : goal.id, "untested-swap"])],
    };
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <p className="text-sm"><Link href={`/r/${id}`} className="link">← {recipe.title}</Link></p>
      <h1 className="text-2xl font-semibold">
        {goal ? `Make “${recipe.title}” ${goal.id === "no-raw-egg" ? "with pasteurized eggs" : goal.label}` : `Twist “${recipe.title}”`}
      </h1>
      {plan ? (
        <section className="card flex flex-col gap-2 text-sm" aria-label="Swaps in this draft">
          <p>
            This is a draft with swaps from our list filled in. Read it through, fix anything that doesn&apos;t fit this dish,
            and publish only if you&apos;d cook it. It shows as untested until someone logs a cook.
          </p>
          {plan.swaps.length > 0 && (
            <ul className="flex flex-col gap-1">
              {plan.swaps.map((s) => (
                <li key={s.from}>
                  <span className="text-muted line-through">{s.from}</span> → {s.to.join(" + ")}
                  {s.note && <span className="block text-xs text-muted">{s.note}</span>}
                  {s.safety && <span className="block text-xs text-warn-fg">⚠ {s.safety}</span>}
                </li>
              ))}
            </ul>
          )}
          {plan.unresolved.length > 0 && (
            <p className="text-accent">
              No swap yet for: {plan.unresolved.join("; ")}. Replace {plan.unresolved.length === 1 ? "it" : "them"} yourself before publishing.
            </p>
          )}
          {plan.unmatched > 0 && (
            <p className="text-muted">
              {plan.unmatched} line{plan.unmatched === 1 ? " isn't" : "s aren't"} in our ingredient list, so we couldn&apos;t check {plan.unmatched === 1 ? "it" : "them"}.
            </p>
          )}
          <p className="text-xs text-warn-fg">⚠ {goal!.warning}</p>
        </section>
      ) : (
        <p className="text-sm text-muted">
          Change what you like. Your version joins the family tree under {recipe.author_name}&apos;s, and needs 3 cooks before it ranks.
        </p>
      )}
      <RecipeEditor mode="fork" sourceId={id} defaults={draft} />
    </div>
  );
}
