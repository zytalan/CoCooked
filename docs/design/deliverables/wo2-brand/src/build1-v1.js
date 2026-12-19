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
// ---- tags: individual 12px files + overview sheet tag.svg
const names = Object.keys(C.tags);
for (const n of names) {
  const f = P.facets(C.tags[n]);
  w(`tags/tag-${n}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="-5 0 12 12">${P.tag(0, 0, 12, C.tags[n])}</svg>`);
}
// tag.svg: 5 colours x 10/12/16 px on 0.75 threads (thread lengths 8-18)
let ts = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="70" viewBox="0 0 260 70"><title>TwistDish paper tags: 5 colours at 10, 12, 16 px</title>`;
names.forEach((n, i) => [10, 12, 16].forEach((h, j) => { const x = 18 + i * 50 + j * 13, len = [8, 13, 18][j]; ts += P.hanging(x, 4, len, h, C.tags[n], 0, C.branch); }));
w('tag.svg', ts + '</svg>');
// hanging composition: a hairline branch, a lit version with three cooks, a 1-cook version, an unlit bead
function hangingComp(night) {
  const br = night ? C.branchNight : C.branch, bg = night ? C.night : C.paper;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="200" viewBox="0 0 360 200"><title>Hanging tags composition (${night ? 'night' : 'day'})</title><rect width="360" height="200" fill="${bg}"/>` +
    `<path d="M24 176C24 132 120 128 150 98S228 58 250 52" fill="none" stroke="${br}" stroke-width="1.5" stroke-linecap="round"/>` +
    `<path d="M150 98C176 84 190 52 192 28" fill="none" stroke="${br}" stroke-width="1.5" stroke-linecap="round"/>` +
    `<path d="M250 52C282 44 300 46 330 34" fill="none" stroke="${br}" stroke-width="1.5" stroke-linecap="round" stroke-dasharray="1 5"/>` +
    P.lit(150, 98, { glow: 14, bead: 4.5 }) + P.lit(250, 52, { glow: 6, bead: 4.5 }) + P.unlit(192, 28, 4, night) + P.unlit(330, 34, 4, night) +
    P.string(150, 98, [C.tags.terracotta, C.tags.sky, C.tags.butter], { thread: br, len: 12 }) +
    P.hanging(250, 52, 14, 12, C.tags.herb, 0, br) +
    `</svg>`;
}
w('tags-hanging-day.svg', hangingComp(false)); w('tags-hanging-night.svg', hangingComp(true));
console.log('ok');
w('mark-mono-night.svg', M.mono({ color: C.nightInk }));
w('mark-mono-ink.svg', M.mono({ color: C.ink }));
