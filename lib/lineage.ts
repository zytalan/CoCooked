/** Fork tree helpers (F5, F11). Works on the recipes of one dish. */

export type TreeRecipe = { id: string; parentId: string | null };

export type TreeNode<T extends TreeRecipe> = T & { children: TreeNode<T>[] };

export function buildTree<T extends TreeRecipe>(recipes: T[]): TreeNode<T>[] {
  const nodes = new Map<string, TreeNode<T>>(recipes.map((r) => [r.id, { ...r, children: [] }]));
  const roots: TreeNode<T>[] = [];
  for (const n of nodes.values()) {
    const parent = n.parentId ? nodes.get(n.parentId) : undefined;
    if (parent) parent.children.push(n);
    else roots.push(n);
  }
  return roots;
}

/** Ancestors from root to the recipe's parent. */
export function ancestry<T extends TreeRecipe>(id: string, byId: Map<string, T>): T[] {
  const out: T[] = [];
  const seen = new Set<string>();
  let cur = byId.get(id)?.parentId ?? null;
  while (cur && !seen.has(cur)) {
    seen.add(cur);
    const r = byId.get(cur);
    if (!r) break;
    out.unshift(r);
    cur = r.parentId;
  }
  return out;
}

/** All descendants of a recipe (not including itself). */
export function descendants<T extends TreeRecipe>(id: string, recipes: T[]): T[] {
  const kids = new Map<string, T[]>();
  for (const r of recipes) {
    if (!r.parentId) continue;
    kids.set(r.parentId, [...(kids.get(r.parentId) ?? []), r]);
  }
  const out: T[] = [];
  const stack = [...(kids.get(id) ?? [])];
  while (stack.length) {
    const r = stack.pop()!;
    out.push(r);
    stack.push(...(kids.get(r.id) ?? []));
  }
  return out;
}
