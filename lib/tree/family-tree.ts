/**
 * Family-tree renderer: turns a dish's versions (id + parentId) into a botanical-plate drawing.
 *
 * Rules it follows so the tree reads as a real tree:
 * - Limbs taper and obey Leonardo's pipe rule: width^2.5 of a fork ≈ sum of its branches' width^2.5.
 *   Width comes from lineage size (descendants), never from cooks.
 * - Each version ends in its own tip. The tip's growth stage shows cooks:
 *   bud (0 cooks) → blossom (1 to threshold-1) → fruit (ranked).
 * - Layout grows upward from the original (the trunk). Every subtree owns a contiguous column range,
 *   so branches never cross, and a small wobble seeded by the version id keeps each tree stable.
 *
 * Pure and dependency-free: the page, previews and share images all call the same code.
 */

export type TreeVersion = {
  id: string;
  parentId: string | null;
  title: string;
  cooks: number;
  /** True once the version has enough cooks to be ranked. */
  ranked?: boolean;
  /** Average rating, shown on ranked versions' tags. */
  score?: number | null;
};

export type Stage = "seed" | "bud" | "blossom" | "fruit";

export type Tip = {
  id: string;
  title: string;
  cooks: number;
  score: number | null;
  stage: Stage;
  x: number;
  y: number;
  /** Direction the tip points, radians (0 = right, -PI/2 = up). */
  angle: number;
  /** Which side its hang tag goes. */
  side: "left" | "right";
  depth: number;
  size: number;
  parentId: string | null;
};

export type Limb = {
  d: string;
  light: string;
  hatch: string[];
  width: number;
  /** Centre line and end width, for the clean line style. */
  spine: string;
  endWidth: number;
  c: [P, P, P, P];
  /** The version this limb leads to (for highlighting a lineage). */
  to?: string;
  /** A fork's short leader carrying its own version's tip. */
  spur?: boolean;
};

export type TreeDrawing = {
  viewBox: [number, number, number, number];
  limbs: Limb[];
  roots: Limb[];
  collars: { x: number; y: number; r: number }[];
  ground: { y: number; line: string; x0: number; x1: number; rootX: number };
  tips: Tip[];
  ghost: { x: number; y: number; angle: number; parentId: string; fromX: number; fromY: number } | null;
  seedling: boolean;
};

export type TreeOptions = {
  /** Cooks a version needs before it is ranked (config.ranking.needsCooksBelow). */
  rankAt?: number;
  /** Show a dashed "your twist" bud growing from this version. */
  ghostOn?: string | null;
  seed?: string;
};

// ---------------------------------------------------------------- helpers

export type P = { x: number; y: number };

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: small, fast, deterministic. */
function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n1 = (v: number) => (Math.round(v * 10) / 10).toString();

function cubic(p0: P, p1: P, p2: P, p3: P, t: number): P {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

function tangent(p0: P, p1: P, p2: P, p3: P, t: number): P {
  const u = 1 - t;
  const x = 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x);
  const y = 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y);
  const l = Math.hypot(x, y) || 1;
  return { x: x / l, y: y / l };
}

/** A tapered limb along a cubic: filled outline, a lit strip on the light side, pen hatching on the shade side. */
function limb(
  c: [P, P, P, P],
  w0: number,
  w1: number,
  opts: { flare?: number; hatch?: boolean; steps?: number; rand: () => number },
): Limb {
  const steps = opts.steps ?? 24;
  const rand = opts.rand;
  const left: P[] = [];
  const right: P[] = [];
  const light: P[] = [];
  const lightIn: P[] = [];
  const hatch: string[] = [];
  const phase = rand() * 6;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = cubic(...c, t);
    const d = tangent(...c, t);
    let w = w0 + (w1 - w0) * Math.pow(t, 0.85);
    if (opts.flare && t < 0.22) w += opts.flare * Math.pow((0.22 - t) / 0.22, 2);
    w *= 1 + 0.035 * Math.sin(t * 17 + phase);
    const nx = -d.y;
    const ny = d.x;
    left.push({ x: p.x + (nx * w) / 2, y: p.y + (ny * w) / 2 });
    right.push({ x: p.x - (nx * w) / 2, y: p.y - (ny * w) / 2 });
    // light comes from the upper left: pick the normal that faces it
    const s = nx * -0.6 + ny * -0.8 > 0 ? 1 : -1;
    light.push({ x: p.x + nx * s * w * 0.4, y: p.y + ny * s * w * 0.4 });
    lightIn.push({ x: p.x + nx * s * w * 0.08, y: p.y + ny * s * w * 0.08 });
    if (opts.hatch && w > 6 && i % 2 === 1 && i < steps - 1) {
      const a = { x: p.x - nx * s * w * 0.46, y: p.y - ny * s * w * 0.46 };
      const len = w * (0.22 + 0.1 * Math.sin(i * 2.3 + phase));
      const b = { x: a.x + nx * s * len + d.x * len * 0.5, y: a.y + ny * s * len + d.y * len * 0.5 };
      hatch.push(`M${n1(a.x)} ${n1(a.y)}L${n1(b.x)} ${n1(b.y)}`);
    }
  }
  const end = c[3];
  const td = tangent(...c, 1);
  const tip = { x: end.x + td.x * w1 * 0.45, y: end.y + td.y * w1 * 0.45 };
  const path = (a: P[], b: P[], q?: P) =>
    "M" +
    a.map((p) => `${n1(p.x)} ${n1(p.y)}`).join("L") +
    (q ? `Q${n1(q.x)} ${n1(q.y)} ` : "L") +
    b
      .slice()
      .reverse()
      .map((p) => `${n1(p.x)} ${n1(p.y)}`)
      .join("L") +
    "Z";
  const spine = `M${n1(c[0].x)} ${n1(c[0].y)}C${n1(c[1].x)} ${n1(c[1].y)} ${n1(c[2].x)} ${n1(c[2].y)} ${n1(c[3].x)} ${n1(c[3].y)}`;
  return { d: path(left, right, tip), light: path(light, lightIn), hatch, width: w0, spine, endWidth: w1, c };
}

// ---------------------------------------------------------------- layout

type Node = TreeVersion & {
  children: Node[];
  size: number;
  depth: number;
  col: number;
  x: number;
  y: number;
  w: number; // pipe-rule width in raw units
  side: number; // -1 left, 1 right of its parent
};

const SLOT = 74; // column width
const LEVEL = 92; // height per generation
const TIP_W = 2.6;

