// Build: marks, lockups, favicons, icons, tags (SVG sources) into out/
const fs = require('fs');
const { C } = require('./lib.js'); const M = require('./marks.js'); const P = require('./parts.js'); const { lockup } = require('./lockup.js');
const O = '/home/user/wo2/out/'; fs.mkdirSync(O + 'icons', { recursive: true }); fs.mkdirSync(O + 'tags', { recursive: true });
const w = (f, s) => fs.writeFileSync(O + f, s);
// ---- marks
w('mark.svg', M.mark({ id: 'td' }));                                 // A, recommended
w('mark-variant-b-two-arms.svg', M.mark({ variant: 'two', id: 'tdb' }));
w('mark-variant-c-wide-glow.svg', M.mark({ halo: 104, id: 'tdc' }));
w('mark-mono.svg', M.mono());
w('mark-small.svg', M.small());
w('favicon.svg', M.small({ id: 'fav' }));
// apple touch: full-bleed square (iOS applies its own corner mask)
w('apple-touch-icon.svg', M.mark({ id: 'ap' }).replace(/<rect width="256" height="256" rx="69" fill="#2B211B"\/>/, '<rect width="256" height="256" fill="#2B211B"/>').replace('<clipPath id="ap-c"><rect width="256" height="256" rx="69"/></clipPath>', '<clipPath id="ap-c"><rect width="256" height="256"/></clipPath>'));
w('lockup-day.svg', lockup({ night: false, id: 'ld' }));
w('lockup-night.svg', lockup({ night: true, id: 'ln' }));
// ---- icons
for (const k of Object.keys(P.I)) w(`icons/${k}.svg`, P.icon(k).replace(' aria-hidden="true"', ''));
// ---- v1.1 (WO-2b): hanging cooks are origami cranes (WO-1 shape). File names kept; crane-*.svg aliases added.
const K = require('./cranes.js');
const names = Object.keys(C.tags);
// single crane, 12 px (WO-1 size unit = 12; 17 x 11 px drawn), crease at the origin
const one = (n, s = 12) => `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="12" viewBox="-9 -7.7 18 12"><title>Cook (paper crane, ${n})</title>${K.crane(0, 0, s, C.tags[n])}</svg>`;
for (const n of names) { w(`tags/tag-${n}.svg`, one(n)); w(`tags/crane-${n}.svg`, one(n)); }
// tag.svg: 5 colours x 10/12/16 px, each hung on a 0.75 px thread (8 / 13 / 18 px)
let ts = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="40" viewBox="0 0 440 40"><title>TwistDish paper cranes: 5 colours at 10, 12, 16 px</title>`;
names.forEach((n, i) => [10, 12, 16].forEach((h, j) => { const x = 16 + i * 88 + [0, 20, 44][j]; ts += K.hung(x, 4, [8, 13, 18][j], h, C.tags[n], { thread: C.branch }); }));
w('tag.svg', ts + '</svg>'); w('crane.svg', ts.replace('<svg ', '<svg ') + '</svg>');
// hanging composition (WO-1 layout): cranes hang along the branch that leads to their version, nearest the bulb first.
function hangingComp(night) {
  const br = night ? C.branchNight : C.branch, bg = night ? C.night : C.paper, G = night ? P.GLOW.night : P.GLOW.day, th = night ? P.THREAD.night : P.THREAD.day;
  const e1 = [[24, 182], [24, 138], [118, 134], [150, 98]], e2 = [[150, 98], [182, 62], [228, 58], [250, 52]], e3 = [[150, 98], [176, 84], [190, 52], [192, 28]], e4 = [[250, 52], [282, 44], [300, 46], [330, 34]];
  const d = c => `M${c[0].join(' ')}C${c.slice(1).map(p => p.join(' ')).join(' ')}`;
  const world = { edges: [e1, e2, e3, e4], bulbs: [{ x: 150, y: 98, r: 10 }, { x: 250, y: 52, r: 10 }, { x: 192, y: 28, r: 9 }, { x: 330, y: 34, r: 9 }], taken: [], keepIn: { x: 4, y: 4, w: 352, h: 192 } };
  const cr = K.hangAll(e1, [C.tags.terracotta, C.tags.sky, C.tags.butter], world, { s: 12, thread: th, seed: 2 }) + K.hangAll(e2, [C.tags.herb], world, { s: 12, thread: th, seed: 4 });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="200" viewBox="0 0 360 200"><title>Hanging cranes composition (${night ? 'night' : 'day'})</title><rect width="360" height="200" fill="${bg}"/>` +
    `<g fill="none" stroke="${br}" stroke-width="1.5" stroke-linecap="round"><path d="${d(e1)}"/><path d="${d(e2)}"/><path d="${d(e3)}"/><path d="${d(e4)}" stroke-dasharray="1 5"/></g>` +
    P.light11(150, 98, G[3], { night, id: (night ? 'n' : 'd') + 'a' }) + P.light11(250, 52, G[1], { night, id: (night ? 'n' : 'd') + 'b' }) + P.unlit(192, 28, 3.5, night) + P.unlit(330, 34, 3.5, night) +
    cr + `</svg>`;
}
w('tags-hanging-day.svg', hangingComp(false)); w('tags-hanging-night.svg', hangingComp(true));
w('cranes-hanging-day.svg', hangingComp(false)); w('cranes-hanging-night.svg', hangingComp(true));
w('icons/crane.svg', P.icon('tag'));
console.log('ok');
w('mark-mono-night.svg', M.mono({ color: C.nightInk }));
w('mark-mono-ink.svg', M.mono({ color: C.ink }));
