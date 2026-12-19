const fs = require('fs'); const { execFileSync } = require('child_process');
const { C } = require('./lib.js'); const P = require('./parts.js'); const { mark } = require('./marks.js');
const W = require('./wordmark.json').opsz48;
const outl = (reqs) => JSON.parse(execFileSync('python3', ['outline.py', JSON.stringify(reqs)], { cwd: '/home/user/wo2' }));
const [l1, l2] = outl([['fonts/Fraunces-600-opsz48.ttf', 'Every recipe is a branch.', -0.01], ['fonts/Fraunces-600-opsz48.ttf', 'Cook one to light it up.', -0.01]]);
const X = 96, FS = 52, s = FS / 2000;
// --- lockup (night): mark 64, wordmark font-size 56
const MK = 64, WF = 55, ws = WF / W.upm, wcap = W.cap * ws, LY = 88;
const markInner = mark({ id: 'og' }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '').replace(/<title>.*?<\/title>/, '');
const lockup = `<svg x="${X}" y="${LY}" width="${MK}" height="${MK}" viewBox="0 0 256 256">${markInner}</svg>` +
  `<rect x="${X + .5}" y="${LY + .5}" width="${MK - 1}" height="${MK - 1}" rx="${MK * .27}" fill="none" stroke="${C.nightLine}"/>` +
  `<path transform="translate(${X + MK + 17} ${LY + MK / 2 + wcap / 2}) scale(${ws})" fill="${C.nightInk}" d="${W.d}"/>`;
// --- headline
const HB = 448;
const head = `<path transform="translate(${X} ${HB}) scale(${s})" fill="${C.nightInk}" d="${l1.d}"/>` +
  `<path transform="translate(${X} ${HB + 68}) scale(${s})" fill="${C.nightMuted}" d="${l2.d}"/>`;
// --- lit tiramisu branches (UI sizes x1.6)
const br = C.branchNight, k = 2.3;
const line = (d, extra = '') => `<path d="${d}" fill="none" stroke="${br}" stroke-width="2" stroke-linecap="round" ${extra}/>`;
const N = { R: [918, 486], A: [1012, 352], E: [1096, 236], M: [1010, 92], U: [788, 318], G: [1152, 160] };
const T = C.tags;
const art =
  line(`M842 630C858 560 918 556 ${N.R}`.replace(',', ' ')) +
  line(`M${N.R[0]} ${N.R[1]}C940 420 976 398 ${N.A[0]} ${N.A[1]}`) +
  line(`M${N.A[0]} ${N.A[1]}C1048 318 1070 274 ${N.E[0]} ${N.E[1]}`) +
  line(`M${N.E[0]} ${N.E[1]}C1088 176 1030 150 ${N.M[0]} ${N.M[1]}`) +
  line(`M${N.R[0]} ${N.R[1]}C876 436 842 372 ${N.U[0]} ${N.U[1]}`) +
  line(`M${N.E[0]} ${N.E[1]}C1114 200 1132 180 ${N.G[0]} ${N.G[1]}`, `stroke-dasharray="2 7" opacity=".85"`) +
  P.string(N.R[0], N.R[1], [T.terracotta, T.butter, T.sky], { rot: 1.5, h: 19, len: 20, gap: 7, thread: br, tw: 1 }) +
  P.string(N.A[0], N.A[1], [T.rose, T.herb, T.terracotta], { rot: -2, h: 19, len: 20, gap: 7, thread: br, tw: 1 }) +
  P.string(N.U[0], N.U[1], [T.butter, T.rose], { rot: 2, h: 19, len: 20, gap: 7, thread: br, tw: 1 }) +
  P.string(N.E[0], N.E[1], [T.sky], { rot: -1.5, h: 19, len: 22, thread: br, tw: 1 }) +
  P.lit(...N.R, { glow: 20 * k, bead: 8.5, op: .6 }) +    // top-ranked: brightest
  P.lit(...N.A, { glow: 14 * k, bead: 7.5 }) +
  P.lit(...N.U, { glow: 10 * k, bead: 7.5 }) +
  P.lit(...N.E, { glow: 6 * k, bead: 7.5 }) +
  `<circle cx="${N.M[0]}" cy="${N.M[1]}" r="7" fill="${C.night}" stroke="${br}" stroke-width="2"/>` +
  `<circle cx="${N.G[0]}" cy="${N.G[1]}" r="7" fill="${C.night}" stroke="${br}" stroke-width="2" stroke-dasharray="2 3" opacity=".85"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="TwistDish. Every recipe is a branch. Cook one to light it up.">` +
  `<title>TwistDish — Every recipe is a branch. Cook one to light it up.</title><rect width="1200" height="630" fill="${C.night}"/>${art}${lockup}${head}</svg>`;
fs.writeFileSync('/home/user/wo2/out/og-1200x630.svg', svg);
fs.writeFileSync('/home/user/wo2/out/og-1200x630.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>TwistDish OG image source</title><style>html,body{margin:0;background:${C.night}}</style></head><body>${svg}</body></html>`);
require('./shoot.js')([{ file: '/home/user/wo2/out/og-1200x630.html', out: '/home/user/wo2/out/og-1200x630.png', w: 1200, h: 630, dsf: 1 }, { file: '/home/user/wo2/out/og-1200x630.html', out: '/home/user/wo2/explore/og@2x.png', w: 1200, h: 630, dsf: 2 }]);
