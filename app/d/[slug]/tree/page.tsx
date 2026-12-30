import Link from "next/link";
import { notFound } from "next/navigation";
import { currentUser, requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { buildTree, type TreeNode } from "@/lib/lineage";
import { canSeeDish, getDish, getDishBoard, getDishRecipesBrief } from "@/lib/queries";
import { BranchMap } from "@/components/branch-map";
import { t } from "@/lib/strings";
import { branchMap } from "@/lib/tree/dish-branches";

type Brief = Awaited<ReturnType<typeof getDishRecipesBrief>>[number];

export default async function TreePage({ params }: PageProps<"/d/[slug]/tree">) {
  if (!config.publicBrowsing) await requireUser();
  const { slug } = await params;
  const dish = await getDish(slug);
  if (!dish || !canSeeDish(dish, await currentUser())) notFound();
  const [recipes, board] = await Promise.all([getDishRecipesBrief(dish.id), getDishBoard(dish)]);
  const roots = buildTree(recipes);
  const map = branchMap(board, { dish: dish.name });

  function Node({ n }: { n: TreeNode<Brief> }) {
    const s = board.stats.get(n.id);
    return (
      <li className="ml-4 border-l border-line pl-4">
        <div className="py-1.5">
          {n.status === "withdrawn" ? (
            <span className="text-muted line-through">{n.title}</span>
          ) : (
            <Link href={`/r/${n.id}`} className="font-medium hover:text-link">{n.title}</Link>
          )}
          <span className="ml-2 text-sm text-muted">
            {n.author_name}
            {s && ` · ${s.score != null ? `score ${s.score.toFixed(2)}` : t.needsCooks.toLowerCase()} · ${t.cooks(s.cookCount)}`}
          </span>
        </div>
        {n.children.length > 0 && (
          <ul>{n.children.map((c) => <Node key={c.id} n={c} />)}</ul>
        )}
      </li>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm"><Link href={`/d/${slug}`} className="link">← {dish.name}</Link></p>
      <h1 className="text-[30px]">{dish.name}: {t.familyTree.toLowerCase()}</h1>
      <div className="td-night-panel overflow-hidden px-1 py-3 md:px-4" data-surface="night">
        <BranchMap svg={map.svg} svgPhone={map.svgPhone} peek={map.peek} label={`${dish.name} branch map`} />
      </div>
      <h2 className="text-[22px]">Every version</h2>
      <ul className="-ml-4">{roots.map((r) => <Node key={r.id} n={r} />)}</ul>
    </div>
  );
}
