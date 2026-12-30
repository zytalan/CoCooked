/**
 * Lit branches — TwistDish's signature graphic (WO-1, brand contract v1, 2026-12-16).
 *
 * A dish is a branch system drawn in hairlines; every version is a point on it.
 * - Cooking lights it: 0 cooks = unlit bead; 1 / 2 / 3+ cooks = a warm bulb whose glow grows.
 *   Day (paper): 6 / 10 / 14px, top-ranked 20px. Night (contract v1.1): 10 / 16 / 22px, top-ranked 32px,
 *   each with a faint second bloom at 2x the radius (0.12 opacity) so it reads like a wall light (ref 1).
 *   The top-ranked version twinkles.
 * - Cooks hang on it: each cook log is a small origami crane (lighter wing facet, darker body facet) on a
 *   thread, hanging from the branch that leads to its version (max 5 shown, then "+n").
 *   Crane size: `craneSize` option, default 11px on day, 15px on night (hero, map, OG).
 *
 * WO-1b (2026-12-17): v1.1 night glow + second bloom, crane size option, top-facet tints from the tokens.
 * - "Twist this" is a short dashed sprig with an unlit ghost bead.
 *
 * Pure and dependency-free. `renderLitBranches` returns one SVG string with inline CSS: the light-up
 * (light travels root→tips via stroke-dashoffset, tips switch on in family order), tag sway and twinkle are
 * CSS keyframes; lineage hover/focus highlighting is CSS `:has()`; no JS needed.
 *
 * Layout adapted from lib/tree/family-tree.ts (branch claude/project-thread-1yo087): contiguous column ranges
 * per subtree so branches never cross, middle-out sibling order, zig-zag chains, a 65° climb cap, the
 * "branch map" reading (each version's point sits at its fork) and greedy collision-checked labels.
 */

export type TreeVersion = {
  id: string;
  parentId: string | null;
  title: string;
  cooks: number;
  /** Average rating (shown once ranked). */
  score?: number | null;
  /** Cook logs. `color` is a paper colour name (terracotta, herb, butter, sky, rose) or one of their hexes;
   *  anything else snaps to the nearest paper colour. `label` becomes the tag's tooltip (the cook's note). */
  tags?: { color?: string; label?: string }[];
};

export type LitOptions = {
  surface: "day" | "night";
  width: number;
  height: number;
  labels: boolean;
  highlightId?: string | null;
  animate: boolean;
  /** DOM id of the <svg> (scopes the CSS). Default "lb". */
  id?: string;
  /** Version that shows the dashed "Twist this" sprig. Default: none. */
  twistOn?: string | null;
  /** Cooks a version needs before it is ranked / fully lit. Default 3. */
  rankAt?: number;
  /** Small caps line above the original's name, e.g. "Italy · the original". */
  originLabel?: string;
  /** Dish name, for the accessible title. */
  dish?: string;
  /** Link for each version; without it versions are focusable groups. */
  hrefFor?: (id: string) => string;
  twistHref?: (id: string) => string;
  /** Colour behind the graphic (bead fill + text halo). Default: paper (day) / night. */
  background?: string;
  /** Above this many versions only the `maxLabels` most-cooked get a visible name (all keep a tooltip). */
  maxLabels?: number;
  /** Hang a paper crane per cook. Off by default (Alan, 2026-12-17: lights only). */
  cranes?: boolean;
  /** Crane size in px, nose to tail (each crane varies +0/+1 px). Default 11 (day) / 15 (night, hero, map). */
  craneSize?: number;
};

/** Brand contract v1 — every value copied exactly. */
export const LIT = {
  day: {
    paper: "#FBF6EC", card: "#FFFDF8", paperDeep: "#F3EADA", ink: "#2B211B", muted: "#6B5D52",
    line: "#E6DAC6", branch: "#BDAC98", accent: "#B4532A", link: "#8F3E1D", herb: "#4E6B3A", butter: "#F2C14E",
  },
  night: {
    night: "#14100C", raised: "#1E1813", line: "#3A2F27", branch: "#5C4B3E", ink: "#F4EDE2", muted: "#B9AC9C", accent: "#E07A4F",
  },
  light: { core: "#FFF3D6", bulb: "#FFD27A", halo: "#F2B84B", haloFrom: 0.55, haloTo: 0 },
  /** Day glow radius by cooks: 0 → 0, 1 → 6, 2 → 10, 3+ → 14, top-ranked → 20 (+ slow twinkle). */
  glow: [0, 6, 10, 14] as const,
  glowTop: 20,
  /** Night glow radius (v1.1): 1 → 10, 2 → 16, 3+ → 22, top-ranked → 32, plus a second bloom at 2x radius, .12 opacity. */
  glowNight: [0, 10, 16, 22] as const,
  glowNightTop: 32,
  bloom2: { scale: 2, opacity: 0.12 },
  /** Default crane size (px) per surface (v1.1: day/UI 10–12, night hero/map/OG 14–16). */
  crane: { day: 11, night: 15 },
  paper: { terracotta: "#C8643A", herb: "#6E8B57", butter: "#E9B949", sky: "#7C9BB5", rose: "#D49A93" } as Record<string, string>,
  /** Lighter top (wing) facet of each paper colour (v1.1 tokens). */
  paperTint: { "#C8643A": "#D99375", "#6E8B57": "#9AAE89", "#E9B949": "#F0CE80", "#7C9BB5": "#A3B9CB", "#D49A93": "#E1B8B3" } as Record<string, string>,
  motion: { stagger: 60, total: 900, ease: "cubic-bezier(.2,.7,.2,1)", hover: 200, sway: 6000, swayDeg: 2, twinkle: 3200 },
  stroke: 1.5,
  strokeMini: 1,
  minText: 13,
};

// ---------------------------------------------------------------- small helpers

type P = { x: number; y: number };
type Box = { x: number; y: number; w: number; h: number };

const n1 = (v: number) => (Math.round(v * 10) / 10).toString();
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function cubic(c: P[], t: number): P {
  const u = 1 - t;
  return {
    x: u * u * u * c[0].x + 3 * u * u * t * c[1].x + 3 * u * t * t * c[2].x + t * t * t * c[3].x,
    y: u * u * u * c[0].y + 3 * u * u * t * c[1].y + 3 * u * t * t * c[2].y + t * t * t * c[3].y,
  };
}
const norm = (p: P): P => {
  const l = Math.hypot(p.x, p.y) || 1;
  return { x: p.x / l, y: p.y / l };
};
const hit = (a: Box, b: Box, m = 0) => a.x - m < b.x + b.w && b.x - m < a.x + a.w && a.y - m < b.y + b.h && b.y - m < a.y + a.h;
const circleHitsBox = (cx: number, cy: number, r: number, b: Box) => {
  const nx = Math.max(b.x, Math.min(cx, b.x + b.w));
  const ny = Math.max(b.y, Math.min(cy, b.y + b.h));
  return (cx - nx) ** 2 + (cy - ny) ** 2 < r * r;
};

function mix(hex: string, to: string, f: number): string {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const ch = (s: number) => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f);
  return "#" + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1).toUpperCase();
}

