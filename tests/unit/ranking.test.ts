import { describe, expect, it } from "vitest";
import { config } from "@/lib/config";
import { countedLogs, rankDish, sortRanked, type LogForRanking } from "@/lib/ranking";

const day = (d: number) => new Date(2026, 0, d);
const log = (recipeId: string, userId: string, rating: number, d = 1, status = "visible"): LogForRanking => ({
  recipeId, userId, rating, createdAt: day(d), status,
});

describe("countedLogs", () => {
  it("keeps only the latest log per user and recipe, drops author and hidden logs", () => {
    const authorOf = new Map([["r1", "author"]]);
    const c = countedLogs(
      [log("r1", "u1", 2, 1), log("r1", "u1", 5, 3), log("r1", "author", 5), log("r1", "u2", 1, 1, "hidden")],
      authorOf,
    );
    expect(c).toHaveLength(1);
    expect(c[0].rating).toBe(5);
  });
});

describe("rankDish", () => {
  const recipes = [
    { id: "one-perfect", authorId: "a", publishedAt: day(1), forkCount: 0 },
    { id: "many-good", authorId: "a", publishedAt: day(2), forkCount: 3 },
    { id: "new", authorId: "a", publishedAt: day(5), forkCount: 0 },
    { id: "meh", authorId: "a", publishedAt: day(0), forkCount: 1 },
  ];
  const logs = [
    ...["u1", "u2", "u3"].map((u) => log("one-perfect", u, 5)),
    // 40 cooks averaging 4.6, against a dish whose overall mean is ~4.0
    ...Array.from({ length: 40 }, (_, i) => log("many-good", `v${i}`, i % 5 < 3 ? 5 : 4)),
    ...Array.from({ length: 30 }, (_, i) => log("meh", `w${i}`, 3)),
    log("new", "u1", 5),
  ];

  it("splits recipes with < threshold logs into needs-cooks", () => {
    const { ranked, needsCooks } = rankDish(recipes, logs, null);
    expect(ranked.map((r) => r.id).sort()).toEqual(["many-good", "meh", "one-perfect"]);
    expect(needsCooks.map((r) => r.id)).toEqual(["new"]);
  });

  it("lets many good ratings beat a few perfect ones", () => {
    const { ranked, stats } = rankDish(recipes, logs, null);
    const top = sortRanked(ranked, stats, "top");
    expect(top[0].id).toBe("many-good");
    expect(stats.get("one-perfect")!.avg).toBe(5);
  });

  it("uses the Bayesian formula with C from config", () => {
    const r = [{ id: "x", authorId: "a", publishedAt: day(1), forkCount: 0 }];
    const l = [log("x", "u1", 5), log("x", "u2", 4), log("x", "u3", 3)];
    const { stats } = rankDish(r, l, 2);
    const C = config.ranking.priorWeight;
    expect(stats.get("x")!.score).toBeCloseTo((C * 2 + 12) / (C + 3));
  });

  it("sorts by forks and newest", () => {
    const { ranked, stats } = rankDish(recipes, logs, null);
    expect(sortRanked(ranked, stats, "forked")[0].id).toBe("many-good");
    expect(sortRanked(ranked, stats, "newest")[0].id).toBe("many-good");
  });
});
