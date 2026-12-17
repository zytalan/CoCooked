import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

/** One version as a row of the dish's branch list. */
export type BranchRow = {
  id: string;
  parentId: string | null;
  title: string;
  cooks: number;
  avg: number | null;
  ranked: boolean;
  top: boolean;
  author: string;
  note?: string | null;
  dim?: boolean;
  extra?: ReactNode;
  /** Shown at the row's end, before Twist (e.g. a compare checkbox). */
  aside?: ReactNode;
  /** "You are here": the row gets the selected tint and its light gets an accent ring. */
  current?: boolean;
};

type Node = BranchRow & { children: Node[] };

/** Family order: under each version, ranked twists first (best rated), then the rest by publish order. */
function tree(rows: BranchRow[]): Node[] {
  const byId = new Map<string, Node>(rows.map((r) => [r.id, { ...r, children: [] }]));
  const roots: Node[] = [];
  for (const n of byId.values()) {
    const p = n.parentId ? byId.get(n.parentId) : undefined;
    (p ? p.children : roots).push(n);
  }
  const order = (a: Node, b: Node) => Number(b.ranked) - Number(a.ranked) || (a.ranked && b.ranked ? (b.avg ?? 0) - (a.avg ?? 0) : 0);
  const sort = (ns: Node[]) => {
    ns.sort(order);
    ns.forEach((n) => sort(n.children));
  };
  sort(roots);
  return roots;
}

/** The light at a version's tip: an unlit bead with no cooks; a warm bulb that grows with each cook. */
export function VersionLight({ cooks, top, rankAt, fresh }: { cooks: number; top?: boolean; rankAt: number; fresh?: boolean }) {
  const step = Math.min(cooks, rankAt);
  const glow = cooks === 0 ? undefined : top ? "var(--td-glow-top)" : `var(--td-glow-${Math.min(3, step)})`;
  return (
    <span
      aria-hidden="true"
      className={`td-light ${cooks === 0 ? "td-light--unlit" : "td-light--lit"} ${top ? "td-light--top" : ""} ${fresh ? "td-light--new" : ""}`}
      style={glow ? ({ "--glow": glow } as CSSProperties) : undefined}
    />
  );
}

export function BranchList({ rows, rankAt, twistHref, more }: { rows: BranchRow[]; rankAt: number; twistHref: (id: string) => string; more?: Record<string, ReactNode> }) {
  const roots = tree(rows);
  const meta = (r: BranchRow) => {
    const parts: ReactNode[] = [];
    if (r.ranked && r.avg != null) parts.push(<span key="s">★ {r.avg.toFixed(1)}</span>);
    parts.push(
      <span key="c">
        {r.cooks === 0 ? `New · needs ${rankAt} cooks` : `${r.cooks} cook${r.cooks === 1 ? "" : "s"}`}
        {r.cooks > 0 && r.cooks < rankAt ? ` · needs ${rankAt - r.cooks} more` : ""}
      </span>,
    );
    parts.push(<span key="a">by {r.author}</span>);
    if (r.note) parts.push(<span key="n">{r.note}</span>);
    return parts.flatMap((p, i) => (i ? [<span key={`d${i}`} aria-hidden="true"> · </span>, p] : [p]));
  };
  const render = (ns: Node[], depth: number): ReactNode => (
    <ul className={depth === 0 ? "td-branches" : "td-twigs"}>
      {ns.map((n) => (
        <li key={n.id} className={`td-branch ${n.dim ? "opacity-50" : ""}`}>
          <div className={`td-row group ${n.current ? "td-row--current" : ""}`} aria-current={n.current ? "page" : undefined}>
            <VersionLight cooks={n.cooks} top={n.top} rankAt={rankAt} />
            <div className="min-w-0 flex-1">
              <Link href={`/r/${n.id}`} className="td-row-title">{n.title}</Link>
              <p className="text-[13px] leading-snug text-muted">{meta(n)}</p>
              {n.top && <p className="text-[13px] font-semibold text-good">Top version</p>}
              {n.extra}
            </div>
            {n.aside}
            <Link href={twistHref(n.id)} className="td-twist" title={`Twist ${n.title}`}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                <path d="M8 21V4" />
                <path d="M8 15c0-4 8-3.5 8-8.5" />
                <circle cx="16.5" cy="5" r="1.6" fill="currentColor" stroke="none" />
              </svg>
              <span className="sr-only sm:not-sr-only">Twist</span>
            </Link>
          </div>
          {n.children.length > 0 && render(n.children, depth + 1)}
          {more?.[n.id] && (
            <ul className="td-twigs">
              <li className="td-branch td-branch--more">
                <div className="td-row text-[14px] text-muted">{more[n.id]}</div>
              </li>
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
  return render(roots, 0);
}