/** Snap any requested tag colour to one of the five paper colours (contract "never" rule 3). */
export function paperColour(c: string | undefined, fallbackSeed: string): string {
  const names = Object.keys(LIT.paper);
  if (c && LIT.paper[c.toLowerCase()]) return LIT.paper[c.toLowerCase()];
  if (c && /^#[0-9a-f]{6}$/i.test(c)) {
    const v = parseInt(c.slice(1), 16);
    let best = names[0];
    let bd = Infinity;
    for (const k of names) {
      const w = parseInt(LIT.paper[k].slice(1), 16);
      const d = (((v >> 16) & 255) - ((w >> 16) & 255)) ** 2 + (((v >> 8) & 255) - ((w >> 8) & 255)) ** 2 + ((v & 255) - (w & 255)) ** 2;
      if (d < bd) (bd = d), (best = k);
    }
    return LIT.paper[best];
  }
  return LIT.paper[names[hash(fallbackSeed) % names.length]];
}

/** Inverse of cubic-bezier(.2,.7,.2,1): time fraction at which the eased progress reaches `p`. */
function easeInverse(p: number): number {
  const bx = (t: number) => 3 * (1 - t) ** 2 * t * 0.2 + 3 * (1 - t) * t * t * 0.2 + t ** 3;
  const by = (t: number) => 3 * (1 - t) ** 2 * t * 0.7 + 3 * (1 - t) * t * t * 1 + t ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (by(m) < p) lo = m;
    else hi = m;
  }
  return bx((lo + hi) / 2);
}

/** At most two lines, split where the two lines come out most even (no lonely last word). */
function wrap(title: string, max: number): string[] {
  if (title.length <= max) return [title];
  const words = title.split(" ");
  let best: string[] | null = null;
  let score = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const sc = Math.max(a.length, b.length) + (a.endsWith(",") ? -2 : 0);
    if (a.length <= max + 2 && sc < score) (score = sc), (best = [a, b]);
  }
  if (!best) return [title.slice(0, max - 1) + "…"];
  if (best[1].length > max + 4) best[1] = best[1].slice(0, max + 3).trimEnd() + "…";
  return best;
}

/** Rough text widths for Source Sans 3 (the browser check in the demo measures the real ones). */
const W_NAME = 7.6; // 15px / 600
const W_META = 6.5; // 13px / 400
const W_CAPS = 8.6; // 13px / 600 caps, .08em tracking

// ---------------------------------------------------------------- layout

type N = {
  v: TreeVersion | null; // null = the origin (where the stalk starts)
  key: string;
  children: N[];
  parent: N | null;
  size: number;
  depth: number;
  col: number;
  side: number;
  x: number;
  y: number;
  order: number;
  dIn: P; // direction the branch arrives with
  dist: number; // along the branches from the origin
};

export type Edge = { to: string; key: string; c: P[]; len: number; classes: string[] };
export type Tag = { version: string; x: number; y: number; thread: number; size: number; flip: number; color: string; label?: string; i: number };
export type Label = { version: string; lines: string[]; caps: string | null; meta: string | null; box: Box; anchor: "start" | "end" | "middle"; tx: number };
export type Bulb = {
  id: string; key: string; title: string; cooks: number; score: number | null; x: number; y: number;
  glow: number; top: boolean; ranked: boolean; t: number; ancestors: string[];
};
export type LitLayout = {
  width: number; height: number; edges: Edge[]; bulbs: Bulb[]; tags: Tag[]; more: { version: string; x: number; y: number; text: string }[];
  labels: Label[]; ghost: { from: P; c: P[]; bead: P; label: Box; anchor: "start" | "end"; tx: number; parent: string } | null;
  traces: { key: string; c: P[]; start: number; dur: number; end: number }[];
  overlaps: string[];
  scale: number;
};

const BEAD_R = 3.5;
const BULB_R = 4;

function stageMeta(v: TreeVersion, rankAt: number): string {
  if (v.cooks >= rankAt) return v.score != null ? `★ ${v.score.toFixed(1)} · ${v.cooks} cooks` : `Ranked · ${v.cooks} cooks`;
  if (v.cooks > 0) return `${v.cooks} cook${v.cooks === 1 ? "" : "s"} · needs ${rankAt - v.cooks} more`;
  return `New · needs ${rankAt} cooks`;
}
const glowFor = (cooks: number, top: boolean, surface: "day" | "night" = "day") =>
  surface === "night"
    ? top ? LIT.glowNightTop : LIT.glowNight[Math.min(3, Math.max(0, cooks))]
    : top ? LIT.glowTop : LIT.glow[Math.min(3, Math.max(0, cooks))];

export function layoutLitBranches(versions: TreeVersion[], o: LitOptions): LitLayout {
  if (!versions.length) throw new Error("layoutLitBranches: no versions");
  const rankAt = o.rankAt ?? 3;

  // Fit loop: lay out at a geometry scale, measure everything (labels don't scale), adjust, repeat.
  let gx = 1;
  let gy = 1;
  let best: LitLayout | null = null;
  const pad = 20;
  for (let iter = 0; iter < 8; iter++) {
    const L = layoutOnce(versions, o, rankAt, gx, gy);
    const b = L.bounds;
    const fx = (o.width - pad * 2) / b.w;
    const fy = (o.height - pad * 2) / b.h;
    best = L.finish(o.width, o.height, b);
    if (fx >= 0.98 && fy >= 0.98 && fx < 1.06 && fy < 1.06) break;
    // grow or shrink the geometry; keep branches from getting too long or too cramped
    gx = Math.max(0.42, Math.min(2.6, gx * Math.pow(fx, 0.85)));
    gy = Math.max(0.42, Math.min(2.1, gy * Math.pow(fy, 0.85)));
    // keep it proportioned (phones may run tall, wide screens may not run flat)
    if (gx > gy * 2) gx = gy * 2;
    if (gy > gx * 3) gy = gx * 3;
  }
  return best!;
}

