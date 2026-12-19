// OG image v1.1 (WO-2b): same composition as v1; cranes (WO-1 shape) hung along the branch that leads to each
// lit version; v1.1 night glow (1 cook 10 · 2 cooks 16 · 3+ 22 · top 32, second bloom at 2x radius, .12) at OG scale K.
const fs = require('fs'); const { execFileSync } = require('child_process');
const { C } = require('./lib.js'); const K = require('./cranes.js'); const { mark } = require('./marks.js');
const W = require('./wordmark.json').opsz48;
const SCALE = +(process.env.OGK || 2);           // OG = 2x UI
const CRANE = +(process.env.OGS || 24);          // crane size at OG (UI 12 x 2)
const OUT = process.env.OGOUT || '/home/user/wo2/out/';
const outl = (reqs) => JSON.parse(execFileSync('python3', ['outline.py', JSON.stringify(reqs)], { cwd: '/home/user/wo2' }));
const [l1, l2] = outl([['fonts/Fraunces-600-opsz48.ttf', 'Every recipe is a branch.', -0.01], ['fonts/Fraunces-600-opsz48.ttf', 'Cook one to light it up.', -0.01]]);
const X = 96, FS = 52, s = FS / 2000;
// --- lockup (night) — unchanged from v1
const MK = 64, WF = 55, ws = WF / W.upm, wcap = W.cap * ws, LY = 88;
const markInner = mark({ id: 'og' }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/<title>.*?<\/title>/, '');
const lockup = `<svg x="${X}" y="${LY}" width="${MK}" height="${MK}" viewBox="0 0 256 256">${markInner}</svg>` +
  `<rect x="${X + .5}" y="${LY + .5}" width="${MK - 1}" height="${MK - 1}" rx="${MK * .27}" fill="none" stroke="${C.nightLine}"/>` +
  `<path transform="translate(${X + MK + 17} ${LY + MK / 2 + wcap / 2}) scale(${ws})" fill="${C.nightInk}" d="${W.d}"/>`;
// --- headline (outlined) — unchanged
const HB = 448;
const head = `<path transform="translate(${X} ${HB}) scale(${s})" fill="${C.nightInk}" d="${l1.d}"/>` +
  `<path transform="translate(${X} ${HB + 68}) scale(${s})" fill="${C.nightMuted}" d="${l2.d}"/>`;
