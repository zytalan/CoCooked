import Link from "next/link";
import { notFound } from "next/navigation";
import { Stars } from "@/components/ui";
import { currentUser, requireUser } from "@/lib/auth";
import { config } from "@/lib/config";
import { formatLine } from "@/lib/ingredient-parser";
import { canSeeDish, getDish, getDishBoard, getRecipeLines } from "@/lib/queries";
import { safetyWarnings } from "@/lib/safety";
import { t } from "@/lib/strings";

const MAX = 4;

export default async function ComparePage({ params, searchParams }: PageProps<"/d/[slug]/compare">) {
  if (!config.publicBrowsing) await requireUser();
  const { slug } = await params;
  const sp = await searchParams;
  const dish = await getDish(slug);
  if (!dish || !canSeeDish(dish, await currentUser())) notFound();
  const board = await getDishBoard(dish);

  const requested = ([] as string[]).concat(sp.ids ?? []);
  const byId = new Map(board.recipes.map((r) => [r.id, r]));
  let picked = requested.filter((id) => byId.has(id)).slice(0, MAX);
  if (picked.length < 2) picked = [...board.ranked, ...board.needsCooks].slice(0, 3).map((r) => r.id);
  const cols = picked.map((id) => byId.get(id)!);
  const lines = await Promise.all(cols.map((c) => getRecipeLines(c.id)));

  // Union of ingredients, in order of first appearance.
  const rows = new Map<string, string>();
  for (const ls of lines)
    for (const l of ls) {
      const key = l.ingredient_id ?? `text:${l.original_text}`;
      if (!rows.has(key)) rows.set(key, l.name ?? l.original_text);
    }

  const cell = (ci: number, key: string) => {
    const matches = lines[ci].filter((l) => (l.ingredient_id ?? `text:${l.original_text}`) === key);
    if (!matches.length) return null;
    return matches
      .map((l) => formatLine({ quantity: l.quantity, unit: l.unit, name: "", prepNote: null, isOptional: l.is_optional }) || "✓")
      .join(" + ");
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm"><Link href={`/d/${slug}`} className="link">← {dish.name}</Link></p>
      <h1 className="text-2xl font-semibold">Compare {dish.name.toLowerCase()} versions</h1>
      <p className="text-sm text-muted">Pick up to {MAX} on the dish page. Highlighted rows differ between versions.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-sm">
          <thead>
            <tr>
              <th className="w-40" />
              {cols.map((c) => (
                <th key={c.id} className="border-b border-line p-2 text-left align-bottom font-medium">
                  <Link href={`/r/${c.id}`} className="hover:text-accent">{c.title}</Link>
                  <div className="text-xs font-normal text-muted">{c.author_name}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="p-2 text-muted">Cooks</td>
              {cols.map((c) => {
                const s = board.stats.get(c.id)!;
                return (
                  <td key={c.id} className="p-2">
                    <Stars value={s.avg} /> <span className="text-muted">{t.cooks(s.cookCount)}</span>
                    {s.score == null && <div className="text-xs text-muted">{t.needsCooks}</div>}
                  </td>
                );
              })}
            </tr>
            <tr>
              <td className="p-2 text-muted">Time · level</td>
              {cols.map((c) => (
                <td key={c.id} className="p-2">
                  {c.total_minutes ? `${c.total_minutes} min` : "—"} · {c.difficulty ? t.difficulty[c.difficulty] : "—"}
                </td>
              ))}
            </tr>
            {[...rows].map(([key, name]) => {
              const vals = cols.map((_, i) => cell(i, key));
              const differs = new Set(vals).size > 1;
              return (
                <tr key={key} className={differs ? "bg-accent-soft" : ""}>
                  <td className="border-t border-line p-2">{name}</td>
                  {vals.map((v, i) => (
                    <td key={i} className="border-t border-line p-2">{v ?? <span className="text-muted">—</span>}</td>
                  ))}
                </tr>
              );
            })}
            <tr>
              <td className="border-t border-line p-2 text-muted">Safety</td>
              {cols.map((c, i) => (
                <td key={c.id} className="border-t border-line p-2 text-xs text-warn-fg">
                  {safetyWarnings(lines[i].map((l) => l.flags ?? []), c.tags)
                    .map((w) => w.split(".")[0])
                    .join(". ") || "—"}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