export function layoutFamilyTree(versions: TreeVersion[], options: TreeOptions = {}): TreeDrawing {
  const rankAt = options.rankAt ?? 3;
  const byId = new Map<string, Node>();
  for (const v of versions)
    byId.set(v.id, { ...v, children: [], size: 1, depth: 0, col: 0, x: 0, y: 0, w: TIP_W, side: 0 });
  const roots: Node[] = [];
  for (const n of byId.values()) {
    const p = n.parentId ? byId.get(n.parentId) : undefined;
    if (p) p.children.push(n);
    else roots.push(n);
  }
  // Several originals grow from one root crown, like a multi-stemmed tree.
  const crown: Node | null =
    roots.length > 1
      ? { id: "__crown", parentId: null, title: "", cooks: 0, children: roots, size: 0, depth: -1, col: 0, x: 0, y: 0, w: 0, side: 0 }
      : null;
  const top = crown ?? roots[0];
  if (!top) throw new Error("layoutFamilyTree: no versions");

  // sizes, depths, pipe-rule widths
  const visit = (n: Node, depth: number) => {
    n.depth = depth;
    let sum = n === crown ? 0 : Math.pow(TIP_W, 2.5);
    n.size = n === crown ? 0 : 1;
    for (const c of n.children) {
      visit(c, depth + 1);
      n.size += c.size;
      sum += Math.pow(c.w, 2.5);
    }
    n.w = Math.pow(sum, 1 / 2.5);
  };
  visit(top, crown ? -1 : 0);

  // order children middle-out: the biggest subtree is the leader and stays central; then the small ones
  // sit next to it on short limbs and the big side limbs reach outward, so lone buds never hang far out
  const arrange = (n: Node) => {
    const bySize = [...n.children].sort((a, b) => b.size - a.size || a.id.localeCompare(b.id));
    const sorted = bySize.length ? [bySize[0], ...bySize.slice(1).reverse()] : bySize;
    const out: Node[] = [];
    sorted.forEach((c, i) => (i % 2 === 0 ? out.push(c) : out.unshift(c)));
    n.children = out;
    n.children.forEach(arrange);
  };
  arrange(top);

  // columns: every subtree owns a contiguous range, so limbs never cross
  let next = 0;
  const place = (n: Node, side: number) => {
    if (!n.children.length) {
      n.col = next++;
      return;
    }
    if (n.children.length === 1) {
      // a chain zig-zags instead of standing in a straight pole
      const c = n.children[0];
      c.side = side;
      place(c, -side);
      n.col = c.col - side * 0.75;
      return;
    }
    n.children.forEach((c, i) => {
      c.side = i < (n.children.length - 1) / 2 ? -1 : i > (n.children.length - 1) / 2 ? 1 : 0;
      place(c, c.side || (i % 2 ? 1 : -1));
    });
    const mid = (n.children[0].col + n.children[n.children.length - 1].col) / 2;
    if (n.children.length === 2) {
      // two limbs: the bigger one carries on as the leader, almost straight up
      const [a, b] = n.children;
      const lead = a.size >= b.size ? a : b;
      n.col = lead.col * 0.7 + (lead === a ? b : a).col * 0.3;
    } else n.col = mid;
  };
  place(top, rng(hash(options.seed ?? top.id))() > 0.5 ? 1 : -1);

  const all = [...byId.values()];
  const total = all.length;
  const maxDepth = Math.max(...all.map((n) => n.depth));
  const cols = Math.max(1, next);
  const trunkH = total === 1 ? 70 : 96 + Math.min(80, cols * 6);
  const groundY = trunkH + (maxDepth + 1) * LEVEL + 40;
  // keep the crown about 1.5x as wide as it is tall, however many versions there are
  const crownH = (maxDepth + 1) * LEVEL;
  const slot = Math.max(16, Math.min(SLOT, (crownH * 1.5) / Math.max(1, cols - 1)));
  const colX = (c: number) => (c - (cols - 1) / 2) * slot;
  for (const n of all) {
    const r = rng(hash(n.id));
    n.x = colX(n.col) + (r() - 0.5) * slot * 0.22;
    n.y = groundY - trunkH - n.depth * LEVEL - (r() - 0.5) * LEVEL * 0.22;
  }
  if (crown) {
    crown.x = 0;
    crown.y = groundY - trunkH * 0.55;
  }

  // drawn widths: keep the pipe-rule order, map to a sensible trunk size
  const trunkTarget = total === 1 ? 5 : Math.min(42, 12 + 3.2 * Math.sqrt(total));
  const tipDraw = total === 1 ? 3 : 3.4;
  const k = top.w > TIP_W ? (trunkTarget - tipDraw) / (top.w - TIP_W) : 1;
  const dw = (w: number) => tipDraw + (w - TIP_W) * k;

  const limbs: Limb[] = [];
  const collars: TreeDrawing["collars"] = [];
  const tips: Tip[] = [];
  const stageOf = (n: Node): Stage =>
    n.ranked || n.cooks >= rankAt ? "fruit" : n.cooks > 0 ? "blossom" : total === 1 ? "seed" : "bud";

  // trunk with root flare
  const baseX = top.x * 0.3;
  const tr = rng(hash(top.id + "trunk"));
  const trunkTop: P = crown ? { x: crown.x, y: crown.y } : { x: top.x, y: top.y };
  const trunkW = dw(top.w);
  const trunkCurve: [P, P, P, P] = [
    { x: baseX, y: groundY + 6 },
    { x: baseX + (tr() - 0.5) * 18, y: groundY - trunkH * 0.35 },
    { x: trunkTop.x + (tr() - 0.5) * 18, y: trunkTop.y + trunkH * 0.35 },
    trunkTop,
  ];

  // Where each limb leaves its parent. The original's side limbs leave the trunk at different heights,
  // the widest-reaching lowest, like a real crown; everything else forks at its parent's node.
  const attach = new Map<string, P>();
  if (!crown && top.children.length > 1) {
    const leader = [...top.children].sort((a, b) => b.size - a.size || a.id.localeCompare(b.id))[0];
    const others = top.children.filter((c) => c !== leader).sort((a, b) => Math.abs(b.x - top.x) - Math.abs(a.x - top.x));
    others.forEach((c, i) => {
      const f = 0.3 + (0.55 * i) / Math.max(1, others.length);
      attach.set(c.id, cubic(...trunkCurve, f));
    });
  }
  const from = (c: Node): P => attach.get(c.id) ?? byId.get(c.parentId ?? "") ?? crown ?? { x: 0, y: 0 };

  // No limb leaves more than 65° from vertical: lift a subtree until its limb climbs steeply enough.
  const TAN65 = Math.tan((65 * Math.PI) / 180);
  const lift = (n: Node, dy: number) => {
    n.y -= dy;
    n.children.forEach((c) => lift(c, dy));
  };
  const cap = (n: Node) => {
    for (const c of n.children) {
      const a = from(c);
      const need = Math.abs(c.x - a.x) / TAN65;
      if (a.y - c.y < need) lift(c, need - (a.y - c.y));
      cap(c);
    }
  };
  cap(top);

  limbs.push({ ...limb(trunkCurve, trunkW * 1.22, trunkW, { flare: trunkW * 0.9, hatch: true, rand: tr }), to: crown ? undefined : top.id });

  // surface roots: they taper and dive under the soil
  const roots_: Limb[] = [];
  const rr = rng(hash(top.id + "roots"));
  const rootCount = total === 1 ? 2 : 5;
  for (let i = 0; i < rootCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const spread = (1.2 + rr() * 1.6) * Math.max(trunkW, 8);
    const start = { x: baseX + side * trunkW * 0.2, y: groundY - Math.max(3, trunkW * 0.35) };
    const end = { x: baseX + side * (trunkW * 0.7 + spread * 1.4), y: groundY + 16 + rr() * 14 };
    roots_.push(
      limb([start, { x: start.x + side * spread * 0.55, y: groundY + 1 }, { x: end.x - side * spread * 0.35, y: end.y - 8 }, end], Math.max(3.5, trunkW * 0.62), 0.6, {
        rand: rr,
        steps: 14,
      }),
    );
  }

  // limbs between versions, leader spurs, tips
  const grow = (n: Node) => {
    const r = rng(hash(n.id + "limb"));
    const w = dw(n.w);
    if (n !== crown) collars.push({ x: n.x, y: n.y, r: w * 0.52 });
    for (const c of n.children) {
      const cw = dw(c.w);
      const a = from(c);
      const to = { x: c.x, y: c.y };
      const dx = to.x - a.x;
      const rise = Math.max(1, a.y - to.y);
      const chord = Math.hypot(dx, rise);
      // leave at the chord's angle (never flatter than 65°), then turn up toward the light
      // side limbs leave the stem at 30° or more, so thin lines never run alongside it
      const ang = Math.max(attach.has(c.id) ? (30 * Math.PI) / 180 : 0, Math.min(Math.atan2(Math.abs(dx), rise) * 1.08, (65 * Math.PI) / 180));
      const s = dx >= 0 ? 1 : -1;
      const curve: [P, P, P, P] = [
        a,
        { x: a.x + s * Math.sin(ang) * chord * 0.4 + (r() - 0.5) * 8, y: a.y - Math.cos(ang) * chord * 0.4 },
        { x: to.x - dx * 0.08 + (r() - 0.5) * 8, y: to.y + rise * 0.38 },
        to,
      ];
      const start = attach.has(c.id) ? Math.min(trunkW * 0.8, cw * 1.25) : Math.min(w * 0.94, cw * 1.18);
      limbs.push({ ...limb(curve, start, cw, { hatch: true, rand: r, flare: cw * 0.55 }), to: c.id });
      if (attach.has(c.id)) collars.push({ x: a.x, y: a.y, r: start * 0.6 });
      grow(c);
    }
    if (n === crown) return;
    // tip: leaves end at their own point; forks send up a short leader that carries their bud
    let tipPos: P = { x: n.x, y: n.y };
    let angle = -Math.PI / 2;
    if (n.children.length) {
      const lean = n.children.length === 1 ? -n.children[0].side * 0.55 : (r() - 0.5) * 0.35;
      angle = -Math.PI / 2 + lean;
      const len = LEVEL * 0.42;
      const end = { x: n.x + Math.cos(angle) * len, y: n.y + Math.sin(angle) * len };
      limbs.push(
        limb([{ x: n.x, y: n.y }, { x: n.x + Math.cos(angle) * len * 0.3, y: n.y - len * 0.4 }, { x: end.x, y: end.y + len * 0.2 }, end], tipDraw * 1.25, tipDraw * 0.7, {
          rand: r,
          steps: 10,
        }),
      );
      limbs[limbs.length - 1].to = n.id;
      limbs[limbs.length - 1].spur = true;
      tipPos = end;
    } else if (n.parentId || crown) {
      const p = from(n);
      angle = Math.atan2(n.y - p.y, (n.x - p.x) * 0.35) * 0.4 + (-Math.PI / 2) * 0.6;
    }
    tips.push({
      id: n.id,
      title: n.title,
      cooks: n.cooks,
      score: n.score ?? null,
      stage: stageOf(n),
      x: tipPos.x,
      y: tipPos.y,
      angle,
      side: tipPos.x < baseX - 4 ? "left" : tipPos.x > baseX + 4 ? "right" : n.side < 0 ? "left" : "right",
      depth: n.depth,
      size: n.size,
      parentId: n.parentId,
    });
  };
  grow(top);

  // ghost bud for "your twist"
  let ghost: TreeDrawing["ghost"] = null;
  const g = options.ghostOn ? byId.get(options.ghostOn) : null;
  if (g) {
    const tip = tips.find((t) => t.id === g.id)!;
    // grow nearly straight up and slightly outward: clear of the stem, the lit lineage and the version's own label
    const s = tip.side === "left" ? -1 : 1;
    const ang = -Math.PI / 2 + s * 0.25;
    ghost = { x: tip.x + Math.cos(ang) * 40, y: tip.y + Math.sin(ang) * 40, angle: ang, parentId: g.id, fromX: tip.x, fromY: tip.y };
  }

  // ground line, hand-drawn
  const span = Math.max(trunkW * 6, cols * slot * 0.42, 140);
  const gr = rng(hash(top.id + "ground"));
  let line = `M${n1(baseX - span)} ${n1(groundY + 1)}`;
  // a low mound around the trunk that sinks away at the ends
  for (let x = baseX - span + 18; x <= baseX + span; x += 18)
    line += `L${n1(x)} ${n1(groundY + 6 * Math.pow((x - baseX) / span, 2) + (gr() - 0.5) * 2.2)}`;

  // bounds
  const xs = [...tips.map((t) => t.x), baseX - span, baseX + span, ...all.map((n) => n.x)];
  const ys = [...tips.map((t) => t.y), groundY + 60];
  const minX = Math.min(...xs) - 40;
  const maxX = Math.max(...xs) + 40;
  const minY = Math.min(...ys) - 44;
  const maxY = Math.max(...ys);
  return {
    viewBox: [minX, minY, maxX - minX, maxY - minY],
    limbs,
    roots: roots_,
    collars,
    ground: { y: groundY, line, x0: baseX - span, x1: baseX + span, rootX: baseX },
    tips,
    ghost,
    seedling: total === 1,
  };
}