function layoutOnce(versions: TreeVersion[], o: LitOptions, rankAt: number, gx: number, gy: number) {
  const LEVEL = 92 * gy;
  const SLOT = 78 * gx;
  const byId = new Map<string, N>();
  versions.forEach((v, i) =>
    byId.set(v.id, { v, key: "v" + i, children: [], parent: null, size: 1, depth: 0, col: 0, side: 0, x: 0, y: 0, order: 0, dIn: { x: 0, y: -1 }, dist: 0 }),
  );
  const origin: N = { v: null, key: "o", children: [], parent: null, size: 0, depth: -1, col: 0, side: 0, x: 0, y: 0, order: -1, dIn: { x: 0, y: -1 }, dist: 0 };
  for (const nd of byId.values()) {
    const p = nd.v!.parentId ? byId.get(nd.v!.parentId) : undefined;
    nd.parent = p ?? origin;
    nd.parent.children.push(nd);
  }
  const visit = (nd: N, depth: number) => {
    nd.depth = depth;
    nd.size = nd.v ? 1 : 0;
    for (const c of nd.children) {
      visit(c, depth + 1);
      nd.size += c.size;
    }
  };
  visit(origin, -1);
  // middle-out: biggest subtree is the leader and stays central
  const arrange = (nd: N) => {
    const bySize = [...nd.children].sort((a, b) => b.size - a.size || a.key.localeCompare(b.key));
    const sorted = bySize.length ? [bySize[0], ...bySize.slice(1).reverse()] : bySize;
    const out: N[] = [];
    sorted.forEach((c, i) => (i % 2 === 0 ? out.push(c) : out.unshift(c)));
    nd.children = out;
    nd.children.forEach(arrange);
  };
  arrange(origin);
  // family order (pre-order)
  let ord = 0;
  const pre = (nd: N) => {
    if (nd.v) nd.order = ord++;
    [...nd.children].sort((a, b) => b.size - a.size || a.key.localeCompare(b.key)).forEach(pre);
  };
  pre(origin);

  // contiguous columns per subtree: branches never cross
  let next = 0;
  const firstSide = rng(hash(versions[0].id))() > 0.5 ? 1 : -1;
  const place = (nd: N, side: number) => {
    if (!nd.children.length) {
      nd.col = next++;
      return;
    }
    if (nd.children.length === 1) {
      const c = nd.children[0];
      c.side = side;
      place(c, -side);
      nd.col = c.col - side * 0.7;
      return;
    }
    nd.children.forEach((c, i) => {
      const mid = (nd.children.length - 1) / 2;
      c.side = i < mid ? -1 : i > mid ? 1 : 0;
      place(c, c.side || (i % 2 ? 1 : -1));
    });
    if (nd.children.length === 2) {
      const [a, b] = nd.children;
      const lead = a.size >= b.size ? a : b;
      nd.col = lead.col * 0.62 + (lead === a ? b : a).col * 0.38;
    } else nd.col = (nd.children[0].col + nd.children[nd.children.length - 1].col) / 2;
  };
  place(origin, firstSide);

  const all = [...byId.values()];
  const cols = Math.max(1, next);
  for (const nd of all) {
    const r = rng(hash(nd.v!.id));
    nd.x = (nd.col - (cols - 1) / 2) * SLOT + (r() - 0.5) * SLOT * 0.16;
    nd.y = -(nd.depth + 1) * LEVEL + LEVEL * 0.25 - (r() - 0.5) * LEVEL * 0.18;
  }
  origin.x = (origin.col - (cols - 1) / 2) * SLOT;
  // the stalk leans like the cut end in ref 1 (about 40° off vertical): start it beside, not under, the original,
  // so the original's own cooks have somewhere to hang
  const roots = origin.children;
  const rootY = Math.max(...roots.map((r) => r.y));
  origin.y = rootY + 92 * Math.max(0.9, Math.min(1.25, gy));
  if (roots.length === 1) {
    const dx = origin.x - roots[0].x;
    origin.x = roots[0].x + Math.sign(dx || firstSide) * (origin.y - rootY) * 0.85;
  }

  // 65° climb cap (from family-tree.ts): lift a subtree until its branch climbs steeply enough
  const TAN = Math.tan((62 * Math.PI) / 180);
  const lift = (nd: N, dy: number) => {
    nd.y -= dy;
    nd.children.forEach((c) => lift(c, dy));
  };
  const cap = (nd: N) => {
    for (const c of nd.children) {
      const need = Math.abs(c.x - nd.x) / TAN;
      if (nd.y - c.y < need) lift(c, need - (nd.y - c.y));
      cap(c);
    }
  };
  cap(origin);

  // branches: leave along the parent's own direction blended toward the child, arrive leaning upward
  const edges: (Edge & { from: N; toN: N })[] = [];
  const grow = (nd: N) => {
    // departure directions: the parent's own direction blended toward each child, then spread so no two
    // siblings leave closer than 24° (near-parallel hairlines read as mistakes)
    const ang = (d: P) => Math.atan2(d.x, -d.y);
    const dep = nd.children.map((c) => {
      const chord = norm({ x: c.x - nd.x, y: c.y - nd.y });
      const k = nd.children.length > 1 ? 0.35 : 0.5;
      return { c, a: ang(norm({ x: nd.dIn.x * k + chord.x * (1 - k), y: nd.dIn.y * k + chord.y * (1 - k) })) };
    });
    dep.sort((p, q) => p.a - q.a);
    const SEP = ((nd.children.length > 2 ? 30 : 26) * Math.PI) / 180;
    for (let it = 0; it < 12; it++)
      for (let i = 1; i < dep.length; i++) {
        const gap = dep[i].a - dep[i - 1].a;
        if (gap < SEP) {
          dep[i].a += (SEP - gap) / 2;
          dep[i - 1].a -= (SEP - gap) / 2;
        }
      }
    const depOf = new Map(dep.map((d) => [d.c, { x: Math.sin(d.a), y: -Math.cos(d.a) }]));
    for (const c of nd.children) {
      const chord = norm({ x: c.x - nd.x, y: c.y - nd.y });
      const d0 = depOf.get(c)!;
      const d1 = norm({ x: chord.x * 0.62, y: chord.y * 0.62 - 0.38 });
      const L = Math.hypot(c.x - nd.x, c.y - nd.y);
      const k = 0.36;
      const cc = [
        { x: nd.x, y: nd.y },
        { x: nd.x + d0.x * L * k, y: nd.y + d0.y * L * k },
        { x: c.x - d1.x * L * k, y: c.y - d1.y * L * k },
        { x: c.x, y: c.y },
      ];
      let len = 0;
      let prev = cc[0];
      for (let i = 1; i <= 24; i++) {
        const p = cubic(cc, i / 24);
        len += Math.hypot(p.x - prev.x, p.y - prev.y);
        prev = p;
      }
      c.dIn = d1;
      c.dist = nd.dist + len;
      const desc: string[] = [];
      const collect = (x: N) => {
        desc.push(x.key);
        x.children.forEach(collect);
      };
      collect(c);
      edges.push({ to: c.v!.id, key: c.key, c: cc, len, classes: desc, from: nd, toN: c });
      grow(c);
    }
  };
  grow(origin);

  // ---- light: which version is top-ranked, glow sizes
  const ranked = all.filter((nd) => nd.v!.cooks >= rankAt);
  const topN =
    ranked.sort((a, b) => (b.v!.score ?? 0) - (a.v!.score ?? 0) || b.v!.cooks - a.v!.cooks || a.order - b.order)[0] ?? null;

  // ---- light-up timeline (ms): light enters at the stalk and travels at one eased speed root→tips;
  // lit tips switch on as it arrives, in family order, at least `stagger` apart; everything ends by 900ms.
  const BLOOM = 240;
  const TRAVEL = LIT.motion.total - BLOOM; // 660
  const lit = all.filter((nd) => nd.v!.cooks > 0);
  const onLitPath = new Set<N>();
  for (const nd of lit) for (let c: N | null = nd; c; c = c.parent) onLitPath.add(c);
  const maxDist = Math.max(1, ...lit.map((nd) => nd.dist));
  const arrive = new Map<N, number>();
  for (const nd of onLitPath) arrive.set(nd, nd.v ? easeInverse(Math.min(1, nd.dist / maxDist)) * TRAVEL : 0);
  const litSorted = [...lit].sort((a, b) => arrive.get(a)! - arrive.get(b)! || a.order - b.order);
  const stagger = lit.length > 1 ? Math.min(LIT.motion.stagger, TRAVEL / (lit.length - 1)) : 0;
  const tOn = new Map<N, number>();
  litSorted.forEach((nd, i) => {
    const prev = i ? tOn.get(litSorted[i - 1])! + stagger : 0;
    tOn.set(nd, Math.max(arrive.get(nd)!, prev));
  });
  const last = Math.max(0, ...tOn.values());
  if (last > TRAVEL) for (const [k, v] of tOn) tOn.set(k, (v * TRAVEL) / last);
  const T = new Map<N, number>([[origin, 0]]);
  const fillT = (nd: N) => {
    for (const c of nd.children) {
      if (!onLitPath.has(c)) continue;
      const base = tOn.get(c) ?? arrive.get(c)! * Math.min(1, TRAVEL / Math.max(TRAVEL, last));
      T.set(c, Math.max(base, T.get(nd)!));
      fillT(c);
    }
  };
  fillT(origin);
  const traces = edges
    .filter((e) => onLitPath.has(e.toN))
    .map((e) => {
      const end = T.get(e.toN)!;
      const start = Math.min(T.get(e.from)!, Math.max(0, end - 40));
      return { key: e.key, c: e.c, start, dur: Math.max(40, end - start), end };
    });

  // ---- bulbs
  const bulbs: Bulb[] = all
    .sort((a, b) => a.order - b.order)
    .map((nd) => {
      const anc: string[] = [];
      for (let c: N | null = nd; c && c.v; c = c.parent) anc.push(c.key);
      const top = nd === topN;
      return {
        id: nd.v!.id, key: nd.key, title: nd.v!.title, cooks: nd.v!.cooks, score: nd.v!.score ?? null, x: nd.x, y: nd.y,
        glow: glowFor(nd.v!.cooks, top, o.surface), top, ranked: nd.v!.cooks >= rankAt, t: tOn.get(nd) ?? 0, ancestors: anc,
      };
    });

  // ---- obstacles
  const samples: { x: number; y: number; e: string }[] = [];
  for (const e of edges) { const n = Math.max(40, Math.ceil(e.len / 3)); for (let i = 0; i <= n; i++) samples.push({ ...cubic(e.c, i / n), e: e.key }); }
  const lineHits = (b: Box, m: number, near?: P) =>
    samples.some((s) => (!near || Math.hypot(s.x - near.x, s.y - near.y) > 7) && s.x > b.x - m && s.x < b.x + b.w + m && s.y > b.y - m && s.y < b.y + b.h + m);
  const bulbHits = (b: Box, extra: number) => bulbs.some((bl) => circleHitsBox(bl.x, bl.y, Math.max(BULB_R + 4, bl.glow * 0.55 + BULB_R) + extra, b));

  // ---- labels
  // labels go first so the most important names sit right beside their bulbs; tags then hang around them
  const tags: Tag[] = [];
  const tagBoxes: Box[] = [];
  const more: LitLayout["more"] = [];
  const moreBoxes: Box[] = [];
  const labels: Label[] = [];
  const labelBoxes: Box[] = [];
  if (o.labels) {
    const maxLabels = o.maxLabels ?? 6;
    const allUnlit = all.every((nd) => !nd.v!.cooks);
    const many = all.length > 12;
    const chosen = many
      ? new Set(
          [...all]
            .sort((a, b) => (b.v!.cooks >= rankAt ? 1 : 0) - (a.v!.cooks >= rankAt ? 1 : 0) || b.v!.cooks - a.v!.cooks || a.depth - b.depth)
            .slice(0, maxLabels),
        )
      : new Set(all);
    const order = many
      ? [...all].sort((a, b) => (b.v!.cooks >= rankAt ? 1 : 0) - (a.v!.cooks >= rankAt ? 1 : 0) || b.v!.cooks - a.v!.cooks || a.depth - b.depth)
      : [...chosen].sort((a, b) => b.v!.cooks - a.v!.cooks || a.y - b.y);
    for (const nd of order) {
      if (many && labels.length >= maxLabels) break;
      const v = nd.v!;
      const lines = wrap(v.title, 24);
      const caps = nd.parent === origin && o.originLabel ? o.originLabel.toUpperCase() : null;
      // nobody has cooked yet: one quiet invitation on the original instead of five identical "New" lines
      const meta = allUnlit ? (nd.parent === origin ? "Cook it to light it up" : null) : stageMeta(v, rankAt);
      const w = Math.max(...lines.map((l) => l.length * W_NAME), meta ? meta.length * W_META : 0, caps ? caps.length * W_CAPS : 0);
      const h = (caps ? 18 : 0) + lines.length * 19 + (meta ? 17 : 0);
      const glow = glowFor(v.cooks, nd === topN, o.surface);
      const gap = Math.max(14, BULB_R + glow * 0.55 + 6);
      const prefer = nd.x >= (nd.parent?.x ?? 0) ? 1 : -1;
      let found: Label | null = null;
      const tryAt = (x: number, y: number, anchor: "start" | "end") => {
        const box = { x, y, w, h };
        if (lineHits(box, 5)) return false;
        if (tagBoxes.some((b) => hit(b, box, 4)) || moreBoxes.some((b) => hit(b, box, 4))) return false;
        if (labelBoxes.some((b) => hit(b, box, 8))) return false;
        if (bulbs.some((bl) => circleHitsBox(bl.x, bl.y, bl === undefined ? 0 : Math.max(BULB_R + 6, BULB_R + bl.glow * 0.55 + 4), box))) return false;
        found = { version: nd.key, lines, caps, meta, box, anchor, tx: anchor === "start" ? x : (anchor as string) === "middle" ? x + w / 2 : x + w };
        return true;
      };
      const sideTry = (dys: number[]) => {
        for (const dy of dys)
          for (const side of [prefer, -prefer]) {
            const y = nd.y - (caps ? 30 : 12) + dy;
            const x = side > 0 ? nd.x + gap : nd.x - gap - w;
            if (tryAt(x, y, side > 0 ? "start" : "end")) return;
          }
      };
      sideTry([0, -8, 8, -16, 16]);
      // above / below the bulb, centred on it (centred text)
      if (!found) for (const y of [nd.y - gap - h + 1, nd.y + gap]) if (tryAt(nd.x - w / 2, y, "middle" as "start")) break;
      if (!found) sideTry([-26, 26, -36, 36]);
      if (!found && many && v.cooks >= rankAt) sideTry([-48, 48, -60, 60]);
      if (!found && many) continue;
      if (!found) {
        const x = prefer > 0 ? nd.x + gap : nd.x - gap - w;
        found = { version: nd.key, lines, caps, meta, box: { x, y: nd.y - 12, w, h }, anchor: prefer > 0 ? "start" : "end", tx: prefer > 0 ? x : x + w };
      }
      labels.push(found);
      labelBoxes.push((found as Label).box);
    }
  }

  // ---- tags: hang from the branch that leads to the version, nearest the bulb first
  for (const e of edges) {
    const v = e.toN.v!;
    const total = o.cranes ? Math.max(v.cooks, v.tags?.length ?? 0) : 0;
    if (!total) continue;
    const want = Math.min(5, total);
    let placed = 0;
    let lastBox: Box | null = null;
    const placedBoxes: Box[] = [];
    for (let t = 0.93; t >= 0.08 && placed < want; t -= 0.015) {
      const h = cubic(e.c, t);
      const i = placed;
      const prefer = 8 + (hash(v.id + i + "t") % 11); // 8–18px, varied like ref 2
      const size = (o.craneSize ?? LIT.crane[o.surface]) + (hash(v.id + "s" + i) % 2); // base +0/+1px nose to tail
      let thread = 0;
      let swayBox: Box | null = null;
      let threadBox: Box | null = null;
      // threads 8–18px for 10–12px cranes; bigger night cranes hang on proportionally longer threads
      const k = Math.max(1, size / 12);
      const lengths = [8, 10, 12, 14, 16, 18].map((l) => Math.round(l * k)).sort((a, b) => Math.abs(a - prefer * k) - Math.abs(b - prefer * k));
      // raise the wing on the side away from the branch below the hang point
      const below = cubic(e.c, Math.max(0, t - 0.08));
      const away = below.x < h.x ? -1 : 1;
      let flip = 1;
      for (const len of lengths) {
        if (len - 0.62 * size < 1) continue; // the raised wing must stay below the hang point (matters for 15px+ cranes)
        for (const fl of [away, -away]) {
          const ay = h.y + len; // where the thread meets the crane's back
          const sway = (len + size) * Math.tan((LIT.motion.swayDeg * Math.PI) / 180) + 2; // ±2° sway + clearance
          const part = (u0: number, u1: number, v0: number, v1: number): Box => {
            const xa = h.x + fl * u0 * size;
            const xb = h.x + fl * u1 * size;
            return { x: Math.min(xa, xb) - sway, y: ay + v0 * size - 2, w: Math.abs(xb - xa) + sway * 2, h: (v1 - v0) * size + 4 };
          };
          // the crane as a few boxes: wing, tail tip, neck tip, hull
          const parts = [part(-0.55, 0.2, -0.62, 0.02), part(-0.72, -0.12, -0.32, 0.02), part(0.16, 0.72, -0.36, 0.02), part(-0.3, 0.3, -0.05, 0.3)];
          const sb: Box = part(-0.72, 0.72, -0.62, 0.3);
          const thb: Box = { x: h.x - 1.5, y: h.y + 1, w: 3, h: Math.max(1, len - 1) };
          const why = parts.some((q) => (o.surface === "night" ? lineHits(q, 0.75) : lineHits(q, 0, h))) ? "line" : lineHits(thb, 1.2, h) ? "thread" : tagBoxes.some((q) => hit(q, sb, o.surface === "night" ? 1 : 2.5) || hit(q, thb, o.surface === "night" ? 1 : 2)) || labelBoxes.some((q) => hit(q, sb, 3) || hit(q, thb, 3)) ? "tag" : bulbs.some((bl) => circleHitsBox(bl.x, bl.y, BULB_R + 5, sb) || circleHitsBox(bl.x, bl.y, BULB_R + 3, thb)) ? "bulb" : "";
          if (why) continue;
          thread = len;
          swayBox = sb;
          threadBox = thb;
          flip = fl;
          break;
        }
        if (swayBox) break;
      }
      if (!swayBox || !threadBox) continue;
      const tg = v.tags?.[i];
      tags.push({ version: e.key, x: h.x, y: h.y, thread, size, flip, color: paperColour(tg?.color, v.id + ":" + i), label: tg?.label, i });
      tagBoxes.push(swayBox, threadBox);
      lastBox = swayBox;
      placedBoxes.push(swayBox);
      placed++;
      t -= 0.02;
    }
    // "+n" sits beside the last crane; if nothing fits there, take that crane down and count it in "+n" instead
    while (total - placed > 0 && lastBox) {
      const text = `+${total - placed}`;
      const w = text.length * W_META + 2;
      const lb: Box = lastBox;
      const cands: Box[] = [
        { x: lb.x - w - 4, y: lb.y - 2, w, h: 16 },
        { x: lb.x + lb.w + 4, y: lb.y - 2, w, h: 16 },
        { x: lb.x - w - 4, y: lb.y + 10, w, h: 16 },
        { x: lb.x + lb.w / 2 - w / 2, y: lb.y + lb.h + 3, w, h: 16 },
        { x: lb.x + lb.w + 4, y: lb.y + 10, w, h: 16 },
      ];
      const ok = cands.find((b) => !lineHits(b, 3) && !tagBoxes.some((tb) => hit(tb, b, 2)) && !labelBoxes.some((tb) => hit(tb, b, 3)) && !moreBoxes.some((tb) => hit(tb, b, 3)) && !bulbHits(b, 0));
      if (!ok && placed > 1) {
        tags.pop();
        tagBoxes.splice(tagBoxes.length - 2, 2);
        placedBoxes.pop();
        placed--;
        lastBox = placedBoxes[placedBoxes.length - 1];
        continue;
      }
      const b = ok ?? cands[3];
      more.push({ version: e.key, x: b.x, y: b.y + 12, text });
      moreBoxes.push(b);
      break;
    }
  }

  // ---- "Twist this" ghost sprig
  let ghost: LitLayout["ghost"] = null;
  const gn = o.twistOn ? byId.get(o.twistOn) : null;
  if (gn) {
    const text = "Twist this";
    const tw = text.length * W_NAME * 0.94;
    const pref = gn.x >= (gn.parent?.x ?? 0) ? 1 : -1;
    search: for (const deg of [28, 40, 18, 52, 64, 10]) {
      for (const s of [pref, -pref]) {
        for (const len of [40, 50, 32]) {
          const a = -Math.PI / 2 + s * (deg * Math.PI) / 180;
          const d = { x: Math.cos(a), y: Math.sin(a) };
          const bead = { x: gn.x + d.x * len, y: gn.y + d.y * len };
          const from = { x: gn.x + d.x * (BULB_R + 3), y: gn.y + d.y * (BULB_R + 3) };
          const to = { x: bead.x - d.x * 6.5, y: bead.y - d.y * 6.5 };
          const c = [from, { x: from.x + (to.x - from.x) * 0.3, y: from.y + (to.y - from.y) * 0.3 - 2 }, { x: from.x + (to.x - from.x) * 0.7, y: from.y + (to.y - from.y) * 0.7 - 1 }, to];
          const anchor: "start" | "end" = d.x >= 0 ? "start" : "end";
          const lb: Box = { x: anchor === "start" ? bead.x + 11 : bead.x - 11 - tw, y: bead.y - 10, w: tw, h: 19 };
          const sprBoxes: Box[] = [];
          for (let i = 1; i <= 8; i++) {
            const p = cubic(c, i / 8);
            sprBoxes.push({ x: p.x - 2, y: p.y - 2, w: 4, h: 4 });
          }
          sprBoxes.push({ x: bead.x - 7, y: bead.y - 7, w: 14, h: 14 });
          const all2 = [...sprBoxes, lb];
          if (all2.some((b) => lineHits(b, 4))) continue;
          if (all2.some((b) => tagBoxes.some((tb) => hit(tb, b, 3)) || moreBoxes.some((tb) => hit(tb, b, 3)) || labelBoxes.some((lbx) => hit(lbx, b, 5)))) continue;
          if (bulbs.some((bl) => bl.key !== gn.key && all2.some((b) => circleHitsBox(bl.x, bl.y, BULB_R + bl.glow * 0.55 + 5, b)))) continue;
          if (circleHitsBox(gn.x, gn.y, BULB_R + glowFor(gn.v!.cooks, gn === topN, o.surface) * 0.55 + 4, lb)) continue;
          ghost = { from, c, bead, label: lb, anchor, tx: anchor === "start" ? lb.x : lb.x + lb.w, parent: gn.v!.id };
          break search;
        }
      }
    }
  }

  // ---- bounds (everything that paints)
  const xs: number[] = [];
  const ys: number[] = [];
  const add = (b: Box) => {
    xs.push(b.x, b.x + b.w);
    ys.push(b.y, b.y + b.h);
  };
  for (const e of edges) for (const p of [e.c[0], e.c[3], cubic(e.c, 0.5)]) add({ x: p.x - 2, y: p.y - 2, w: 4, h: 4 });
  for (const bl of bulbs) {
    const r = BULB_R + bl.glow * (o.surface === "night" ? 1.45 : 1) + 2; // night: keep most of the 2x second bloom inside
    add({ x: bl.x - r, y: bl.y - r, w: r * 2, h: r * 2 });
  }
  tagBoxes.forEach(add);
  moreBoxes.forEach(add);
  labelBoxes.forEach(add);
  if (ghost) add(ghost.label), add({ x: ghost.bead.x - 7, y: ghost.bead.y - 7, w: 14, h: 14 });
  const bounds = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };

  // ---- overlap audit (should stay empty; the demo also checks real glyph boxes in the browser)
  const overlaps: string[] = [];
  labels.forEach((l) => {
    if (lineHits(l.box, 2)) overlaps.push(`label ${l.version} touches a branch`);
    if (tagBoxes.some((b) => hit(b, l.box, 0))) overlaps.push(`label ${l.version} touches a tag`);
    if (labels.some((m) => m !== l && hit(m.box, l.box, 0))) overlaps.push(`label ${l.version} touches a label`);
  });

  const finish = (W: number, H: number, b: Box): LitLayout => {
    const s = Math.min(1, (W - 2 * 8) / b.w, (H - 2 * 8) / b.h); // last resort only: never below text size in practice
    const dx = (W / s - b.w) / 2 - b.x;
    const dy = (H / s - b.h) / 2 - b.y;
    const mv = (p: P): P => ({ x: p.x + dx, y: p.y + dy });
    const mb = (q: Box): Box => ({ ...q, x: q.x + dx, y: q.y + dy });
    return {
      width: W,
      height: H,
      scale: s,
      edges: edges.map((e) => ({ to: e.to, key: e.key, c: e.c.map(mv), len: e.len, classes: e.classes })),
      traces: traces.map((t) => ({ ...t, c: t.c.map(mv) })),
      bulbs: bulbs.map((bl) => ({ ...bl, ...mv(bl) })),
      tags: tags.map((t) => ({ ...t, ...mv(t) })),
      more: more.map((m) => ({ ...m, ...mv(m) })),
      labels: labels.map((l) => ({ ...l, box: mb(l.box), tx: l.tx + dx })),
      ghost: ghost ? { ...ghost, from: mv(ghost.from), c: ghost.c.map(mv), bead: mv(ghost.bead), label: mb(ghost.label), tx: ghost.tx + dx } : null,
      overlaps,
    };
  };
  return { bounds, finish };
}

