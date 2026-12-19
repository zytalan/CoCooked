// Origami crane = the WO-1 shape (lit-branches.ts tagSvg): side view, one raised wing (lighter facet)
// over a boat-shaped body with lifted neck and tail (darker facet). Hung by its back on a thread.
// v1.1 tokens: wing = tint token, body = the paper colour itself (so only the five colours + tints are used).
const { C } = require('./lib.js');
const TINT = { terracotta: '#D99375', herb: '#9AAE89', butter: '#F0CE80', sky: '#A3B9CB', rose: '#E1B8B3' };
const tintOf = hex => { const k = Object.keys(C.tags).find(n => C.tags[n].toLowerCase() === hex.toLowerCase()); return k ? TINT[k] : null; };
const r1 = n => +n.toFixed(2);
// unit geometry (size s = nose-to-tail span ~1.42s; height ~0.92s). Origin = crease, where the thread is tied.
const WING = [[-0.18, 0.02], [-0.55, -0.62], [0.2, 0.02]];
const BODY = [[-0.7, -0.3], [-0.12, 0.02], [0.16, 0.02], [0.72, -0.34], [0.12, 0.3], [-0.14, 0.3]];
// collision parts (WO-1): wing, tail tip, neck tip, hull
const PARTS = [[-0.55, 0.2, -0.62, 0.02], [-0.72, -0.12, -0.32, 0.02], [0.16, 0.72, -0.36, 0.02], [-0.3, 0.3, -0.05, 0.3]];
const poly = (pts, x, y, s, f) => 'M' + pts.map(([u, v]) => `${r1(x + f * u * s)} ${r1(y + v * s)}`).join('L') + 'Z';
// crane with its crease at (x,y); size s; flip 1 = wing raised to the left (as WO-1 default), -1 mirrored
function crane(x, y, s, hex, flip = 1, wingHex) {
  const w = wingHex || tintOf(hex) || hex;
  return `<path d="${poly(WING, x, y, s, flip)}" fill="${w}"/><path d="${poly(BODY, x, y, s, flip)}" fill="${hex}"/>`;
}
// thread from hang point (x,y) down len, crane tied at its end; optional sway rotation around the hang point
function hung(x, y, len, s, hex, { flip = 1, thread = C.branch, tw = 0.75, rot = 0, wing } = {}) {
  const inner = `<path d="M${r1(x)} ${r1(y)}V${r1(y + len + 0.03 * s)}" stroke="${thread}" stroke-width="${tw}" stroke-linecap="round"/>` + crane(x, y + len, s, hex, flip, wing);
  return rot ? `<g transform="rotate(${rot} ${r1(x)} ${r1(y)})">${inner}</g>` : inner;
}
// bounding box of a hung crane
function box(x, y, len, s, flip, pad = 0) {
  const xs = [-0.72, 0.72].map(u => x + flip * u * s);
  return { x: Math.min(...xs) - pad, y: y + len - 0.62 * s - pad, w: Math.abs(xs[1] - xs[0]) + 2 * pad, h: 0.92 * s + 2 * pad };
}
// ---- cubic helpers
const cubic = (c, t) => { const u = 1 - t; return { x: u*u*u*c[0][0] + 3*u*u*t*c[1][0] + 3*u*t*t*c[2][0] + t*t*t*c[3][0], y: u*u*u*c[0][1] + 3*u*u*t*c[1][1] + 3*u*t*t*c[2][1] + t*t*t*c[3][1] }; };
const sample = (c, n = 80) => Array.from({ length: n + 1 }, (_, i) => cubic(c, i / n));
const ptInBox = (p, b, m = 0) => p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m;
const boxHit = (a, b, m = 0) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
// Hang `colors` along the edge `c` (cubic from parent to version), nearest the version first (WO-1 layout).
// world: { edges: [cubic...], bulbs: [{x,y,r}], taken: [box...], keepIn: {x,y,w,h} }
function hangAlong(c, colors, world, { s = 12, lengths = [8, 10, 12, 14, 16, 18], step = 0.012, tStart = 0.93, tEnd = 0.06, after = 0.02, seed = 1, thread, tw, sway = 2, gap = 2 } = {}) {
  const lines = world.edges.map(e => sample(e, 120));
  const out = []; let t = tStart, i = 0;
  const hsh = k => { let h = 2166136261 ^ (seed * 7919 + k * 104729); h = Math.imul(h ^ (h >>> 13), 16777619); return Math.abs(h ^ (h >>> 15)); };
  while (t >= tEnd && i < colors.length) {
    const h = cubic(c, t), below = cubic(c, Math.max(0, t - 0.08));
    const away = below.x < h.x ? -1 : 1; // raise the wing away from the branch
    const prefer = lengths[hsh(i) % lengths.length];
    const ls = [...lengths].sort((a, b) => Math.abs(a - prefer) - Math.abs(b - prefer));
    let got = null;
    for (const len of ls) {
      for (const fl of [away, -away]) {
        const swayPad = (len + s) * Math.tan(sway * Math.PI / 180) + (sway ? 1.5 : 1);
        const b = box(h.x, h.y, len, s, fl, swayPad);
        const thr = { x: h.x - 1.5, y: h.y + 2.5, w: 3, h: Math.max(1, len - 2.5) };
        const parts = PARTS.map(([u0, u1, v0, v1]) => { const xa = h.x + fl * u0 * s, xb = h.x + fl * u1 * s; return { x: Math.min(xa, xb) - swayPad, y: h.y + len + v0 * s - 2, w: Math.abs(xb - xa) + 2 * swayPad, h: (v1 - v0) * s + 4 }; });
        if (lines.some(L => L.some(p => parts.some(q => ptInBox(p, q, 0)) || ptInBox(p, thr, 0)))) continue;
        if (world.taken.some(q => boxHit(q, b, gap) || boxHit(q, thr, 1))) continue;
        if (world.bulbs.some(bl => [b, thr].some(q => { const cx = Math.max(q.x, Math.min(bl.x, q.x + q.w)), cy = Math.max(q.y, Math.min(bl.y, q.y + q.h)); return Math.hypot(cx - bl.x, cy - bl.y) < bl.r; }))) continue;
        if (world.keepIn && !(b.x >= world.keepIn.x && b.y >= world.keepIn.y && b.x + b.w <= world.keepIn.x + world.keepIn.w && b.y + b.h <= world.keepIn.y + world.keepIn.h)) continue;
        got = { x: h.x, y: h.y, len, flip: fl, b, thr }; break;
      }
      if (got) break;
    }
    if (got) { out.push({ ...got, hex: colors[i] }); world.taken.push(got.b, got.thr); i++; t -= after; }
    t -= step;
  }
  return out.map(o => hung(o.x, o.y, o.len, s, o.hex, { flip: o.flip, thread, tw })).join('');
}
// try seeds until every crane fits (deterministic); falls back to the best attempt
function hangAll(c, colors, world, o = {}, seeds = 60) {
  let best = null;
  for (let k = 0; k < seeds; k++) {
    const w = { ...world, taken: [...world.taken] };
    const svg = hangAlong(c, colors, w, { ...o, seed: (o.seed || 1) * 97 + k });
    const n = (svg.match(/<path d="M[^"]*V/g) || []).length;
    if (!best || n > best.n) best = { n, svg, taken: w.taken };
    if (n === colors.length) break;
  }
  world.taken.length = 0; world.taken.push(...best.taken);
  return best.svg;
}
module.exports = { TINT, tintOf, WING, BODY, crane, hung, box, cubic, sample, hangAlong, hangAll };
