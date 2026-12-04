/**
 * D2: Bayesian average of cook-log ratings.
 *   score = (C × m + Σ ratings) / (C + n)
 * Only counted logs: latest per (user, recipe), not by the recipe's author,
 * not hidden. Recipes with n < needsCooksBelow go to "Needs cooks".
 */
import { config } from "./config";

export type LogForRanking = {
  recipeId: string;
  userId: string;
  rating: number;
  createdAt: Date | string;
  status: string;
};

export type RecipeForRanking = {
  id: string;
  authorId: string;
  publishedAt: Date | string;
  forkCount: number;
};

export type RecipeStats = {
  n: number;
  avg: number | null;
  score: number | null;
  /** All visible logs, counted or not. */
  cookCount: number;
};

export function countedLogs(logs: LogForRanking[], authorOf: Map<string, string>) {
  const latest = new Map<string, LogForRanking>();
  for (const l of logs) {
    if (l.status !== "visible") continue;
    if (authorOf.get(l.recipeId) === l.userId) continue;
    const k = `${l.userId}:${l.recipeId}`;
    const prev = latest.get(k);
    if (!prev || new Date(l.createdAt) > new Date(prev.createdAt)) latest.set(k, l);
  }
  return [...latest.values()];
}

/**
 * @param dishLogs logs on recipes of one dish
 * @param globalMean mean rating over all counted logs on the site (or null)
 */
export function rankDish<R extends RecipeForRanking>(
  recipes: R[],
  dishLogs: LogForRanking[],
  globalMean: number | null,
) {
  const { priorWeight: C, needsCooksBelow, dishPriorMinLogs, defaultPrior } = config.ranking;
  const authorOf = new Map(recipes.map((r) => [r.id, r.authorId]));
  const counted = countedLogs(dishLogs, authorOf);

  const dishMean = counted.length
    ? counted.reduce((s, l) => s + l.rating, 0) / counted.length
    : null;
  const m =
    counted.length >= dishPriorMinLogs && dishMean != null
      ? dishMean
      : (globalMean ?? dishMean ?? defaultPrior);

  const stats = new Map<string, RecipeStats>();
  for (const r of recipes) {
    const mine = counted.filter((l) => l.recipeId === r.id);
    const n = mine.length;
    const sum = mine.reduce((s, l) => s + l.rating, 0);
    stats.set(r.id, {
      n,
      avg: n ? sum / n : null,
      score: n >= needsCooksBelow ? (C * m + sum) / (C + n) : null,
      cookCount: dishLogs.filter((l) => l.recipeId === r.id && l.status === "visible").length,
    });
  }

  const ranked = recipes.filter((r) => stats.get(r.id)!.n >= needsCooksBelow);
  const needsCooks = recipes
    .filter((r) => stats.get(r.id)!.n < needsCooksBelow)
    .sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));

  return { stats, ranked, needsCooks, prior: m };
}

export type SortMode = "top" | "newest" | "forked";

export function sortRanked<R extends RecipeForRanking>(
  recipes: R[],
  stats: Map<string, RecipeStats>,
  mode: SortMode,
) {
  const s = [...recipes];
  if (mode === "newest") s.sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
  else if (mode === "forked") s.sort((a, b) => b.forkCount - a.forkCount);
  else
    s.sort((a, b) => {
      const x = stats.get(a.id)!;
      const y = stats.get(b.id)!;
      return (y.score ?? 0) - (x.score ?? 0) || y.cookCount - x.cookCount;
    });
  return s;
}

export function globalMeanOf(logs: LogForRanking[], authorOf: Map<string, string>) {
  const c = countedLogs(logs, authorOf);
  return c.length ? c.reduce((s, l) => s + l.rating, 0) / c.length : null;
}