// ---------------------------------------------------------------- drawing

function pathD(c: P[]): string {
  return `M${n1(c[0].x)} ${n1(c[0].y)}C${n1(c[1].x)} ${n1(c[1].y)} ${n1(c[2].x)} ${n1(c[2].y)} ${n1(c[3].x)} ${n1(c[3].y)}`;
}

/**
 * A cook log: an origami crane abstracted to a two-facet fold, hung by its back on a 0.75px thread.
 * Lighter top facet = the spread wings, darker bottom facet = the body below the crease.
 */
function tagSvg(t: Tag, thread: string, id: string, animate: boolean): string {
  const s = t.size;
  const x = t.x;
  const y = t.y + t.thread; // the crease the thread is tied to
  const flip = t.flip;
  const P = (u: number, v: number) => `${n1(x + flip * u * s)} ${n1(y + v * s)}`;
  // side view: one raised wing (top facet) over a boat-shaped body with lifted neck and tail (bottom facet)
  const wings = `M${P(-0.18, 0.02)}L${P(-0.55, -0.62)}L${P(0.2, 0.02)}Z`;
  const body = `M${P(-0.7, -0.3)}L${P(-0.12, 0.02)}L${P(0.16, 0.02)}L${P(0.72, -0.34)}L${P(0.12, 0.3)}L${P(-0.14, 0.3)}Z`;
  const light = LIT.paperTint[t.color] ?? mix(t.color, "#FFFFFF", 0.26);
  const dark = mix(t.color, "#000000", 0.16);
  const phase = -((hash(id + t.version + t.i) % 6000) / 1000);
  const sway = animate ? ` style="transform-origin:${n1(t.x)}px ${n1(t.y)}px;animation-delay:${phase.toFixed(2)}s"` : "";
  return (
    `<g class="lb-tag${animate ? " lb-sway" : ""}"${sway}>` +
    `<path d="M${n1(t.x)} ${n1(t.y)}V${n1(y + 0.03 * s)}" stroke="${thread}" stroke-width=".75" stroke-linecap="round"/>` +
    `<path d="${wings}" fill="${light}"/><path d="${body}" fill="${dark}"/>` +
    (t.label ? `<title>${esc(t.label)}</title>` : "") +
    `</g>`
  );
}