// ---------------------------------------------------------------- drawing

export const TREE_INK = {
  ink: "#3B2A1E",
  bark: "#6B4F3A",
  barkEdge: "#4A3628",
  barkLight: "#A88765",
  leaf: "#7E9F4E",
  leafDark: "#4E6B3A",
  bud: "#B7C98A",
  budDark: "#7D9550",
  fruit: "#C8582B",
  fruitLight: "#E8946A",
  soil: "#C9B79A",
  petal: "#FFF4DC",
  eye: "#F2C14E",
};

const C = TREE_INK;

function rot(x: number, y: number, a: number, px: number, py: number) {
  return { x: x + px * Math.cos(a) - py * Math.sin(a), y: y + px * Math.sin(a) + py * Math.cos(a) };
}

/** A leaf as a botanical drawing: ink outline, wash, one darker half, midrib. */
export function leafSvg(x: number, y: number, a: number, len: number): string {
  const w = len * 0.4;
  const P = (px: number, py: number) => {
    const p = rot(x, y, a, px, py);
    return `${n1(p.x)} ${n1(p.y)}`;
  };
  const outline = `M${P(0, 0)}C${P(len * 0.3, -w)} ${P(len * 0.75, -w * 0.75)} ${P(len, 0)}C${P(len * 0.75, w * 0.75)} ${P(len * 0.3, w)} ${P(0, 0)}Z`;
  const half = `M${P(0, 0)}C${P(len * 0.3, w)} ${P(len * 0.75, w * 0.75)} ${P(len, 0)}Z`;
  return (
    `<path d="${outline}" fill="${C.leaf}" fill-opacity=".85"/>` +
    `<path d="${half}" fill="${C.leafDark}" fill-opacity=".35"/>` +
    `<path d="${outline}" fill="none" stroke="${C.ink}" stroke-width=".9"/>` +
    `<path d="M${P(0, 0)}L${P(len * 0.9, 0)}" stroke="${C.ink}" stroke-width=".6" stroke-opacity=".7"/>`
  );
}


/** Five cream petals round a butter-yellow eye: a version that is being cooked but isn't ranked yet. */
export function blossomSvg(x: number, y: number, r = 7.5): string {
  let petals = "";
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(a) * r * 0.62;
    const py = y + Math.sin(a) * r * 0.62;
    petals += `<ellipse cx="${n1(px)}" cy="${n1(py)}" rx="${n1(r * 0.5)}" ry="${n1(r * 0.36)}" transform="rotate(${n1((a * 180) / Math.PI)} ${n1(px)} ${n1(py)})" fill="${C.petal}" stroke="${C.ink}" stroke-width=".8"/>`;
  }
  return petals + `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * 0.3)}" fill="${C.eye}" stroke="${C.ink}" stroke-width=".7"/>`;
}

/** The growth stage at a tip. */
export function stageSvg(t: { x: number; y: number; angle: number; stage: Stage }): string {
  const { x, y, angle: a, stage } = t;
  if (stage === "fruit") {
    // the fruit hangs straight down from its spur on a short stalk, a leaf beside it
    const fx = x + Math.cos(a) * 3;
    const fy = y + 15;
    return (
      leafSvg(x, y, a - 0.95, 15) +
      `<path d="M${n1(x)} ${n1(y)}Q${n1(x + 3)} ${n1(y + 3)} ${n1(fx)} ${n1(fy - 9)}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>` +
      `<circle cx="${n1(fx)}" cy="${n1(fy)}" r="9.5" fill="${C.fruit}" fill-opacity=".92"/>` +
      `<ellipse cx="${n1(fx - 3)}" cy="${n1(fy - 3)}" rx="3.2" ry="2.2" fill="${C.fruitLight}" fill-opacity=".8"/>` +
      `<circle cx="${n1(fx)}" cy="${n1(fy)}" r="9.5" fill="none" stroke="${C.ink}" stroke-width="1"/>`
    );
  }
  if (stage === "blossom") {
    const b = rot(x, y, a, 7, 0);
    return leafSvg(x, y, a - 0.9, 15) + leafSvg(x, y, a + 0.85, 13) + blossomSvg(b.x, b.y);
  }
  if (stage === "seed") {
    // a seedling: two seed leaves and a bud
    return leafSvg(x, y + 4, a - 1.15, 20) + leafSvg(x, y + 4, a + 1.15, 20) + budSvg(x, y, a, 1);
  }
  return budSvg(x, y, a, 1);
}

export function budSvg(x: number, y: number, a: number, scale: number, ghost = false): string {
  const L = 15 * scale;
  const W = 5.2 * scale;
  const P = (px: number, py: number) => {
    const p = rot(x, y, a, px, py);
    return `${n1(p.x)} ${n1(p.y)}`;
  };
  const outline = `M${P(-1, -W * 0.6)}C${P(L * 0.35, -W * 1.25)} ${P(L * 0.8, -W * 0.55)} ${P(L, 0)}C${P(L * 0.8, W * 0.55)} ${P(L * 0.35, W * 1.25)} ${P(-1, W * 0.6)}Z`;
  if (ghost) return `<path d="${outline}" fill="#FFFDF8" stroke="${C.fruit}" stroke-width="1.3" stroke-dasharray="3 3"/>`;
  const scale1 = `M${P(L * 0.12, -W * 0.9)}Q${P(L * 0.5, -W * 0.2)} ${P(L * 0.95, 0)}`;
  const scale2 = `M${P(L * 0.05, W * 0.85)}Q${P(L * 0.45, W * 0.5)} ${P(L * 0.7, W * 0.25)}`;
  return (
    `<path d="${outline}" fill="${C.bud}" fill-opacity=".95"/>` +
    `<path d="M${P(-1, W * 0.6)}C${P(L * 0.35, W * 1.25)} ${P(L * 0.8, W * 0.55)} ${P(L, 0)}L${P(-1, 0)}Z" fill="${C.budDark}" fill-opacity=".45"/>` +
    `<path d="${outline}" fill="none" stroke="${C.ink}" stroke-width="1"/>` +
    `<path d="${scale1}" fill="none" stroke="${C.ink}" stroke-width=".7" stroke-opacity=".8"/>` +
    `<path d="${scale2}" fill="none" stroke="${C.ink}" stroke-width=".7" stroke-opacity=".6"/>`
  );
}

/** The wood, roots and ground as one SVG fragment (no tags, no links). `id` keeps gradient ids unique per page. */
export function treeArtSvg(d: TreeDrawing, opts: { soilLabel?: string; id?: string } = {}): string {
  const id = opts.id ?? "td";
  const wood = (l: Limb) =>
    `<path d="${l.d}" fill="${C.bark}"/>` +
    `<path d="${l.light}" fill="${C.barkLight}" fill-opacity=".55"/>` +
    (l.hatch.length ? `<path d="${l.hatch.join("")}" stroke="${C.barkEdge}" stroke-width=".8" stroke-linecap="round" fill="none" stroke-opacity=".8"/>` : "");
  const outline = (l: Limb) => `<path d="${l.d}" fill="none" stroke="${C.barkEdge}" stroke-width="1.15" stroke-linejoin="round"/>`;
  const g = d.ground;
  const span = (g.x1 - g.x0) / 2;
  return [
    `<defs>` +
      // soil: a wash that is strongest at the trunk and fades out sideways and downward
      `<radialGradient id="${id}-soil"><stop offset="0" stop-color="${C.soil}" stop-opacity=".85"/><stop offset=".65" stop-color="${C.soil}" stop-opacity=".35"/><stop offset="1" stop-color="${C.soil}" stop-opacity="0"/></radialGradient>` +
      `<linearGradient id="${id}-line" x1="${n1(g.x0)}" x2="${n1(g.x1)}" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.ink}" stop-opacity="0"/><stop offset=".22" stop-color="${C.ink}" stop-opacity="1"/><stop offset=".78" stop-color="${C.ink}" stop-opacity="1"/><stop offset="1" stop-color="${C.ink}" stop-opacity="0"/></linearGradient>` +
      // roots fade out as they go under the soil
      `<linearGradient id="${id}-rootfade" x1="0" x2="0" y1="${n1(g.y - 4)}" y2="${n1(g.y + 30)}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>` +
      `<mask id="${id}-roots" maskUnits="userSpaceOnUse" x="${n1(g.x0 - 50)}" y="${n1(g.y - 60)}" width="${n1(span * 2 + 100)}" height="140"><rect x="${n1(g.x0 - 50)}" y="${n1(g.y - 60)}" width="${n1(span * 2 + 100)}" height="140" fill="url(#${id}-rootfade)"/></mask>` +
      `</defs>`,
    `<ellipse cx="${n1(g.rootX)}" cy="${n1(g.y + 10)}" rx="${n1(span)}" ry="${n1(Math.min(34, span * 0.16))}" fill="url(#${id}-soil)"/>`,
    `<g mask="url(#${id}-roots)">${d.roots.map(outline).join("")}${d.roots.map(wood).join("")}</g>`,
    `<path d="${g.line}" fill="none" stroke="url(#${id}-line)" stroke-width="1.1" stroke-linecap="round"/>`,
    // outlines first, then fills on top hide the inner overlaps: limbs merge into one piece of wood
    d.limbs.map(outline).join(""),
    d.limbs.map((l) => `<path d="${l.d}" fill="${C.bark}"/>`).join("") +
      d.collars.map((c) => `<circle cx="${n1(c.x)}" cy="${n1(c.y)}" r="${n1(c.r)}" fill="${C.bark}"/>`).join(""),
    d.limbs.map((l) => `<path d="${l.light}" fill="${C.barkLight}" fill-opacity=".5"/>`).join(""),
    d.limbs.map((l) => (l.hatch.length ? `<path d="${l.hatch.join("")}" stroke="${C.barkEdge}" stroke-width=".8" stroke-linecap="round" fill="none" stroke-opacity=".75"/>` : "")).join(""),
    d.tips.map(stageSvg).join(""),
    opts.soilLabel
      ? `<text x="${n1(g.rootX)}" y="${n1(g.y + 34)}" text-anchor="middle" font-family="Caveat, cursive" font-size="20" fill="${C.barkEdge}">${escapeXml(opts.soilLabel)}</text>`
      : "",
  ].join("");
}

