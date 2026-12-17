import type { BranchRow } from "@/components/branch-list";
import type { PeekInfo } from "@/components/branch-map";
import { config } from "@/lib/config";
import type { getDishBoard } from "@/lib/queries";
import { photoUrl } from "@/lib/storage";
import { renderLitBranches, type TreeVersion } from "./lit-branches";

type Board = Awaited<ReturnType<typeof getDishBoard>>;

/** Rows for the branch list, in the shape the list component wants. */
export function branchRows(board: Board, opts: { dim?: (id: string) => boolean } = {}): BranchRow[] {
  const rankAt = config.ranking.needsCooksBelow;
  return board.recipes.map((r) => {
    const s = board.stats.get(r.id);
    const cooks = s?.cookCount ?? 0;
    return {
      id: r.id,
      parentId: r.parent_id,
      title: r.title,
      cooks,
      avg: s?.avg ?? null,
      ranked: (s?.n ?? 0) >= rankAt,
      top: r.id === board.topId,
      author: r.author_name,
      note: board.differences.get(r.id)?.join(" · ") || (r.parent_id ? null : "the original"),
      dim: opts.dim?.(r.id) ?? false,
    };
  });
}

/** The night branch map: SVG string plus what the photo card shows for each version. */
export function branchMap(board: Board, o: { dish: string; origin?: string | null; width?: number; height?: number; phoneHeight?: number }) {
  const rankAt = config.ranking.needsCooksBelow;
  const versions: TreeVersion[] = board.recipes.map((r) => {
    const s = board.stats.get(r.id);
    const cooks = s?.cookCount ?? 0;
    const ranked = (s?.n ?? 0) >= rankAt;
    return {
      id: r.id,
      parentId: r.parent_id,
      title: r.title,
      cooks,
      score: ranked ? s?.avg ?? null : null,
      // one paper crane per cook (the renderer shows up to 5, then "+n")
      tags: Array.from({ length: cooks }, () => ({})),
    };
  });
  const draw = (width: number, height: number, id: string) => renderLitBranches(versions, {
    surface: "night",
    width,
    height,
    labels: true,
    animate: true,
    id,
    rankAt,
    dish: o.dish,
    originLabel: o.origin ? `${o.origin} · the original` : "The original",
    hrefFor: (id) => `/r/${id}`,
    twistHref: (id) => `/r/${id}/fork`,
    twistOn: board.topId ?? board.recipes[0]?.id ?? null,
    background: "#14100C",
  });
  const n = versions.length;
  // drawn at the size it is shown, so labels stay at 13px or more
  const svg = draw(o.width ?? 960, o.height ?? Math.min(760, 400 + n * 28), o.width ? "hero-map" : "dish-map");
  const svgPhone = draw(360, o.phoneHeight ?? Math.min(720, 440 + n * 34), o.width ? "hero-map-phone" : "dish-map-phone");
  const peek: Record<string, PeekInfo> = {};
  for (const r of board.recipes) {
    const s = board.stats.get(r.id);
    const cooks = s?.cookCount ?? 0;
    peek[r.id] = {
      title: r.title,
      meta: `${cooks === 0 ? "Not cooked yet" : `${cooks} cook${cooks === 1 ? "" : "s"}`} · by ${r.author_name}`,
      photo: photoUrl(r.photo_path),
    };
  }
  return { svg, svgPhone, peek };
}
