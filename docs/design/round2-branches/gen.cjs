const fs = require("fs");
const sharp = require("/home/user/CoCooked/node_modules/sharp");
const PUB = "/home/user/CoCooked/public/dishes/";
const rad = (d) => (d * Math.PI) / 180;
function rng(seed) { let a = seed; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const bez = (c, t) => { const u = 1 - t; return { x: u*u*u*c[0].x + 3*u*u*t*c[1].x + 3*u*t*t*c[2].x + t*t*t*c[3].x, y: u*u*u*c[0].y + 3*u*u*t*c[1].y + 3*u*t*t*c[2].y + t*t*t*c[3].y }; };
const tan = (c, t) => { const a = bez(c, Math.max(0, t - 0.01)), b = bez(c, Math.min(1, t + 0.01)); return Math.atan2(b.y - a.y, b.x - a.x); };

// Grow a branch. Versions ride on branches: the original is the main stem, each twist is a side branch off its parent's branch.
function size(v, kids) { return v ? 1 + kids(v).reduce((n, k) => n + size(k, kids), 0) : 0; }
// Alternate branching (like a real twig): side shoots alternate left/right up the stem,
// leave at ~40 degrees and curve back toward the light (upward). Bigger lineages sit lower, where wood is longer.
function grow(start, angle, len, w0, depth, R, version, kids, firstSide = 1) {
  const bend = (-90 - angle) * 0.15 + (R() - 0.5) * 10;
  const dir = (a, l) => ({ x: Math.cos(rad(a)) * l, y: Math.sin(rad(a)) * l });
  const at = (a, l) => ({ x: start.x + dir(a, l).x, y: start.y + dir(a, l).y });
  const c = [start, at(angle, len * 0.35), at(angle + bend * 0.45, len * 0.7), at(angle + bend * 0.75, len)];
  const w1 = Math.max(0.55, w0 * 0.38);
  const b = { c, w0, w1, depth, version, sides: [], spurs: [] };
  const isGhost = !version;
  const filled = kids(version).slice().sort((x, y) => size(y, kids) - size(x, kids));
  const slots = isGhost ? 0 : Math.max(filled.length, depth === 0 ? 4 : depth === 1 ? 2 : 1);
  const ts = Array.from({ length: slots }, (_, i) => (depth === 0 ? 0.22 : 0.4) + (i * (depth === 0 ? 0.56 : 0.4)) / Math.max(1, slots - 1 || 1));
  let side = firstSide;
  for (let i = 0; i < slots; i++) {
    const t = ts[i];
    const p = bez(c, t), a = (tan(c, t) * 180) / Math.PI;
    const v = filled[i] || null;
    const spread = (depth === 0 ? 58 : 44) + R() * 10;
    const L = len * (1.0 - t * 0.5) * (v ? 1 : 0.42) * (0.92 + R() * 0.16);
    const wHere = w0 + (w1 - w0) * t;
    const child = grow(p, a + side * spread, L, wHere * 0.8, depth + 1, R, v, v ? kids : () => [], -side);
    child.ghost = !v;
    child.ghostDepth = v ? 0 : 1;
    b.sides.push(child);
    side = -side;
  }
  for (const t of isGhost ? [] : [0.16, 0.92]) {
    const p = bez(c, t), a = (tan(c, t) * 180) / Math.PI;
    const s = t < 0.5 ? -firstSide : firstSide;
    b.spurs.push({ p, a: a + s * (38 + R() * 10), l: 6 + R() * 5 + (depth === 0 ? 4 : 0), w: Math.max(0.5, (w0 + (w1 - w0) * t) * 0.55) });
  }
  return b;
}

function taperPath(c, w0, w1) {
  const N = 28, L = [], Rr = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = bez(c, t), a = tan(c, t), w = (w0 + (w1 - w0) * t) / 2;
    L.push({ x: p.x + Math.cos(a - Math.PI / 2) * w, y: p.y + Math.sin(a - Math.PI / 2) * w });
    Rr.push({ x: p.x + Math.cos(a + Math.PI / 2) * w, y: p.y + Math.sin(a + Math.PI / 2) * w });
  }
  const f = (p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  const e = c[3];
  return `M${L.map(f).join("L")} A${(w1 / 2).toFixed(2)},${(w1 / 2).toFixed(2)} 0 0 1 ${f(Rr[N])} L${Rr.reverse().map(f).join("L")}Z`;
}

function all(b, out = []) { out.push(b); b.sides.forEach((s) => all(s, out)); return out; }

async function photo(file, crop) {
  const img = sharp(PUB + file);
  const m = await img.metadata();
  const s = Math.floor(Math.min(m.width, m.height) * (crop?.z ?? 0.75));
  const left = Math.floor((m.width - s) * (crop?.x ?? 0.5)), top = Math.floor((m.height - s) * (crop?.y ?? 0.5));
  const buf = await sharp(PUB + file).extract({ left, top, width: s, height: s }).resize(96, 96).jpeg({ quality: 82 }).toBuffer();
  return "data:image/jpeg;base64," + buf.toString("base64");
}

const NIGHT = { night: "#14100C", branch: "#6B5747", branchGhost: "#4A3B30", ink: "#F4EDE2", muted: "#B9AC9C", halo: "#F2B84B", bulb: "#FFD27A", core: "#FFF3D6", accent: "#E07A4F" };
const DAY = { night: "#FFFDF8", branch: "#8C7A6A", branchGhost: "#D3C6B6", ink: "#2B211B", muted: "#6B5D52", halo: "#F2B84B", bulb: "#E8A73A", core: "#FFF3D6", accent: "#B4532A" };
let C = NIGHT;

let TIPS = [], SEGS = [], BAD = 0;
function cross(a, b, c, d) { const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; }
function crossings() { let n = 0; for (let i = 0; i < SEGS.length; i++) for (let j = i + 1; j < SEGS.length; j++) { if (SEGS[i].b === SEGS[j].b) continue; for (let u = 0; u < SEGS[i].p.length - 1; u++) for (let v = 0; v < SEGS[j].p.length - 1; v++) if (cross(SEGS[i].p[u], SEGS[i].p[u + 1], SEGS[j].p[v], SEGS[j].p[v + 1])) n++; } return n; }
function score(o) { TIPS = []; SEGS = []; BAD = 0; render(o); const X = crossings(); let m = 1e9; for (let i = 0; i < TIPS.length; i++) for (let j = i + 1; j < TIPS.length; j++) m = Math.min(m, Math.hypot(TIPS[i].x - TIPS[j].x, TIPS[i].y - TIPS[j].y)); return Math.min(m, 140) - 300 * X - 200 * BAD; }
function best(o) { let bs = o.seed, bm = -1; for (let s = 1; s <= 60; s++) { const m = score({ ...o, seed: s }); if (m > bm) { bm = m; bs = s; } } console.error(o.id, "seed", bs, "minDist", bm.toFixed(0)); return render({ ...o, seed: bs }); }
function render({ id, W, H, seed, versions, photos, title, sub, day }) {
  C = day ? DAY : NIGHT;
  const R = rng(seed);
  const byParent = (v) => versions.filter((x) => x.parentId === (v ? v.id : null) && v);
  const root = versions.find((v) => !v.parentId);
  const kids = (v) => (v ? versions.filter((x) => x.parentId === v.id) : []);
  const tree = grow({ x: 0, y: 0 }, -84 + (R() - 0.5) * 8, 320, 2.0, 0, R, root, kids, R() < 0.5 ? 1 : -1);
  const bs = all(tree);
  // fit
  const pts = bs.flatMap((b) => [0, 0.5, 1].map((t) => bez(b.c, t)));
  const minX = Math.min(...pts.map((p) => p.x)), maxX = Math.max(...pts.map((p) => p.x));
  const minY = Math.min(...pts.map((p) => p.y)), maxY = Math.max(...pts.map((p) => p.y));
  const padX = 70, padT = 70, padB = 30;
  const k = Math.min(1.9, (W - padX * 2) / (maxX - minX), (H - padT - padB) / (maxY - minY));
  const oy = ((H - padT - padB) - (maxY - minY) * k) / 2;
  const tx = (p) => ({ x: (p.x - minX) * k + padX + ((W - padX * 2) - (maxX - minX) * k) / 2, y: (p.y - minY) * k + padT + oy });
  const T = (c) => c.map(tx);
  let defs = `<radialGradient id="${id}-g"><stop offset="0" stop-color="${C.halo}" stop-opacity=".55"/><stop offset=".45" stop-color="${C.halo}" stop-opacity=".18"/><stop offset="1" stop-color="${C.halo}" stop-opacity="0"/></radialGradient><filter id="${id}-grey"><feColorMatrix type="saturate" values="0.12"/></filter>`;
  let wood = "", spurs = "", tips = "", labels = ""; const labs = [], TIPS_LOCAL = [];
  const maxCooks = Math.max(1, ...versions.map((v) => v.cooks));
  bs.forEach((b, i) => {
    const c = T(b.c);
    SEGS.push({ b: i, p: [0.08, 0.3, 0.55, 0.8, 1].map((t) => bez(c, t)) });
    const op = b.ghost ? (b.ghostDepth > 1 ? 0.35 : 0.6) : 1;
    wood += `<path d="${taperPath(c, b.w0 * 1.0, b.w1)}" fill="${b.ghost ? C.branchGhost : C.branch}" opacity="${op}"/>`;
    b.spurs.forEach((s) => {
      const p = tx(s.p), e = { x: p.x + Math.cos(rad(s.a)) * s.l, y: p.y + Math.sin(rad(s.a)) * s.l };
      spurs += `<path d="${taperPath([p, { x: p.x + (e.x - p.x) * 0.4, y: p.y + (e.y - p.y) * 0.4 }, { x: p.x + (e.x - p.x) * 0.75, y: p.y + (e.y - p.y) * 0.75 }, e], s.w, 0.35)}" fill="${b.ghost ? C.branchGhost : C.branch}" opacity="${op * 0.9}"/>`;
    });
    const e = c[3];
    if (b.ghost) {
      tips += `<circle cx="${e.x}" cy="${e.y}" r="2.6" fill="${C.night}" stroke="${C.branchGhost}" stroke-width="1" opacity="${op + 0.2}"/>`;
      return;
    }
    const v = b.version;
    const src = photos[v.id];
    const r = src ? 16 : 12;
    const lit = v.cooks > 0;
    const glow = lit ? 14 + 16 * Math.min(1, v.cooks / 3) + (v.top ? 10 : 0) : 0;
    if (lit) tips += `<circle cx="${e.x}" cy="${e.y}" r="${r + glow}" fill="url(#${id}-g)"/>`;
    if (src) {
      defs += `<clipPath id="${id}-c${i}"><circle cx="${e.x}" cy="${e.y}" r="${r}"/></clipPath>`;
      tips += `<image href="${src}" x="${e.x - r}" y="${e.y - r}" width="${r * 2}" height="${r * 2}" clip-path="url(#${id}-c${i})" preserveAspectRatio="xMidYMid slice" ${lit ? "" : `filter="url(#${id}-grey)" opacity=".75"`}/>`;
      tips += `<circle cx="${e.x}" cy="${e.y}" r="${r}" fill="none" stroke="${lit ? C.bulb : C.branch}" stroke-width="${lit ? 1.5 : 1}"/>`;
    } else if (lit) {
      tips += `<circle cx="${e.x}" cy="${e.y}" r="4" fill="${C.bulb}"/><circle cx="${e.x}" cy="${e.y}" r="1.8" fill="${C.core}"/>`;
    } else {
      tips += `<circle cx="${e.x}" cy="${e.y}" r="3.5" fill="${C.night}" stroke="${C.branch}" stroke-width="1.5"/>`;
    }
    const p0 = c[2];
    let right = e.x >= p0.x - 4;
    if (right && e.x + 190 > W) right = false;
    if (!right && e.x - 190 < 0) right = true;
    TIPS.push(e);
    const lx = e.x + (right ? 1 : -1) * (src ? r + 10 : 12);
    const meta = v.cooks === 0 ? "Not cooked yet" : `${v.cooks} cook${v.cooks > 1 ? "s" : ""}${v.score ? ` · ★ ${v.score}` : ""}`;
    labs.push({ x: e.x, y: e.y, r: src ? r : 5, right, title: v.title, meta, cooks: v.cooks });
    TIPS_LOCAL.push({ x: e.x, y: e.y, r: src ? r : 5 });
  });
  // place each label beside its tip, trying right, left, above, below; skip spots that hit another label or tip
  const boxes = TIPS_LOCAL.map((t) => ({ x0: t.x - t.r - 2, x1: t.x + t.r + 2, y0: t.y - t.r - 2, y1: t.y + t.r + 2 }));
  const hit = (q) => q.x0 < 8 || q.x1 > W - 8 || q.y0 < 8 || q.y1 > H - 8 || boxes.some((o) => q.x0 < o.x1 && q.x1 > o.x0 && q.y0 < o.y1 && q.y1 > o.y0);
  labs.sort((a, b) => b.cooks - a.cooks);
  for (const l of labs) {
    const w = Math.max(l.title.length * 7.4, l.meta.length * 6.4) + 4, g = l.r + 9;
    const cands = [
      { x0: l.x + g, y0: l.y - 16, a: "start" }, { x0: l.x - g - w, y0: l.y - 16, a: "end" },
      { x0: l.x - w / 2, y0: l.y - l.r - 42, a: "middle" }, { x0: l.x - w / 2, y0: l.y + l.r + 8, a: "middle" },
      { x0: l.x + g, y0: l.y - 40, a: "start" }, { x0: l.x - g - w, y0: l.y - 40, a: "end" },
      { x0: l.x + g, y0: l.y + 6, a: "start" }, { x0: l.x - g - w, y0: l.y + 6, a: "end" },
    ].map((c) => ({ ...c, x1: c.x0 + w, y1: c.y0 + 36 }));
    const pref = l.right ? cands : [cands[1], cands[0], ...cands.slice(2)];
    const q = pref.find((c) => !hit(c)) || pref[0];
    if (q !== pref.find((c) => !hit(c))) BAD++;
    boxes.push(q);
    const tx = q.a === "start" ? q.x0 : q.a === "end" ? q.x1 : (q.x0 + q.x1) / 2;
    labels += `<text x="${tx}" y="${q.y0 + 14}" text-anchor="${q.a}" class="${id}n">${l.title}</text><text x="${tx}" y="${q.y0 + 31}" text-anchor="${q.a}" class="${id}m">${l.meta}</text>`;
  }
  // stalk cut at the base
  const base = T(tree.c)[0];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs>${defs}</defs><style>.${id}n{font:600 14px 'Source Sans 3',sans-serif;fill:${C.ink}}.${id}m{font:400 13px 'Source Sans 3',sans-serif;fill:${C.muted}}</style><rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="24" fill="${C.night}" stroke="${day ? "#E6DAC6" : "none"}"/>${wood}${spurs}${tips}${labels}</svg>`;
}

(async () => {
  const carb = [
    { id: "c1", parentId: null, title: "Classic carbonara", cooks: 7, score: 4.6 },
    { id: "c2", parentId: "c1", title: "Pancetta & cream", cooks: 2 },
    { id: "c3", parentId: "c1", title: "Smoked mushroom (veg)", cooks: 3, score: 4.4, top: false },
    { id: "c4", parentId: "c3", title: "Miso mushroom", cooks: 1 },
    { id: "c5", parentId: "c1", title: "Lemon carbonara", cooks: 0 },
  ];
  const cp = {
    c1: await photo("spaghetti-carbonara.jpg", { z: 0.62, x: 0.88, y: 0.2 }),
    c2: await photo("spaghetti-carbonara.jpg", { z: 0.45, x: 0.95, y: 0.05 }),
    c3: await photo("spaghetti-carbonara.jpg", { z: 0.42, x: 0.72, y: 0.45 }),
    c4: await photo("spaghetti-carbonara.jpg", { z: 0.38, x: 0.9, y: 0.65 }),
    c5: await photo("spaghetti-carbonara.jpg", { z: 0.48, x: 0.8, y: 0.0 }),
  };
  const tira = [
    { id: "t1", parentId: null, title: "Classic with Marsala", cooks: 5, score: 4.0 },
    { id: "t2", parentId: "t1", title: "Rum, a bit less sweet", cooks: 3, score: 4.7, top: true },
    { id: "t3", parentId: "t1", title: "Alcohol-free", cooks: 3, score: 3.7 },
    { id: "t4", parentId: "t3", title: "Eggless, whipped cream", cooks: 2 },
    { id: "t5", parentId: "t4", title: "Matcha", cooks: 0 },
  ];
  const bibi = [{ id: "b1", parentId: null, title: "Bibimbap", cooks: 0 }];
  const bp = { b1: await photo("bibimbap.jpg", { z: 0.7 }) };
  const seeds = process.argv.slice(2).map(Number);
  const [s1, s2, s3] = seeds.length ? seeds : [7, 11, 3];
  const W = 540, H = 600;
  const panels = [
    { svg: best({ id: "a", W, H, seed: s1, versions: carb, photos: cp }), cap: "Spaghetti carbonara · 5 versions (demo data)", note: "Each tip is that version's own photo, glowing by cooks. Faint twigs are room for new twists." },
    { svg: render({ id: "b", W, H, seed: s2, versions: bibi, photos: bp }), cap: "Bibimbap · 1 version, not cooked yet (real)", note: "Still a whole branch: the dish at the tip (grey until someone cooks it), empty twigs waiting." },
    { svg: best({ id: "c", W, H, seed: s3, versions: tira, photos: {} }), cap: "Tiramisu · 5 versions, no photos (demo cooks)", note: "No photo yet: the tip falls back to the light alone." },
  ];
  const day = [
    { svg: best({ id: "d", W, H, seed: s1, versions: carb, photos: cp, day: true }), cap: "Same branch, day version (inline on the dish page)", note: "Paper surface, the glow becomes a soft butter halo. Night stays for the home hero and the full map." },
    { svg: best({ id: "e", W, H, seed: s2, versions: [...bibi.map((v) => ({ ...v, cooks: 2 })), { id: "b2", parentId: "b1", title: "Tofu, no egg", cooks: 0 }], photos: { b1: bp.b1, b2: bp.b1 }, day: true }), cap: "Bibimbap after its first cooks and one twist (day)", note: "The tip turns to full colour once cooked; a new twist takes one of the waiting twigs." },
  ];
  const html = `<!doctype html><html><head><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet"><style>body{margin:0;background:#FBF6EC;font-family:'Source Sans 3';color:#2B211B;padding:48px}h1{font:600 36px Fraunces;margin:0 0 6px}p.l{color:#6B5D52;margin:0 0 28px;font-size:17px}.row{display:flex;gap:24px}.cap{font-weight:600;margin:12px 0 2px;font-size:15px}.note{color:#6B5D52;font-size:14px;max-width:520px}</style></head><body><h1>Branches, round 2: a whole branch, the dish at the tips</h1><p class="l">Tapered hairline wood, bare spurs, natural 30–45° splits. Versions fill the branch; empty twigs are room to grow.</p><div class="row">${panels.map((p) => `<div>${p.svg}<div class="cap">${p.cap}</div><div class="note">${p.note}</div></div>`).join("")}</div><div class="row" style="margin-top:36px">${day.map((p) => `<div>${p.svg}<div class="cap">${p.cap}</div><div class="note">${p.note}</div></div>`).join("")}</div></body></html>`;
  fs.writeFileSync("board.html", html);
})();