export function escapeXml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** The short line under a version's name: what stage it is at and what it still needs. */
export function stageLabel(t: { stage: Stage; cooks: number; score?: number | null }, rankAt = 3): string {
  if (t.stage === "fruit") return t.score != null ? `★ ${t.score.toFixed(1)} · ${t.cooks} cooks` : `Ranked · ${t.cooks} cooks`;
  if (t.stage === "blossom") return `${t.cooks} cook${t.cooks === 1 ? "" : "s"} · needs ${Math.max(1, rankAt - t.cooks)} more`;
  return `New · needs ${rankAt} cooks`;
}

/** Splits a title into at most two lines of about `max` characters. */
export function wrapTitle(title: string, max: number): string[] {
  if (title.length <= max) return [title];
  const words = title.split(" ");
  let a = "";
  let i = 0;
  while (i < words.length && (a + " " + words[i]).trim().length <= max) a = (a + " " + words[i++]).trim();
  if (!a) return [title.slice(0, max - 1) + "…"];
  let b = words.slice(i).join(" ");
  if (b.length > max + 9) b = b.slice(0, max + 8).trimEnd() + "…";
  return [a, b];
}

// ---------------------------------------------------------------- labels

export type PlacedTag = {
  tip: Tip;
  mode: "card" | "plain" | "inline";
  lines: string[];
  meta: string;
  /** Top-left corner and size of the tag. */
  x: number;
  y: number;
  w: number;
  h: number;
  side: "left" | "right";
  /** Leader line from the tip to the tag (card mode only). */
  leader: string | null;
};

/**
 * Where version names go.
 * - Up to `maxCards` versions (12): a column of hang tags each side of the crown, sorted by tip height,
 *   joined by straight leaders, so lines never cross.
 * - More than that: no cards. The top `inline` fruit (5) get a small name beside them; the rest show on hover/focus.
 * - `compact` (phones): every version up to `maxCards` gets a small inline name instead of a card.
 */
export function layoutTags(d: TreeDrawing, o: { maxCards?: number; inline?: number; compact?: boolean; rankAt?: number } = {}): PlacedTag[] {
  const maxCards = o.maxCards ?? 8;
  const rankAt = o.rankAt ?? 3;
  const tips = d.tips;
  const crownMin = Math.min(...tips.map((t) => t.x), d.ground.rootX) - 26;
  const crownMax = Math.max(...tips.map((t) => t.x), d.ground.rootX) + 26;
  const out: PlacedTag[] = [];

  if (tips.length <= maxCards) {
    // phones: the same columns as plain text, narrower, no card
    const plain = !!o.compact;
    for (const side of ["left", "right"] as const) {
      let bottom = -Infinity;
      let i = 0;
      for (const t of tips.filter((t) => t.side === side).sort((a, b) => a.y - b.y)) {
        i++;
        const lines = wrapTitle(t.title, plain ? 17 : 26);
        const meta = stageLabel(t, rankAt);
        const w = Math.max(...lines.map((l) => l.length * (plain ? 6.6 : 7.1)), meta.length * 5.9) + (plain ? 28 : 44);
        const h = 14 + lines.length * 16 + 16;
        const markY = t.stage === "fruit" ? t.y + 15 : t.y;
        const y = Math.max(markY - h / 2, bottom + 10);
        bottom = y + h;
        const s = side === "left" ? -1 : 1;
        const edge = side === "left" ? crownMin + (plain ? 10 : 0) : crownMax - (plain ? 10 : 0);
        const x = side === "left" ? edge - w : edge;
        const cy = y + h / 2;
        const from = t.x + s * (t.stage === "fruit" ? 13 : 10);
        // straight along the tip's height; a tag that had to move down gets a right-angled elbow, and lower
        // tags turn further in, so no two leaders ever cross
        const turn = s > 0 ? Math.max(edge - (6 + 9 * i), from + 6) : Math.min(edge + 6 + 9 * i, from - 6);
        const leader = Math.abs(cy - markY) < 1 ? `M${n1(from)} ${n1(markY)}H${n1(edge)}` : `M${n1(from)} ${n1(markY)}H${n1(turn)}V${n1(cy)}H${n1(edge)}`;
        out.push({ tip: t, mode: plain ? "plain" : "card", lines, meta, x, y, w, h, side, leader });
      }
    }
    return out;
  }

  // up to 30 versions every tip gets its name; past that only the best fruit, the rest on hover
  const chosen =
    tips.length <= 30
      ? tips
      : tips
          .filter((t) => t.stage === "fruit")
          .sort((a, b) => (b.score ?? 0) - (a.score ?? 0) || b.cooks - a.cooks)
          .slice(0, o.inline ?? 5);
  const placed: PlacedTag[] = [];
  for (const t of [...chosen].sort((a, b) => a.y - b.y)) {
    const lines = wrapTitle(t.title, o.compact ? 16 : 20);
    const meta = stageLabel(t, rankAt);
    const w = Math.max(...lines.map((l) => l.length * 6.4));
    const h = lines.length * 14 + 2;
    const s = t.side === "left" ? -1 : 1;
    const x = s > 0 ? t.x + 16 : t.x - 16 - w;
    let y = t.y + (t.stage === "fruit" ? 6 : -8);
    // step down past other names and other versions' tips until the name sits in clear space
    const hit = () =>
      placed.some((p) => p.x < x + w && x < p.x + p.w && p.y < y + h && y < p.y + p.h) ||
      tips.some((q) => q !== t && q.x + 12 > x && q.x - 12 < x + w && q.y + 26 > y && q.y - 12 < y + h);
    for (let i = 0; i < 8 && hit(); i++) y += 10;
    const tag: PlacedTag = { tip: t, mode: "inline", lines, meta, x, y, w, h, side: t.side, leader: null };
    placed.push(tag);
  }
  return placed;
}

// ---------------------------------------------------------------- the whole picture

export type TreeSvgOptions = {
  /** Dish name, for the accessible title and summary. */
  dish: string;
  hrefFor: (versionId: string) => string;
  /** Where "+ Twist this" goes, for the ghost bud. */
  twistHref?: (versionId: string) => string;
  soilLabel?: string;
  id?: string;
  compact?: boolean;
  rankAt?: number;
  /** Width in px to render at; the height follows. */
  width?: number;
  /** Always show the ghost bud (for previews); normally it appears on hover or focus. */
  showGhost?: boolean;
};

