/**
 * Family-tree renderer: turns a dish's versions (id + parentId) into a botanical-plate drawing.
 *
 * Rules it follows so the tree reads as a real tree:
 * - Limbs taper and obey Leonardo's pipe rule: width^2.5 of a fork ≈ sum of its branches' width^2.5.
 *   Width comes from lineage size (descendants), never from cooks.
 * - Each version ends in its own tip. The tip's growth stage shows cooks:
 *   bud (0 cooks) → leafing (1 to threshold-1) → fruit (ranked).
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
};

export type Stage = "seed" | "bud" | "leafing" | "fruit";

export type Tip = {
  id: string;
  title: string;
  cooks: number;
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

export type Limb = { d: string; light: string; hatch: string[]; width: number };

export type TreeDrawing = {
  viewBox: [number, number, number, number];
  limbs: Limb[];
  roots: Limb[];
  twiglets: string[];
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

type P = { x: number; y: number };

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
  opts: { flare?: number; hatch?: boolean; steps?: number; rand?: () => number } = {},
): Limb {
  const steps = opts.steps ?? 24;
  const rand = opts.rand ?? Math.random;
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
  return { d: path(left, right, tip), light: path(light, lightIn), hatch, width: w0 };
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

  // order children middle-out: the biggest subtree is the leader and stays central
  const arrange = (n: Node) => {
    const sorted = [...n.children].sort((a, b) => b.size - a.size || a.id.localeCompare(b.id));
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
    n.col = (n.children[0].col + n.children[n.children.length - 1].col) / 2;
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
  const twiglets: string[] = [];
  const collars: TreeDrawing["collars"] = [];
  const tips: Tip[] = [];
  const stageOf = (n: Node): Stage =>
    n.ranked || n.cooks >= rankAt ? "fruit" : n.cooks > 0 ? "leafing" : total === 1 ? "seed" : "bud";

  // trunk with root flare
  const baseX = top.x * 0.3;
  const tr = rng(hash(top.id + "trunk"));
  const trunkTop: P = crown ? { x: crown.x, y: crown.y } : { x: top.x, y: top.y };
  const trunkW = dw(top.w);
  limbs.push(
    limb(
      [
        { x: baseX, y: groundY + 6 },
        { x: baseX + (tr() - 0.5) * 18, y: groundY - trunkH * 0.35 },
        { x: trunkTop.x + (tr() - 0.5) * 18, y: trunkTop.y + trunkH * 0.35 },
        trunkTop,
      ],
      trunkW * 1.22,
      trunkW,
      { flare: trunkW * 0.9, hatch: true, rand: tr },
    ),
  );

  // surface roots
  const roots_: Limb[] = [];
  const rr = rng(hash(top.id + "roots"));
  const rootCount = total === 1 ? 2 : 5;
  for (let i = 0; i < rootCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const spread = (1.2 + rr() * 1.6) * Math.max(trunkW, 8);
    const start = { x: baseX + side * trunkW * 0.2, y: groundY - Math.max(3, trunkW * 0.35) };
    const end = { x: baseX + side * (trunkW * 0.9 + spread * 1.7), y: groundY + 6 + rr() * 12 };
    roots_.push(
      limb([start, { x: start.x + side * spread * 0.5, y: start.y + 2 }, { x: end.x - side * spread * 0.4, y: end.y - 4 }, end], Math.max(3.5, trunkW * 0.62), 1.4, {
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
      const from = { x: n.x, y: n.y };
      const to = { x: c.x, y: c.y };
      const dx = to.x - from.x;
      const curve: [P, P, P, P] = [
        from,
        { x: from.x + dx * 0.28 + (r() - 0.5) * 10, y: from.y - LEVEL * 0.32 },
        { x: to.x - dx * 0.1 + (r() - 0.5) * 10, y: to.y + LEVEL * 0.4 },
        to,
      ];
      const lb = limb(curve, Math.min(w * 0.94, cw * 1.18), cw, { hatch: true, rand: r });
      limbs.push(lb);
      // a short twiglet off longer limbs, for the eye only (no bud: buds mean versions)
      if (Math.hypot(dx, to.y - from.y) > LEVEL * 0.9 && r() > 0.35) {
        const t = 0.4 + r() * 0.25;
        const p = cubic(...curve, t);
        const d = tangent(...curve, t);
        const s = dx >= 0 ? 1 : -1;
        const ang = Math.atan2(d.y, d.x) + s * (0.7 + r() * 0.3);
        const len = 12 + r() * 10;
        const e = { x: p.x + Math.cos(ang) * len, y: p.y + Math.sin(ang) * len };
        twiglets.push(limb([p, { x: p.x + (e.x - p.x) * 0.4, y: p.y + (e.y - p.y) * 0.3 }, { x: e.x, y: e.y + 2 }, e], cw * 0.45, 0.9, { steps: 8, rand: r }).d);
      }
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
      tipPos = end;
    } else if (n.parentId || crown) {
      const parent = n.parentId ? byId.get(n.parentId) : crown;
      if (parent) angle = Math.atan2(n.y - parent.y, (n.x - parent.x) * 0.35) * 0.4 + (-Math.PI / 2) * 0.6;
    }
    tips.push({
      id: n.id,
      title: n.title,
      cooks: n.cooks,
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
    const s = tip.side === "left" ? -1 : 1;
    const ang = -Math.PI / 2 + s * 0.85;
    ghost = { x: g.x + Math.cos(ang) * 40, y: g.y + Math.sin(ang) * 40, angle: ang, parentId: g.id, fromX: g.x, fromY: g.y };
  }

  // ground line, hand-drawn
  const span = Math.max(trunkW * 6, cols * slot * 0.42, 140);
  const gr = rng(hash(top.id + "ground"));
  let line = `M${n1(baseX - span)} ${n1(groundY + 1)}`;
  for (let x = baseX - span + 18; x <= baseX + span; x += 18) line += `L${n1(x)} ${n1(groundY + (gr() - 0.5) * 2.4)}`;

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
    twiglets,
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

/** The growth stage at a tip. */
export function stageSvg(t: { x: number; y: number; angle: number; stage: Stage }): string {
  const { x, y, angle: a, stage } = t;
  if (stage === "fruit") {
    // stalk bends down under the fruit's weight
    const s = rot(x, y, a, 9, 0);
    const fx = s.x + 3;
    const fy = s.y + 13;
    return (
      `<path d="M${n1(x)} ${n1(y)}Q${n1(s.x)} ${n1(s.y)} ${n1(fx)} ${n1(fy - 9)}" fill="none" stroke="${C.ink}" stroke-width="1.1"/>` +
      leafSvg(s.x, s.y, a - 0.9, 15) +
      `<circle cx="${n1(fx)}" cy="${n1(fy)}" r="9.5" fill="${C.fruit}" fill-opacity=".92"/>` +
      `<ellipse cx="${n1(fx - 3)}" cy="${n1(fy - 3)}" rx="3.2" ry="2.2" fill="${C.fruitLight}" fill-opacity=".8"/>` +
      `<circle cx="${n1(fx)}" cy="${n1(fy)}" r="9.5" fill="none" stroke="${C.ink}" stroke-width="1"/>`
    );
  }
  if (stage === "leafing") {
    return leafSvg(x, y, a - 0.7, 17) + leafSvg(x, y, a + 0.65, 15) + leafSvg(x, y, a, 19);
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
  if (ghost)
    return `<path d="${outline}" fill="#FFFDF8" stroke="${C.fruit}" stroke-width="1.3" stroke-dasharray="3 3"/>`;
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

/** The wood, roots and ground as one SVG fragment (no tags, no links). */
export function treeArtSvg(d: TreeDrawing, opts: { soilLabel?: string } = {}): string {
  const wood = (l: Limb) =>
    `<path d="${l.d}" fill="${C.bark}"/>` +
    `<path d="${l.light}" fill="${C.barkLight}" fill-opacity=".55"/>` +
    (l.hatch.length ? `<path d="${l.hatch.join("")}" stroke="${C.barkEdge}" stroke-width=".8" stroke-linecap="round" fill="none" stroke-opacity=".8"/>` : "");
  const outline = (l: Limb) => `<path d="${l.d}" fill="none" stroke="${C.barkEdge}" stroke-width="1.15" stroke-linejoin="round"/>`;
  const g = d.ground;
  const soilH = 56;
  return [
    `<defs><linearGradient id="td-soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.soil}" stop-opacity=".75"/><stop offset="1" stop-color="${C.soil}" stop-opacity="0"/></linearGradient></defs>`,
    `<path d="M${n1(g.x0)} ${n1(g.y)}H${n1(g.x1)}V${n1(g.y + soilH)}H${n1(g.x0)}Z" fill="url(#td-soil)"/>`,
    // surface roots sit on the soil wash so they read as wood, not shadow
    d.roots.map(outline).join("") + d.roots.map(wood).join(""),
    `<path d="${g.line}" fill="none" stroke="${C.ink}" stroke-width="1.1" stroke-linecap="round"/>`,
    // outlines first, then fills on top hide the inner overlaps: limbs merge into one piece of wood
    d.limbs.map(outline).join("") + d.twiglets.map((t) => `<path d="${t}" fill="none" stroke="${C.barkEdge}" stroke-width="1.15"/>`).join(""),
    d.limbs.map((l) => `<path d="${l.d}" fill="${C.bark}"/>`).join("") +
      d.twiglets.map((t) => `<path d="${t}" fill="${C.bark}"/>`).join("") +
      d.collars.map((c) => `<circle cx="${n1(c.x)}" cy="${n1(c.y)}" r="${n1(c.r)}" fill="${C.bark}"/>`).join(""),
    d.limbs.map((l) => `<path d="${l.light}" fill="${C.barkLight}" fill-opacity=".5"/>`).join(""),
    d.limbs.map((l) => (l.hatch.length ? `<path d="${l.hatch.join("")}" stroke="${C.barkEdge}" stroke-width=".8" stroke-linecap="round" fill="none" stroke-opacity=".75"/>` : "")).join(""),
    d.tips.map(stageSvg).join(""),
    d.ghost
      ? `<path d="M${n1(d.ghost.fromX)} ${n1(d.ghost.fromY)}Q${n1((d.ghost.fromX + d.ghost.x) / 2)} ${n1(d.ghost.fromY - 4)} ${n1(d.ghost.x)} ${n1(d.ghost.y)}" fill="none" stroke="${C.fruit}" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round"/>` +
        budSvg(d.ghost.x, d.ghost.y, d.ghost.angle, 1.05, true)
      : "",
    opts.soilLabel
      ? `<text x="${n1(g.rootX)}" y="${n1(g.y + 42)}" text-anchor="middle" font-family="Caveat, cursive" font-size="20" fill="${C.barkEdge}">${escapeXml(opts.soilLabel)}</text>`
      : "",
  ].join("");
}

export function escapeXml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function stageLabel(stage: Stage, cooks: number, rankAt = 3): string {
  if (stage === "fruit") return `ranked · ${cooks} cooks`;
  if (stage === "leafing") return `${cooks} of ${rankAt} cooks`;
  return `bud · 0 of ${rankAt} cooks`;
}