export function renderLitBranches(versions: TreeVersion[], o: LitOptions): string {
  const L = layoutLitBranches(versions, o);
  const id = o.id ?? "lb";
  const night = o.surface === "night";
  const C = night ? LIT.night : LIT.day;
  const bg = o.background ?? (night ? LIT.night.night : LIT.day.paper);
  const ink = C.ink;
  const muted = C.muted;
  const branch = C.branch;
  const accent = C.accent;
  const link = night ? LIT.night.accent : LIT.day.link;
  const thread = night ? "#8A7766" : "#BDAC98";
  const anim = o.animate;
  const M = LIT.motion;
  const rankAt = o.rankAt ?? 3;

  // lineage highlight
  const hi = o.highlightId ? L.bulbs.find((b) => b.id === o.highlightId) : undefined;
  const hiSet = new Set(hi ? hi.ancestors : []);

  const edges = L.edges
    .map((e) => {
      const on = hi ? hiSet.has(e.key) : false;
      const cls = ["lb-e", ...e.classes.map((k) => "lb-p-" + k), on ? "lb-on" : hi ? "lb-off" : ""].filter(Boolean).join(" ");
      return `<path class="${cls}" d="${pathD(e.c)}"/>`;
    })
    .join("");

  const traces = anim
    ? L.traces
        .map(
          (t) =>
            `<path class="lb-trace" pathLength="1" d="${pathD(t.c)}" style="animation-duration:${Math.round(t.dur)}ms,240ms;animation-delay:${Math.round(t.start)}ms,${Math.round(t.end)}ms"/>`,
        )
        .join("")
    : "";

  const dayK = night ? 1 : 0.72; // day: a subtler, smaller warm halo (night radii come from LIT.glowNight)
  const bulbs = L.bulbs
    .map((b) => {
      const bead = `<circle class="lb-bead" cx="${n1(b.x)}" cy="${n1(b.y)}" r="${BEAD_R}"/>`;
      if (!b.cooks) return bead;
      const haloR = BULB_R + b.glow * dayK;
      const delay = anim ? ` style="animation-delay:${Math.round(b.t)}ms;transform-origin:${n1(b.x)}px ${n1(b.y)}px"` : "";
      const tw = b.top && anim ? ` style="animation-delay:${Math.round(b.t + 240)}ms"` : "";
      const light =
        (night
          ? `<circle cx="${n1(b.x)}" cy="${n1(b.y)}" r="${n1(BULB_R + b.glow * LIT.bloom2.scale)}" fill="url(#${id}-bloom2)"/>`
          : "") +
        `<circle cx="${n1(b.x)}" cy="${n1(b.y)}" r="${n1(haloR)}" fill="url(#${id}-halo)"/>` +
        `<circle cx="${n1(b.x)}" cy="${n1(b.y)}" r="${n1(BULB_R + (night ? 2.2 : 0.6))}" fill="${LIT.light.bulb}" filter="url(#${id}-bloom)" opacity="${night ? 1 : 0.55}"/>` +
        (night
          ? `<circle cx="${n1(b.x)}" cy="${n1(b.y)}" r="${BULB_R}" fill="${LIT.light.bulb}"/><circle cx="${n1(b.x)}" cy="${n1(b.y)}" r="1.7" fill="${LIT.light.core}"/>`
          : `<circle cx="${n1(b.x)}" cy="${n1(b.y)}" r="${BULB_R}" fill="${LIT.light.bulb}" stroke="${LIT.light.halo}" stroke-width="1"/>`);
      return bead + `<g class="lb-bulb${anim ? " lb-up" : ""}"${delay}>${b.top ? `<g class="${anim ? "lb-twinkle" : ""}"${tw}>${light}</g>` : light}</g>`;
    })
    .join("");

  const tags = L.tags.map((t) => tagSvg(t, thread, id, anim)).join("") + L.more.map((m) => `<text class="lb-more" x="${n1(m.x)}" y="${n1(m.y)}">${esc(m.text)}</text>`).join("");

  const labelOf = new Map(L.labels.map((l) => [l.version, l]));
  const nodes = L.bulbs
    .map((b) => {
      const lab = labelOf.get(b.key);
      const v = versions.find((x) => x.id === b.id)!;
      const aria = `${b.title}: ${stageMeta(v, rankAt)}`;
      let text = "";
      if (lab) {
        let y = lab.box.y + 13;
        if (lab.caps) {
          text += `<text class="lb-caps" x="${n1(lab.tx)}" y="${n1(y)}" text-anchor="${lab.anchor}">${esc(lab.caps)}</text>`;
          y += 18;
        }
        y += 1;
        for (const ln of lab.lines) {
          text += `<text class="lb-name" x="${n1(lab.tx)}" y="${n1(y)}" text-anchor="${lab.anchor}">${esc(ln)}</text>`;
          y += 19;
        }
        y -= 2;
        if (lab.meta) text += `<text class="lb-meta" x="${n1(lab.tx)}" y="${n1(y)}" text-anchor="${lab.anchor}">${esc(lab.meta)}</text>`;
      }
      const inner =
        `<circle cx="${n1(b.x)}" cy="${n1(b.y)}" r="16" fill="transparent"/>` +
        `<circle class="lb-ring" cx="${n1(b.x)}" cy="${n1(b.y)}" r="9" fill="none"/>` +
        text +
        `<title>${esc(aria)}</title>`;
      const cls = `lb-h lb-h-${b.key}${hi && !hiSet.has(b.key) ? " lb-dim" : ""}`;
      return o.hrefFor
        ? `<a class="${cls}" href="${esc(o.hrefFor(b.id))}" aria-label="${esc(aria)}">${inner}</a>`
        : `<g class="${cls}" tabindex="0" role="img" aria-label="${esc(aria)}">${inner}</g>`;
    })
    .join("");

  const g = L.ghost;
  const ghost = g
    ? (() => {
        const inner =
          `<path d="${pathD(g.c)}" fill="none" stroke="${accent}" stroke-width="${LIT.stroke}" stroke-dasharray="1.5 4" stroke-linecap="round"/>` +
          `<circle cx="${n1(g.bead.x)}" cy="${n1(g.bead.y)}" r="${BEAD_R + 1}" fill="${bg}" stroke="${accent}" stroke-width="1.25" stroke-dasharray="2.2 2.2"/>` +
          `<text class="lb-twist" x="${n1(g.tx)}" y="${n1(g.label.y + 14)}" text-anchor="${g.anchor}">Twist this</text>`;
        return o.twistHref
          ? `<a class="lb-ghost" href="${esc(o.twistHref(g.parent))}" aria-label="Twist this version">${inner}</a>`
          : `<g class="lb-ghost" aria-label="Twist this version" role="img">${inner}</g>`;
      })()
    : "";

  // CSS: hover/focus lineage via :has(), one rule per version
  const hoverRules = L.bulbs
    .map((b) => `#${id}:has(.lb-h-${b.key}:hover,.lb-h-${b.key}:focus-visible) .lb-e.lb-p-${b.key}{stroke:${accent};opacity:1;stroke-width:2}`)
    .join("");
  const sans = `"Source Sans 3",-apple-system,system-ui,sans-serif`;
  const textHalo = `paint-order:stroke;stroke:${bg};stroke-width:4px;stroke-linejoin:round`;
  const css =
    `#${id} .lb-e{fill:none;stroke:${branch};stroke-width:${LIT.stroke};stroke-linecap:round;transition:stroke ${M.hover}ms ease-out,opacity ${M.hover}ms ease-out,stroke-width ${M.hover}ms ease-out}` +
    `#${id} .lb-e.lb-on{stroke:${accent};stroke-width:2}#${id} .lb-e.lb-off{opacity:.45}` +
    `#${id} .lb-bead{fill:${bg};stroke:${branch};stroke-width:1.5}${night ? `#${id} .lb-bulb{mix-blend-mode:screen}` : ""}` +
    `#${id} .lb-name{font:600 15px ${sans};fill:${ink};${textHalo}}` +
    `#${id} .lb-meta,#${id} .lb-more{font:400 13px ${sans};fill:${muted};${textHalo}}` +
    `#${id} .lb-caps{font:600 13px ${sans};letter-spacing:.08em;fill:${muted};${textHalo}}` +
    `#${id} .lb-twist{font:600 14px ${sans};fill:${link};${textHalo}}` +
    `#${id} .lb-h{cursor:pointer;outline:none}#${id} .lb-ring{stroke:${accent};stroke-width:1.5;opacity:0}#${id} .lb-h:focus-visible .lb-ring{opacity:1}` +
    `#${id} .lb-h text{transition:opacity ${M.hover}ms ease-out}#${id} .lb-dim .lb-name{opacity:.7}` + // WO-1b: dim names only (ink at .7 keeps AA); meta stays at full muted contrast
    `#${id}:has(.lb-h:hover,.lb-h:focus-visible) .lb-e{opacity:.45}` +
    hoverRules +
    `#${id} .lb-ghost{cursor:pointer;outline:none}#${id} .lb-ghost:focus-visible circle{stroke-width:2}` +
    (anim
      ? `#${id} .lb-trace{fill:none;stroke:${night ? LIT.light.bulb : LIT.light.halo};stroke-width:${LIT.stroke};stroke-linecap:round;stroke-dasharray:1;opacity:0;filter:url(#${id}-trail);` +
        `animation-name:lb-draw,lb-fade;animation-timing-function:linear,ease-out;animation-fill-mode:both,both}` +
        `@keyframes lb-draw{from{stroke-dashoffset:1;opacity:1}to{stroke-dashoffset:0;opacity:1}}` +
        `@keyframes lb-fade{from{opacity:1}to{opacity:0}}` +
        `#${id} .lb-up{transform-box:view-box;animation:lb-on 240ms ${M.ease} both}` +
        `@keyframes lb-on{from{opacity:0;transform:scale(.35)}to{opacity:1;transform:scale(1)}}` +
        `#${id} .lb-twinkle{animation:lb-tw ${M.twinkle / 2}ms ease-in-out infinite alternate both}` +
        `@keyframes lb-tw{from{opacity:1}to{opacity:.85}}` +
        `#${id} .lb-sway{transform-box:view-box;animation:lb-sway ${M.sway}ms ease-in-out infinite}` +
        `@keyframes lb-sway{0%,100%{transform:rotate(-${M.swayDeg}deg)}50%{transform:rotate(${M.swayDeg}deg)}}` +
        `@media (prefers-reduced-motion:reduce){#${id} .lb-trace{display:none}#${id} .lb-up,#${id} .lb-twinkle,#${id} .lb-sway{animation:none}#${id} .lb-e,#${id} .lb-h text{transition:none}}`
      : "");

  const nv = versions.length;
  const litN = versions.filter((v) => v.cooks > 0).length;
  const cooks = versions.reduce((a, v) => a + v.cooks, 0);
  const desc = `${nv} version${nv === 1 ? "" : "s"}${o.dish ? ` of ${o.dish}` : ""}. ${cooks ? `${cooks} cook${cooks === 1 ? "" : "s"} so far; ${litN} lit.` : "No cooks yet: cook it to light it up."}`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" id="${id}" class="lit-branches lb-${o.surface}" role="group" aria-labelledby="${id}-t ${id}-d" viewBox="0 0 ${n1(L.width / L.scale)} ${n1(L.height / L.scale)}" width="${o.width}" height="${o.height}">` +
    `<title id="${id}-t">${esc(o.dish ? `Branches of ${o.dish}` : "Branches")}</title><desc id="${id}-d">${esc(desc)}</desc>` +
    `<defs>` +
    `<radialGradient id="${id}-halo"><stop offset="0" stop-color="${LIT.light.halo}" stop-opacity="${night ? LIT.light.haloFrom : LIT.light.haloFrom}"/><stop offset=".3" stop-color="${LIT.light.halo}" stop-opacity="${night ? 0.46 : 0.4}"/><stop offset=".6" stop-color="${LIT.light.halo}" stop-opacity="${night ? 0.2 : 0.16}"/><stop offset=".84" stop-color="${LIT.light.halo}" stop-opacity=".06"/><stop offset="1" stop-color="${LIT.light.halo}" stop-opacity="${LIT.light.haloTo}"/></radialGradient>` +
    `<radialGradient id="${id}-bloom2"><stop offset="0" stop-color="${LIT.light.halo}" stop-opacity="${LIT.bloom2.opacity}"/><stop offset=".45" stop-color="${LIT.light.halo}" stop-opacity="${LIT.bloom2.opacity * 0.55}"/><stop offset="1" stop-color="${LIT.light.halo}" stop-opacity="0"/></radialGradient>` +
    `<filter id="${id}-bloom" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="${night ? 2.6 : 1.4}"/></filter>` +
    `<filter id="${id}-trail" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>` +
    `</defs>` +
    `<style>${css}</style>` +
    `<g aria-hidden="true">${edges}${traces}${bulbs}${tags}</g>` +
    ghost +
    nodes +
    `</svg>`
  );
}