/** One accessible SVG: the drawing, every version as a link with a focus ring, its tag, and the ghost bud. */
export function treeSvg(d: TreeDrawing, o: TreeSvgOptions): string {
  const id = o.id ?? "td";
  const rankAt = o.rankAt ?? 3;
  const tags = layoutTags(d, { compact: o.compact, rankAt });
  const tagOf = new Map(tags.map((t) => [t.tip.id, t]));
  const [vx, vy, vw, vh] = d.viewBox;
  const minX = Math.min(vx, ...tags.map((t) => t.x - 18));
  const maxX = Math.max(vx + vw, ...tags.map((t) => t.x + t.w + 18));
  const maxY = Math.max(vy + vh, ...tags.map((t) => t.y + t.h + 8));
  const W = maxX - minX;
  const H = maxY - vy;
  const ranked = d.tips.filter((t) => t.stage === "fruit").length;
  const root = d.tips.find((t) => t.parentId === null);
  const summary =
    `${d.tips.length} version${d.tips.length === 1 ? "" : "s"} of ${o.dish}` +
    (root && d.tips.length > 1 ? `, all grown from ${root.title}` : "") +
    `. ${ranked} ranked, ${d.tips.length - ranked} still need${d.tips.length - ranked === 1 ? "s" : ""} cooks.`;

  const glyph = (t: Tip, x: number, y: number) =>
    t.stage === "fruit"
      ? `<circle cx="${n1(x)}" cy="${n1(y)}" r="5" fill="${C.fruit}" stroke="${C.ink}" stroke-width=".8"/>`
      : t.stage === "blossom"
        ? blossomSvg(x, y, 5.5)
        : budSvg(x, y + 6, -Math.PI / 2, 0.7);

  const links = d.tips
    .map((t) => {
      const tag = tagOf.get(t.id);
      const label = `${t.title}: ${stageLabel(t, rankAt)}`;
      let tagSvg = "";
      if (tag?.mode === "card" || tag?.mode === "plain") {
        const card = tag.mode === "card";
        tagSvg =
          `<path d="${tag.leader}" fill="none" stroke="${C.ink}" stroke-width=".7" stroke-opacity=".55"/>` +
          `<rect class="td-tagbox" x="${n1(tag.x)}" y="${n1(tag.y)}" width="${n1(tag.w)}" height="${n1(tag.h)}" rx="6" fill="${card ? "#FFFDF8" : "#FBF6EC"}" stroke="${card ? "#D9C8AC" : "none"}" stroke-width="1"/>` +
          (card ? `<circle cx="${n1(tag.side === "left" ? tag.x + tag.w - 7 : tag.x + 7)}" cy="${n1(tag.y + tag.h / 2)}" r="2.2" fill="#FBF6EC" stroke="#D9C8AC"/>` : "") +
          glyph(t, tag.x + 16, tag.y + 18) +
          tag.lines.map((l, i) => `<text x="${n1(tag.x + 30)}" y="${n1(tag.y + 22 + i * 16)}" class="td-name">${escapeXml(l)}</text>`).join("") +
          `<text x="${n1(tag.x + 30)}" y="${n1(tag.y + 22 + tag.lines.length * 16)}" class="td-meta">${escapeXml(tag.meta)}</text>`;
      } else if (tag) {
        const anchor = tag.side === "left" ? "end" : "start";
        const tx = tag.side === "left" ? tag.x + tag.w : tag.x;
        tagSvg =
          tag.lines.map((l, i) => `<text x="${n1(tx)}" y="${n1(tag.y + 12 + i * 14)}" text-anchor="${anchor}" class="td-name td-halo td-small">${escapeXml(l)}</text>`).join("");
      }
      const ry = t.stage === "fruit" ? t.y + 8 : t.y;
      return (
        `<a class="td-tip" href="${escapeXml(o.hrefFor(t.id))}" aria-label="${escapeXml(label)}">` +
        `<circle cx="${n1(t.x)}" cy="${n1(ry)}" r="20" fill="transparent"/>` +
        `<circle class="td-ring" cx="${n1(t.x)}" cy="${n1(ry)}" r="17" fill="none"/>` +
        tagSvg +
        `<title>${escapeXml(label)}</title></a>`
      );
    })
    .join("");

  const gh = d.ghost;
  const ghost =
    gh && o.twistHref
      ? `<a class="td-ghost${o.showGhost ? " td-show" : ""}" href="${escapeXml(o.twistHref(gh.parentId))}" aria-label="Twist this version">` +
        `<path d="M${n1(gh.fromX)} ${n1(gh.fromY)}Q${n1((gh.fromX + gh.x) / 2)} ${n1(gh.fromY - 3)} ${n1(gh.x)} ${n1(gh.y)}" fill="none" stroke="${C.bark}" stroke-width="2" stroke-linecap="round"/>` +
        budSvg(gh.x, gh.y, gh.angle, 1.05, true) +
        `<text x="${n1(gh.x + (gh.x < gh.fromX ? -10 : 10))}" y="${n1(gh.y - 10)}" text-anchor="${gh.x < gh.fromX ? "end" : "start"}" class="td-twist td-halo">+ Twist this</text></a>`
      : "";

  const css =
    `.td-name{font-family:var(--font-fraunces),Fraunces,Georgia,serif;font-size:13px;font-weight:600;fill:#2B211B}` +
    `.td-small{font-size:12px}` +
    `.td-meta{font-family:var(--font-source-sans),"Source Sans 3",system-ui,sans-serif;font-size:11px;fill:#6B5D52}` +
    `.td-twist{font-family:Caveat,cursive;font-size:19px;fill:#8F3E1D}` +
    `.td-halo{paint-order:stroke;stroke:#FBF6EC;stroke-width:4px;stroke-linejoin:round}` +
    `.td-tip{cursor:pointer;outline:none}.td-ring{stroke:#8F3E1D;stroke-width:2.5;opacity:0}` +
    `.td-tip:focus-visible .td-ring,.td-tip:hover .td-ring{opacity:1}.td-tip:hover .td-tagbox,.td-tip:focus-visible .td-tagbox{stroke:#B4532A;stroke-width:1.6}` +
    `.td-ghost{opacity:0;transition:opacity .2s;outline:none}.td-ghost.td-show,#${id}:hover .td-ghost,#${id}:focus-within .td-ghost{opacity:1}` +
    `@media (prefers-reduced-motion:reduce){.td-ghost{transition:none}}`;

  const width = o.width ?? W;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" id="${id}" role="group" aria-labelledby="${id}-t ${id}-d" viewBox="${n1(minX)} ${n1(vy)} ${n1(W)} ${n1(H)}" width="${n1(width)}" height="${n1((width * H) / W)}">` +
    `<title id="${id}-t">Family tree of ${escapeXml(o.dish)}</title><desc id="${id}-d">${escapeXml(summary)}</desc>` +
    `<style>${css}</style>` +
    `<g aria-hidden="true">${treeArtSvg(d, { soilLabel: o.soilLabel, id })}</g>` +
    links +
    ghost +
    `</svg>`
  );
}

// ---------------------------------------------------------------- clean flat style (default since 2026-12-16)

/**
 * Clean flat style (Alan, 2026-12-16: "clean and simple, but still a tree"): the same geometry drawn as a
 * flat-vector illustration. Two-tone bark with a flared trunk, tapered limbs, flat almond leaves, a pale canopy,
 * a soft shadow for ground. No outlines, hatching or texture. One accent colour (terracotta) for cook progress,
 * ranked fruit and a highlighted lineage.
 */
export const CLEAN = {
  bark: "#9A8573",
  barkLit: "#B5A28F",
  leaf: "#8DB07A",
  leafDeep: "#6F9A5D",
  bud: "#CFE0B8",
  canopy: "#E8EFDE",
  shadow: "#E6DCCD",
  track: "#E3D9CC",
  accent: "#B4532A",
  paper: "#FBF6EC",
  ink: "#2B211B",
  muted: "#6B5D52",
};

/** A tapered band along a cubic; `shift` moves it toward the lit (upper-left) side, as a share of its width. */
function taper(c: [P, P, P, P], w0: number, w1: number, o: { flare?: number; shift?: number; band?: number; from?: number; steps?: number } = {}): string {
  const steps = o.steps ?? 20;
  const l: P[] = [];
  const r: P[] = [];
  const t0 = o.from ?? 0;
  for (let i = 0; i <= steps; i++) {
    const t = t0 + (i / steps) * (1 - t0);
    const p = cubic(...c, t);
    const d = tangent(...c, t);
    const full = w0 + (w1 - w0) * t + (o.flare && t < 0.2 ? o.flare * Math.pow(1 - t / 0.2, 2) : 0);
    let nx = -d.y;
    let ny = d.x;
    if (nx * -0.6 + ny * -0.8 < 0) (nx = -nx), (ny = -ny); // normal toward the light
    const w = o.band ? full * o.band * (t0 > 0 ? Math.min(1, (t - t0) / 0.12) : 1) : full;
    const cx = p.x + nx * full * (o.shift ?? 0);
    const cy = p.y + ny * full * (o.shift ?? 0);
    l.push({ x: cx + (nx * w) / 2, y: cy + (ny * w) / 2 });
    r.push({ x: cx - (nx * w) / 2, y: cy - (ny * w) / 2 });
  }
  const td = tangent(...c, 1);
  const e = c[3];
  const w1e = o.band ? w1 * o.band : w1;
  const cap = { x: e.x + td.x * w1e * 0.7, y: e.y + td.y * w1e * 0.7 };
  return "M" + l.map((p) => `${n1(p.x)} ${n1(p.y)}`).join("L") + `Q${n1(cap.x)} ${n1(cap.y)} ` + r.reverse().map((p) => `${n1(p.x)} ${n1(p.y)}`).join("L") + "Z";
}

function flatLeaf(x: number, y: number, a: number, len: number, fill: string): string {
  const wd = len * 0.44;
  const P = (u: number, v: number) => {
    const q = rot(x, y, a, u, v);
    return `${n1(q.x)} ${n1(q.y)}`;
  };
  return `<path d="M${P(0, 0)}Q${P(len * 0.45, -wd)} ${P(len, 0)}Q${P(len * 0.45, wd)} ${P(0, 0)}Z" fill="${fill}"/>`;
}

/** The marker at a version's tip: a closed bud when new, open leaves and a progress ring while it collects cooks, a fruit once ranked. */
export function cleanStageSvg(t: { x: number; y: number; angle: number; stage: Stage; cooks: number }, rankAt = 3): string {
  const { x, y, angle: a } = t;
  if (t.stage === "fruit")
    return flatLeaf(x, y, a - 0.9, 13, CLEAN.leafDeep) + flatLeaf(x, y, a + 0.9, 11, CLEAN.leaf) + `<circle class="td-node" cx="${n1(x)}" cy="${n1(y + 3)}" r="8" fill="${CLEAN.accent}"/>` + flatLeaf(x + 1, y - 4, -Math.PI / 2 + 0.6, 7, CLEAN.leafDeep);
  if (t.stage === "blossom") {
    const f = Math.min(0.999, t.cooks / rankAt);
    const r = 8;
    const e = -Math.PI / 2 + f * Math.PI * 2;
    return (
      flatLeaf(x, y, a - 0.95, 16, CLEAN.leaf) + flatLeaf(x, y, a + 0.9, 14, CLEAN.leafDeep) + flatLeaf(x, y, a, 17, CLEAN.leaf) +
      `<g class="td-node"><circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${CLEAN.paper}" stroke="#E6DAC6" stroke-width="2.5"/>` +
      `<path d="M${n1(x)} ${n1(y - r)}A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${n1(x + Math.cos(e) * r)} ${n1(y + Math.sin(e) * r)}" fill="none" stroke="${CLEAN.accent}" stroke-width="2.8" stroke-linecap="round"/></g>`
    );
  }
  // new: two small leaves and a closed pale bud
  return flatLeaf(x, y, a - 0.95, 11, CLEAN.leaf) + flatLeaf(x, y, a + 0.95, 10, CLEAN.leafDeep) + `<g class="td-node">${flatLeaf(x, y, a, 15, CLEAN.bud)}${flatLeaf(x, y, a, 15 * 0.55, CLEAN.leaf)}</g>`;
}