// --- branches (v1 node positions)
const N = { R: [918, 486], A: [1012, 352], E: [1096, 236], M: [1010, 92], U: [788, 318], G: [1152, 160] };
const E = {
  stem: [[806, 630], [826, 586], [868, 518], N.R],
  RA: [N.R, [940, 420], [976, 398], N.A],
  AE: [N.A, [1048, 318], [1070, 274], N.E],
  EM: [N.E, [1088, 176], [1030, 150], N.M],
  RU: [N.R, [876, 436], [842, 372], N.U],
  EG: [N.E, [1114, 200], [1132, 180], N.G],
};
const d = c => `M${c[0].join(' ')}C${c.slice(1).map(p => p.join(' ')).join(' ')}`;
const br = C.branchNight, BW = 2, THREAD = '#8A7766';
const line = (c, extra = '') => `<path d="${d(c)}" fill="none" stroke="${br}" stroke-width="${BW}" stroke-linecap="round" ${extra}/>`;
// --- light (WO-1 night rendering, v1.1 radii, x SCALE)
const BULB = 4 * SCALE, CORE = 1.7 * SCALE;
const GLOW = { 1: 10, 2: 16, 3: 22, top: 32 };
let gid = 0;
function light([x, y], glow, { twinkle = 1 } = {}) {
  const id = 'og' + (gid++), R = BULB + glow * SCALE, R2 = 2 * R;
  return `<defs>` +
    `<radialGradient id="${id}a" cx="${x}" cy="${y}" r="${R2}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.halo}" stop-opacity=".12"/><stop offset=".35" stop-color="${C.halo}" stop-opacity=".075"/><stop offset=".7" stop-color="${C.halo}" stop-opacity=".022"/><stop offset="1" stop-color="${C.halo}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}h" cx="${x}" cy="${y}" r="${R}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.halo}" stop-opacity=".55"/><stop offset=".3" stop-color="${C.halo}" stop-opacity=".46"/><stop offset=".6" stop-color="${C.halo}" stop-opacity=".2"/><stop offset=".84" stop-color="${C.halo}" stop-opacity=".06"/><stop offset="1" stop-color="${C.halo}" stop-opacity="0"/></radialGradient>` +
    `</defs>` +
    `<circle cx="${x}" cy="${y}" r="${R2}" fill="url(#${id}a)"/>` +
    `<circle cx="${x}" cy="${y}" r="${R}" fill="url(#${id}h)"/>` +
    `<circle cx="${x}" cy="${y}" r="${BULB + 2.2 * SCALE}" fill="${C.bulb}" filter="url(#bloom)" opacity="${twinkle}"/>` +
    `<circle cx="${x}" cy="${y}" r="${BULB}" fill="${C.bulb}"/><circle cx="${x}" cy="${y}" r="${CORE}" fill="${C.core}"/>`;
}
const unlit = ([x, y], dash) => `<circle cx="${x}" cy="${y}" r="${3.5 * SCALE}" fill="${C.night}" stroke="${br}" stroke-width="${BW}"${dash ? ` stroke-dasharray="2 3" opacity=".85"` : ''}/>`;
// --- cranes: along the branch that leads to each lit version, nearest the bulb first
const T = C.tags;
const world = {
  edges: Object.values(E),
  bulbs: [[N.R, 'top'], [N.A, 3], [N.U, 2], [N.E, 1]].map(([p, g]) => ({ x: p[0], y: p[1], r: BULB + 7 })).concat([N.M, N.G].map(p => ({ x: p[0], y: p[1], r: 3.5 * SCALE + 6 }))),
  taken: [{ x: 60, y: 60, w: 690, h: 520 }],            // type block
  keepIn: { x: 700, y: 24, w: 476, h: 588 },
};
const L = [16, 20, 24, 28, 32, 36];                    // UI thread 8–18 x 2
const opt = (seed) => ({ s: CRANE, lengths: L.map(v => v * CRANE / 22), seed, thread: THREAD, tw: 1.1, step: 0.008, after: 0.01, sway: 0, gap: 5 });
const cranes =
  K.hangAll(E.stem, [T.terracotta, T.butter, T.sky], world, opt(3)) +
  K.hangAll(E.RA, [T.rose, T.herb, T.terracotta], world, opt(5)) +
  K.hangAll(E.RU, [T.butter, T.rose], world, opt(7)) +
  K.hangAll(E.AE, [T.sky], world, opt(11));
const art =
  Object.entries(E).filter(([k]) => k !== 'EG').map(([, c]) => line(c)).join('') +
  line(E.EG, `stroke-dasharray="2 7" opacity=".85"`) +
  light(N.U, GLOW[2]) + light(N.E, GLOW[1]) + light(N.A, GLOW[3]) + light(N.R, GLOW.top) +
  unlit(N.M) + unlit(N.G, 1) + cranes;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="TwistDish. Every recipe is a branch. Cook one to light it up.">` +
  `<title>TwistDish — Every recipe is a branch. Cook one to light it up.</title>` +
  `<defs><filter id="bloom" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="${2.6 * SCALE}"/></filter></defs>` +
  `<rect width="1200" height="630" fill="${C.night}"/>${art}${lockup}${head}</svg>`;
fs.writeFileSync(OUT + 'og-1200x630.svg', svg);
fs.writeFileSync(OUT + 'og-1200x630.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>TwistDish OG image source</title><style>html,body{margin:0;background:${C.night}}</style></head><body>${svg}</body></html>`);
require('./shoot.js')([{ file: OUT + 'og-1200x630.html', out: OUT + 'og-1200x630.png', w: 1200, h: 630, dsf: 1 }, { file: OUT + 'og-1200x630.html', out: '/home/user/wo2/explore2/og@2x.png', w: 1200, h: 630, dsf: 2 }]);