// ---------------------------------------------------------------- mini sprig (cards, ~48px)

export type SprigOptions = { surface: "day" | "night"; size?: number; rankAt?: number };

/**
 * The 48px card sprig: 1px strokes, no labels or tags, at most 12 points (first two generations of a big
 * family). Only for dishes with 2+ versions: returns "" otherwise.
 */
export function renderSprig(versions: TreeVersion[], o: SprigOptions): string {
  if (versions.length < 2) return "";
  const size = o.size ?? 48;
  const night = o.surface === "night";
  const C = night ? LIT.night : LIT.day;
  const bg = night ? LIT.night.night : LIT.day.paper;
  // keep the first two generations when the family is big
  const depth = new Map<string, number>();
  const byId = new Map(versions.map((v) => [v.id, v]));
  const dOf = (v: TreeVersion): number => {
    if (depth.has(v.id)) return depth.get(v.id)!;
    const p = v.parentId ? byId.get(v.parentId) : undefined;
    const d = p ? dOf(p) + 1 : 0;
    depth.set(v.id, d);
    return d;
  };
  let vs = versions;
  if (versions.length > 12) {
    vs = versions.filter((v) => dOf(v) <= 1);
    if (vs.length > 12) vs = [...vs].sort((a, b) => dOf(a) - dOf(b) || b.cooks - a.cooks).slice(0, 12);
    const keep = new Set(vs.map((v) => v.id));
    vs = vs.filter((v) => !v.parentId || keep.has(v.parentId));
  }
  const L = layoutOnce(vs, { surface: o.surface, width: 400, height: 400, labels: false, animate: false }, o.rankAt ?? 3, 1, 1);
  const lay = L.finish(400, 400, L.bounds);
  // tight square around branches and bulbs only (tags are not drawn on minis)
  const pts = [...lay.edges.flatMap((e) => [e.c[0], e.c[3], cubic(e.c, 0.5)]), ...lay.bulbs];
  const x0 = Math.min(...pts.map((p) => p.x));
  const x1 = Math.max(...pts.map((p) => p.x));
  const y0 = Math.min(...pts.map((p) => p.y));
  const y1 = Math.max(...pts.map((p) => p.y));
  const side = Math.max(x1 - x0, y1 - y0) * 1.22 + 12;
  const ox = (x0 + x1) / 2 - side / 2;
  const oy = (y0 + y1) / 2 - side / 2;
  const u = side / size; // one rendered pixel in drawing units
  const edges = lay.edges.map((e) => `<path d="${pathD(e.c)}"/>`).join("");
  const dots = lay.bulbs
    .map((b) => {
      if (!b.cooks) return `<circle cx="${n1(b.x)}" cy="${n1(b.y)}" r="${n1(u * 1.9)}" fill="${bg}" stroke="${C.branch}" stroke-width="${n1(u)}"/>`;
      const g = b.top ? 6 : [0, 3, 4, 5][Math.min(3, b.cooks)];
      const k = night ? 1 : 0.75;
      return (
        `<circle cx="${n1(b.x)}" cy="${n1(b.y)}" r="${n1(u * (2 + g * k))}" fill="url(#sp-${o.surface}-halo)"/>` +
        `<circle cx="${n1(b.x)}" cy="${n1(b.y)}" r="${n1(u * 2)}" fill="${LIT.light.bulb}"${night ? "" : ` stroke="${LIT.light.halo}" stroke-width="${n1(u * 0.75)}"`}/>`
      );
    })
    .join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="lb-sprig" viewBox="${n1(ox)} ${n1(oy)} ${n1(side)} ${n1(side)}" width="${size}" height="${size}" aria-hidden="true">` +
    `<defs><radialGradient id="sp-${o.surface}-halo"><stop offset="0" stop-color="${LIT.light.halo}" stop-opacity="${LIT.light.haloFrom}"/><stop offset="1" stop-color="${LIT.light.halo}" stop-opacity="0"/></radialGradient></defs>` +
    `<g fill="none" stroke="${C.branch}" stroke-width="${n1(u * LIT.strokeMini)}" stroke-linecap="round">${edges}</g>${dots}</svg>`
  );
}