/** Bark, canopy and shadow (no labels or links), shared by the full tree and the mini tree. */
function cleanArt(d: TreeDrawing, o: { id: string; path?: Set<string>; stages?: boolean; rankAt?: number; unit?: number }): string {
  const u = o.unit ?? 0; // mini mode: the size of one rendered pixel, in drawing units
  const n = d.tips.length;
  const lit = !!o.path && o.path.size > 0;
  const ws = d.limbs.flatMap((l) => [l.width, l.endWidth]);
  const minW = Math.min(...ws);
  const maxW = Math.max(...ws);
  const trunkPx = Math.max(n === 1 ? 5 : Math.min(26, 12 + 2.7 * Math.sqrt(n)), u * 4.5);
  const tipPx = Math.max(2.2, u * 1.2);
  const px = (w: number) => tipPx + ((w - minW) / Math.max(1, maxW - minW)) * (trunkPx - tipPx);
  const dim = (on: boolean) => (lit && !on ? ` class="td-dim"` : "");

  // canopy: one smooth shape, the convex hull of the tips grown by a radius (a round-joined stroke),
  // so it never scallops into bubbles or floats outside the branches
  const canopyR = u ? 30 : 34;
  const hull = convexHull(d.tips.map((t) => ({ x: t.x, y: t.y + 4 })));
  const hullD = hull.length ? "M" + hull.map((p) => `${n1(p.x)} ${n1(p.y)}`).join("L") + "Z" : "";
  const canopy =
    n === 1 || !hullD
      ? ""
      : `<path${dim(false)} d="${hullD}" fill="${u ? "#DCE8CD" : CLEAN.canopy}" stroke="${u ? "#DCE8CD" : CLEAN.canopy}" stroke-width="${canopyR * 2}" stroke-linejoin="round"/>`;

  const g = d.ground;
  const shadow = `<ellipse cx="${n1(g.rootX)}" cy="${n1(g.y + 3)}" rx="${n1(Math.max(40, trunkPx * 4.5))}" ry="${n1(Math.max(4, trunkPx * 0.4))}" fill="${CLEAN.shadow}"/>`;

  // all bark fills first, then the lit bands, then any highlighted lineage as a centre stroke
  const fills = d.limbs
    .map((l, i) => {
      const on = lit && l.to != null && o.path!.has(l.to);
      const w0 = px(l.width);
      const w1 = px(l.endWidth);
      return `<path${dim(on)} d="${taper(l.c, w0, w1, { flare: i === 0 ? w0 * 0.9 : w1 * 0.35 })}" fill="${CLEAN.bark}"/>`;
    })
    .join("");
  const bands = d.limbs
    .map((l, i) => {
      const on = lit && l.to != null && o.path!.has(l.to);
      const w0 = px(l.width);
      return w0 > 6 ? `<path${dim(on)} d="${taper(l.c, w0, px(l.endWidth), { shift: 0.16, band: 0.27, from: i === 0 ? 0.22 : 0.08 })}" fill="${CLEAN.barkLit}"/>` : "";
    })
    .join("");
  const veins = lit
    ? d.limbs
        .filter((l) => l.to != null && o.path!.has(l.to))
        .map((l) => `<path d="${l.spine}" fill="none" stroke="${CLEAN.accent}" stroke-width="${n1(Math.max(1.6, ((px(l.width) + px(l.endWidth)) / 2) * 0.38))}" stroke-linecap="round"/>`)
        .join("")
    : "";
  const bark = fills + bands + veins;

  if (u)
    return (
      canopy + shadow + bark +
      (n === 1 ? d.tips.map((t) => flatLeaf(t.x, t.y + u, -Math.PI / 2 - 1.1, u * 13, CLEAN.leaf) + flatLeaf(t.x, t.y + u, -Math.PI / 2 + 1.1, u * 13, CLEAN.leafDeep)).join("") : "") +
      d.tips.map((t) => `<circle cx="${n1(t.x)}" cy="${n1(t.y)}" r="${n1(u * 2.6)}" fill="${t.stage === "fruit" ? CLEAN.accent : t.stage === "blossom" ? CLEAN.leafDeep : CLEAN.leaf}"/>`).join("")
    );
  const stages = o.stages === false ? "" : d.tips.map((t) => `<g${dim(o.path?.has(t.id) ?? false)}>${cleanStageSvg(t, o.rankAt)}</g>`).join("");
  return canopy + shadow + bark + stages;
}


/**
 * Thin branch style (Alan, 2026-12-16 14:18: "conceptual… simple, more linear, thinner… people immediately know these
 * are the branches… only a tree if it's necessary"): smooth hairline branches that thicken slightly toward the origin,
 * a small leaf at each tip as the only botanical cue, and ring nodes. No trunk mass, canopy or shadow.
 */
function lineArt(d: TreeDrawing, o: { path?: Set<string>; rankAt?: number; unit?: number }): string {
  const u = o.unit ?? 0;
  const lit = !!o.path && o.path.size > 0;
  const ws = d.limbs.flatMap((l) => [l.width, l.endWidth]);
  const minW = Math.min(...ws);
  const maxW = Math.max(...ws);
  const thin = Math.max(1.5, u * 1.1);
  const thick = Math.max(2.2, u * 1.6);
  const px = (w: number) => thin + ((w - minW) / Math.max(1, maxW - minW)) * (thick - thin);
  const dim = (on: boolean) => (lit && !on ? ` class="td-dim"` : "");
  const lines = d.limbs
    .map((l) => {
      const on = lit && l.to != null && o.path!.has(l.to);
      const w = (px(l.width) + px(l.endWidth)) / 2;
      return `<path${dim(on)} d="${l.spine}" fill="none" stroke="${on ? CLEAN.accent : LINE.branch}" stroke-width="${n1(on ? Math.max(w, 2.4) : w)}" stroke-linecap="round"/>`;
    })
    .join("");
  const g = d.ground;
  // minis show at most 12 dots, ranked first, so a big tree doesn't turn into a cluster
  const shown = u ? new Set([...d.tips].sort((a, b) => (b.stage === "fruit" ? 1 : 0) - (a.stage === "fruit" ? 1 : 0) || b.cooks - a.cooks || a.depth - b.depth).slice(0, 12).map((t) => t.id)) : null;
  const nodes = d.tips
    .filter((t) => !shown || shown.has(t.id))
    .map((t) => {
      const on = o.path?.has(t.id) ?? false;
      if (u) return `<circle cx="${n1(t.x)}" cy="${n1(t.y)}" r="${n1(u * 2.4)}" fill="${t.stage === "fruit" ? CLEAN.accent : CLEAN.paper}" stroke="${t.stage === "fruit" ? CLEAN.accent : t.cooks > 0 ? CLEAN.accent : LINE.branch}" stroke-width="${n1(u * 1.1)}"/>`;
      return `<g${dim(on)}>${lineNodeSvg(t, o.rankAt ?? 3)}</g>`;
    })
    .join("");
  return lines + nodes;
}

export const LINE = { branch: "#BDAC98", track: "#E6DAC6" };

/** A version's node in the thin style: hollow ring when new, progress ring toward the cooks it needs, solid dot once ranked. */
export function lineNodeSvg(t: { x: number; y: number; stage: Stage; cooks: number }, rankAt = 3, size = 1): string {
  const { x, y } = t;
  if (t.stage === "fruit") return `<circle class="td-node" cx="${n1(x)}" cy="${n1(y)}" r="${n1(5.5 * size)}" fill="${CLEAN.accent}"/>`;
  if (t.stage === "blossom") {
    const r = 5.5 * size;
    const f = Math.min(0.999, t.cooks / rankAt);
    const e = -Math.PI / 2 + f * Math.PI * 2;
    return (
      `<g class="td-node"><circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${CLEAN.paper}" stroke="#D8CBB8" stroke-width="2.2"/>` +
      `<path d="M${n1(x)} ${n1(y - r)}A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${n1(x + Math.cos(e) * r)} ${n1(y + Math.sin(e) * r)}" fill="none" stroke="${CLEAN.accent}" stroke-width="2.4" stroke-linecap="round"/></g>`
    );
  }
  return `<circle class="td-node" cx="${n1(x)}" cy="${n1(y)}" r="${n1(5 * size)}" fill="${CLEAN.paper}" stroke="#A3937F" stroke-width="1.6"/>`;
}

export type CleanTreeOptions = TreeSvgOptions & {
  /** Show this version's lineage in the accent colour and fade the rest (what hover does in the app). */
  highlightId?: string | null;
  /** "line" (default): thin conceptual branches. "flat": the fuller flat-tree illustration. */
  style?: "line" | "flat";
};

type CleanLabel = { tip: Tip; lines: string[]; meta: string | null; x: number; y: number; w: number; h: number; anchor: "start" | "end" };

function cleanLabels(d: TreeDrawing, compact: boolean, rankAt: number): CleanLabel[] {
  const tips = d.tips;
  const many = tips.length > 12;
  const chosen = many
    ? [...tips].sort((a, b) => (b.stage === "fruit" ? 1 : 0) - (a.stage === "fruit" ? 1 : 0) || b.cooks - a.cooks || b.size - a.size).slice(0, 5)
    : tips;
  const out: CleanLabel[] = [];
  // the wood, sampled along every limb, so names never sit on a branch
  const wood: { x: number; y: number; r: number }[] = [];
  d.limbs.forEach((l, i) => {
    for (let k = 0; k <= 12; k++) {
      const p = cubic(...l.c, k / 12);
      wood.push({ x: p.x, y: p.y, r: i === 0 ? 12 : 5 });
    }
  });
  const onWood = (x: number, y: number, w: number, h: number) => wood.some((p) => p.x + p.r > x && p.x - p.r < x + w && p.y + p.r > y && p.y - p.r < y + h);
  const clash = (x: number, y: number, w: number, h: number, self: Tip) =>
    onWood(x, y, w, h) ||
    out.some((p) => p.x - 4 < x + w && x < p.x + p.w + 4 && p.y < y + h && y < p.y + p.h) ||
    tips.some((q) => q !== self && q.x + 18 > x && q.x - 18 < x + w && q.y + 16 > y && q.y - 18 < y + h);
  for (const t of [...chosen].sort((a, b) => a.y - b.y)) {
    const lines = wrapTitle(t.title, compact ? 17 : 24);
    const meta = many ? null : stageLabel(t, rankAt);
    const w = Math.max(...lines.map((l) => l.length * 7.6), meta ? meta.length * 6.4 : 0);
    const h = lines.length * 18 + (meta ? 16 : 0);
    let best: CleanLabel | null = null;
    for (const side of t.side === "left" ? [-1, 1] : [1, -1]) {
      const x = side > 0 ? t.x + 24 : t.x - 24 - w;
      for (const dy of [0, -8, 8, -16, 16, 24, -24, 32, 40]) {
        const y = t.y - 13 + dy;
        if (!clash(x, y, w, h, t)) {
          best = { tip: t, lines, meta, x, y, w, h, anchor: side > 0 ? "start" : "end" };
          break;
        }
      }
      if (best) break;
    }
    if (!best) {
      const sd = t.side === "left" ? -1 : 1;
      best = { tip: t, lines, meta, x: sd > 0 ? t.x + 24 : t.x - 24 - w, y: t.y - 13, w, h, anchor: sd > 0 ? "start" : "end" };
    }
    out.push(best);
  }
  return out;
}

/** The tree in the clean flat style: one accessible SVG with a link per version, quiet labels and the ghost "Twist this". */
export function cleanTreeSvg(d0: TreeDrawing, o: CleanTreeOptions): string {
  const d = o.style === "flat" ? d0 : asBranchMap(d0);
  const id = o.id ?? "td";
  const rankAt = o.rankAt ?? 3;
  const n = d.tips.length;
  const byId = new Map(d.tips.map((t) => [t.id, t]));
  const path = new Set<string>();
  for (let cur = o.highlightId ? byId.get(o.highlightId) : undefined; cur; cur = cur.parentId ? byId.get(cur.parentId) : undefined) path.add(cur.id);
  const lit = path.size > 0;

  const g = d.ground;
  const lineStyle = o.style !== "flat";
  const origin = o.soilLabel && !(lineStyle && n > 1) ? `<text x="${n1(g.rootX)}" y="${n1(g.y + (o.style === "flat" ? 30 : 26))}" text-anchor="middle" class="td-origin">${escapeXml(o.soilLabel.toUpperCase())}</text>` : "";

  const labels = cleanLabels(d, !!o.compact, rankAt);
  const labelOf = new Map(labels.map((l) => [l.tip.id, l]));
  const nodes = d.tips
    .map((t) => {
      const lab = labelOf.get(t.id);
      const dim = lit && !path.has(t.id) ? " td-dim" : "";
      const label = `${t.title}: ${stageLabel(t, rankAt)}`;
      const tx = lab ? (lab.anchor === "start" ? lab.x : lab.x + lab.w) : 0;
      const rootLine = lineStyle && t.parentId === null && o.soilLabel && n > 1;
      const text = lab
        ? (rootLine ? `<text x="${n1(tx)}" y="${n1(lab.y - 4)}" text-anchor="${lab.anchor}" class="td-origin">${escapeXml(o.soilLabel!.toUpperCase())}</text>` : "") +
          lab.lines.map((l, i) => `<text x="${n1(tx)}" y="${n1(lab.y + 14 + i * 18)}" text-anchor="${lab.anchor}" class="td-name">${escapeXml(l)}</text>`).join("") +
          (lab.meta ? `<text x="${n1(tx)}" y="${n1(lab.y + 14 + lab.lines.length * 18)}" text-anchor="${lab.anchor}" class="td-meta">${escapeXml(lab.meta)}</text>` : "")
        : "";
      const anc: string[] = [];
      for (let cur: Tip | undefined = t; cur; cur = cur.parentId ? byId.get(cur.parentId) : undefined) anc.push(cur.id);
      return (
        `<a class="td-tip${dim}" href="${escapeXml(o.hrefFor(t.id))}" aria-label="${escapeXml(label)}" data-path="${escapeXml(anc.join(" "))}">` +
        `<circle cx="${n1(t.x)}" cy="${n1(t.y)}" r="22" fill="transparent"/>` +
        `<circle class="td-ring" cx="${n1(t.x)}" cy="${n1(t.y)}" r="15" fill="none"/>` +
        text +
        `<title>${escapeXml(label)}</title></a>`
      );
    })
    .join("");

  const gh = d.ghost;
  const ghost =
    gh && o.twistHref
      ? `<a class="td-ghost${o.showGhost ? " td-show" : ""}" href="${escapeXml(o.twistHref(gh.parentId))}" aria-label="Twist this version">` +
        `<path d="M${n1(gh.fromX)} ${n1(gh.fromY)}Q${n1((gh.fromX + gh.x) / 2)} ${n1(gh.fromY - 3)} ${n1(gh.x)} ${n1(gh.y)}" fill="none" stroke="${CLEAN.accent}" stroke-width="2" stroke-dasharray="2 4" stroke-linecap="round"/>` +
        `<circle cx="${n1(gh.x)}" cy="${n1(gh.y)}" r="10" fill="${CLEAN.paper}" stroke="${CLEAN.accent}" stroke-width="1.6"/>` +
        `<path d="M${n1(gh.x - 4.5)} ${n1(gh.y)}H${n1(gh.x + 4.5)}M${n1(gh.x)} ${n1(gh.y - 4.5)}V${n1(gh.y + 4.5)}" stroke="${CLEAN.accent}" stroke-width="1.8" stroke-linecap="round"/>` +
        `<text x="${n1(gh.x + (gh.x < gh.fromX ? -16 : 16))}" y="${n1(gh.y + 5)}" text-anchor="${gh.x < gh.fromX ? "end" : "start"}" class="td-twist">Twist this</text></a>`
      : "";

  const canopyR = o.style === "flat" ? (n === 1 ? 24 : 40) : 22;
  const xs = [...d.tips.map((t) => t.x - canopyR), ...d.tips.map((t) => t.x + canopyR), g.rootX - 80, g.rootX + 80];
  const minX = Math.min(...xs, ...labels.map((l) => l.x - 16), gh ? gh.x - 100 : Infinity);
  const maxX = Math.max(...xs, ...labels.map((l) => l.x + l.w + 16), gh ? gh.x + 100 : -Infinity);
  const minY = Math.min(...d.tips.map((t) => t.y - canopyR - 6), ...labels.map((l) => l.y - 8));
  const maxY = Math.max(g.y + (o.soilLabel ? 42 : 14), ...labels.map((l) => l.y + l.h + 8));
  const W = maxX - minX;
  const H = maxY - minY;

  const ranked = d.tips.filter((t) => t.stage === "fruit").length;
  const root = d.tips.find((t) => t.parentId === null);
  const summary =
    `${n} version${n === 1 ? "" : "s"} of ${o.dish}` + (root && n > 1 ? `, all grown from ${root.title}` : "") + `. ${ranked} ranked, ${n - ranked} still need${n - ranked === 1 ? "s" : ""} cooks.`;

  const sans = `var(--font-source-sans, "Source Sans 3"), -apple-system, system-ui, sans-serif`;
  const css =
    `.td-name,.td-meta{paint-order:stroke;stroke:${CLEAN.paper};stroke-width:4px;stroke-linejoin:round}` +
    `.td-name{font-family:${sans};font-size:15px;font-weight:600;fill:${CLEAN.ink}}` +
    `.td-meta{font-family:${sans};font-size:13px;fill:${CLEAN.muted}}` +
    `.td-origin{font-family:${sans};font-size:11px;font-weight:600;letter-spacing:.08em;fill:${CLEAN.muted}}` +
    `.td-twist{font-family:${sans};font-size:14px;font-weight:600;fill:#8F3E1D}` +
    `.td-dim{opacity:.3}` +
    `.td-tip{cursor:pointer;outline:none}.td-ring{stroke:${CLEAN.accent};stroke-width:2;opacity:0}.td-tip:focus-visible .td-ring{opacity:1}` +
    `.td-node{transform-box:fill-box;transform-origin:center;transition:transform .35s cubic-bezier(.34,1.56,.64,1)}` +
    `.td-ghost{opacity:0;transition:opacity .2s;outline:none}.td-ghost.td-show,#${id}:hover .td-ghost,#${id}:focus-within .td-ghost{opacity:1}` +
    `@media (prefers-reduced-motion:reduce){.td-node,.td-ghost{transition:none}}`;

  const width = o.width ?? W;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" id="${id}" role="group" aria-labelledby="${id}-t ${id}-d" viewBox="${n1(minX)} ${n1(minY)} ${n1(W)} ${n1(H)}" width="${n1(width)}" height="${n1((width * H) / W)}">` +
    `<title id="${id}-t">Family tree of ${escapeXml(o.dish)}</title><desc id="${id}-d">${escapeXml(summary)}</desc>` +
    `<style>${css}</style>` +
    `<g aria-hidden="true">${o.style === "flat" ? cleanArt(d, { id, path, rankAt }) : lineArt(d, { path, rankAt })}</g>` +
    origin +
    nodes +
    ghost +
    `</svg>`
  );
}

/** A small, label-free tree for cards and lists (about 48px): same flat drawing, no text or links. */
export function miniTreeSvg(d0: TreeDrawing, size = 48, style: "line" | "flat" = "line"): string {
  const d = style === "flat" ? d0 : asBranchMap(d0, true);
  const n = d.tips.length;
  const r = n === 1 ? 24 : 40;
  const xs = [...d.tips.map((t) => t.x), d.ground.rootX];
  const x0 = Math.min(...xs) - r;
  const x1 = Math.max(...xs) + r;
  const y0 = Math.min(...d.tips.map((t) => t.y)) - r;
  const y1 = d.ground.y + 10;
  const side = Math.max(x1 - x0, y1 - y0);
  const ox = x0 - (side - (x1 - x0)) / 2;
  const oy = y1 - side;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n1(ox)} ${n1(oy)} ${n1(side)} ${n1(side)}" width="${size}" height="${size}" aria-hidden="true">${style === "flat" ? cleanArt(d, { id: "mini", unit: side / size }) : lineArt(d, { unit: side / size })}</svg>`;
}

/** Convex hull (monotone chain). */
function convexHull(pts: P[]): P[] {
  const p = [...pts].sort((a, b) => a.x - b.x || a.y - b.y);
  if (p.length < 3) return p;
  const cross = (o: P, a: P, b: P) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lo: P[] = [];
  for (const q of p) {
    while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up: P[] = [];
  for (const q of [...p].reverse()) {
    while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// ---------------------------------------------------------------- branch list (default view on dish pages and phones)

export type BranchListOptions = {
  hrefFor: (versionId: string) => string;
  twistHref?: (versionId: string) => string;
  rankAt?: number;
  /** Extra line under the title, e.g. "by Alan · what changed". */
  noteFor?: (versionId: string) => string | undefined;
};

/**
 * Every version as a full-width row on one thin stem: twists are indented and their line curves off the parent.
 * Order: lineage first (parent before its twists), then rating and cooks among siblings. Rows are plain links,
 * so it's the accessible view as well as the quick way in.
 */
export function branchListHtml(versions: TreeVersion[], o: BranchListOptions): string {
  const rankAt = o.rankAt ?? 3;
  type R = TreeVersion & { kids: R[] };
  const byId = new Map<string, R>(versions.map((v) => [v.id, { ...v, kids: [] }]));
  const roots: R[] = [];
  for (const v of byId.values()) (v.parentId && byId.get(v.parentId) ? byId.get(v.parentId)!.kids : roots).push(v);
  const rank = (v: R) => (v.ranked || v.cooks >= rankAt ? 1000 + (v.score ?? 0) * 10 : 0) + v.cooks;
  const sort = (a: R[]) => a.sort((x, y) => rank(y) - rank(x) || x.title.localeCompare(y.title));
  const rows: { v: R; depth: number; open: boolean[]; last: boolean }[] = [];
  const walk = (v: R, depth: number, open: boolean[], last: boolean) => {
    rows.push({ v, depth, open, last });
    sort(v.kids).forEach((k, i) => walk(k, depth + 1, [...open, i < v.kids.length - 1], i === v.kids.length - 1));
  };
  sort(roots).forEach((r, i) => walk(r, 0, [], i === roots.length - 1));

  const COL = 22;
  const MAXD = 6; // deeper twists keep indenting no further, so long chains stay readable on a phone
  const X = (d: number) => 12 + Math.min(d, MAXD) * COL;
  const H = 64;
  const mid = 26;
  const stroke = `stroke="${LINE.branch}" stroke-width="1.5" fill="none" stroke-linecap="round"`;

  const html = rows
    .map(({ v, depth, open }) => {
      const t = { x: X(depth), y: mid, stage: (v.ranked || v.cooks >= rankAt ? "fruit" : v.cooks > 0 ? "blossom" : "bud") as Stage, cooks: v.cooks };
      const w = X(depth) + 14;
      // straight runs are CSS lines (top:0; bottom:0) so they stretch when a title wraps; the curve and dot are a fixed SVG
      let lines = "";
      open.forEach((more, j) => {
        if (more && j < depth - 1) lines += `<span class="tdl-v" style="left:${X(j)}px"></span>`;
      });
      if (depth > 0 && open[depth - 1]) lines += `<span class="tdl-v" style="left:${X(depth - 1)}px"></span>`;
      if (v.kids.length) lines += `<span class="tdl-v tdl-own" style="left:${X(depth)}px;top:${mid + 6}px"></span>`;
      let g = "";
      if (depth > 0) {
        const px = X(depth - 1);
        const r = Math.min(14, X(depth) - px - 6);
        g += `<path class="tdl-curve" d="M${px} 0V${mid - r}Q${px} ${mid} ${px + r} ${mid}H${X(depth) - 6}" ${stroke}/>`;
      }
      g += lineNodeSvg(t, rankAt);
      const meta = stageLabel({ stage: t.stage, cooks: v.cooks, score: v.score }, rankAt);
      const note = o.noteFor?.(v.id);
      return (
        `<li class="tdl-row">` +
        `<div class="tdl-gutter" style="width:${w}px">${lines}<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" aria-hidden="true">${g}</svg></div>` +
        `<a class="tdl-main" href="${escapeXml(o.hrefFor(v.id))}"><span class="tdl-title">${escapeXml(v.title)}</span>` +
        `<span class="tdl-meta">${escapeXml(meta)}${note ? ` · ${escapeXml(note)}` : ""}</span></a>` +
        (o.twistHref
          ? `<a class="tdl-twist" href="${escapeXml(o.twistHref(v.id))}" aria-label="Twist ${escapeXml(v.title)}">${TWIST_ICON}<span class="tdl-twist-label">Twist</span></a>`
          : "") +
        `</li>`
      );
    })
    .join("");
  return `<ul class="tdl" role="list">${html}</ul>`;
}

/** The twist icon: one line splitting in two. */
export const TWIST_ICON =
  `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 15V1.5"/><path d="M5 11.5C5 8.5 11 9 11 5.5V5"/><circle cx="11" cy="3.2" r="1.8" fill="currentColor" stroke="none"/></svg>`;

/** Styles for branchListHtml (the app will move these into its stylesheet). */
export const BRANCH_LIST_CSS =
  `.tdl{list-style:none;margin:0;padding:0}` +
  `.tdl-row{display:flex;align-items:stretch;min-height:64px;border-radius:12px}` +
  `.tdl-row:hover,.tdl-row:focus-within{background:#F3EADA}` +
  `.tdl-gutter{flex:none;position:relative}.tdl-gutter svg{position:absolute;top:0;left:0}` +
  `.tdl-v{position:absolute;top:0;bottom:0;width:1.5px;margin-left:-.75px;background:${LINE.branch}}` +
  `.tdl-row:hover .tdl-curve,.tdl-row:focus-within .tdl-curve{stroke:#B4532A}.tdl-row:hover .tdl-own{background:#B4532A}` +
  `.tdl-main{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;padding:8px 8px 10px 4px;color:#2B211B;text-decoration:none}` +
  `.tdl-main:focus-visible,.tdl-twist:focus-visible{outline:2px solid #B4532A;outline-offset:2px;border-radius:8px}` +
  `.tdl-title{font-weight:600;font-size:16px;line-height:1.3}` +
  `.tdl-meta{font-size:13px;color:#6B5D52;margin-top:2px}` +
  `.tdl-twist{flex:none;align-self:center;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;min-width:44px;padding:0 14px;border-radius:999px;color:#6B5D52;font-weight:600;font-size:14px;text-decoration:none}` +
  `.tdl-twist:hover,.tdl-twist:focus-visible{color:#8F3E1D;background:#FBEFC8}` +
  `@media (max-width:520px){.tdl-twist{padding:0}.tdl-twist-label{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}}`;

/**
 * The branch-map reading of a drawing: the original's dot sits at the base where everything grows from, each
 * version with twists has its dot on the line at its fork, and the fork spurs go away. `shallow` keeps only the
 * first two generations (for minis of big trees).
 */
function asBranchMap(d: TreeDrawing, shallow = false): TreeDrawing {
  const spurStart = new Map(d.limbs.filter((l) => l.spur && l.to).map((l) => [l.to!, l.c[0]]));
  const tips = d.tips
    .filter((t) => !shallow || d.tips.length <= 25 || t.depth <= 1)
    .map((t) => {
      if (d.tips.length > 1 && t.parentId === null && d.tips.filter((q) => q.parentId === null).length === 1) return { ...t, x: d.ground.rootX, y: d.ground.y, side: "right" as const };
      const at = spurStart.get(t.id);
      return at ? { ...t, x: at.x, y: at.y } : t;
    });
  const keep = new Set(tips.map((t) => t.id));
  const limbs = d.limbs.filter((l) => (d.tips.length === 1 || !l.spur) && (l.to == null || keep.has(l.to)));
  return { ...d, tips, limbs };
}
