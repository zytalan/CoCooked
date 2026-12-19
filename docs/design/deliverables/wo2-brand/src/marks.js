const { C } = require('./lib.js');
// Final mark construction, 256 grid. Tile rx 69 (27%). Strokes 16 (6.25%), round caps.
// Geometry is pre-translated for optical centring.
const STEM = [[92, 210], [91, 152], [86.5, 100], [80, 48]];
const bz = (P, t) => { const u = 1 - t; return [0, 1].map(i => u*u*u*P[0][i] + 3*u*u*t*P[1][i] + 3*u*t*t*P[2][i] + t*t*t*P[3][i]); };
const bzd = (P, t) => { const u = 1 - t; return [0, 1].map(i => 3*u*u*(P[1][i]-P[0][i]) + 6*u*t*(P[2][i]-P[1][i]) + 3*t*t*(P[3][i]-P[2][i])); };
const f = n => +n.toFixed(2);
function branchFrom(t, len, c2, end) { // start on stem at t, first handle along stem tangent
  const p = bz(STEM, t), d = bzd(STEM, t), m = Math.hypot(d[0], d[1]);
  const c1 = [p[0] + d[0] / m * len, p[1] + d[1] / m * len];
  return `M${f(p[0])} ${f(p[1])}C${f(c1[0])} ${f(c1[1])} ${c2[0]} ${c2[1]} ${end[0]} ${end[1]}`;
}
const G = {
  stem: `M${STEM[0].join(' ')}C${STEM.slice(1).map(p => p.join(' ')).join(' ')}`,
  arm: branchFrom(0.27, 50, [170, 124], [170, 76]),     // S-sweep: leaves the stem tangent, lands vertical under the bulb
  armL: branchFrom(0.14, 22, [72, 150], [58, 130]),     // (2-arm option) unlit twig, left and lower
  tip: [170, 70],
};
function glow(id, cx, cy, r, op = .55) {
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${C.halo}" stop-opacity="${op}"/>` +
    `<stop offset=".28" stop-color="${C.halo}" stop-opacity="${+(op * .52).toFixed(3)}"/>` +
    `<stop offset=".58" stop-color="${C.halo}" stop-opacity="${+(op * .16).toFixed(3)}"/>` +
    `<stop offset="1" stop-color="${C.halo}" stop-opacity="0"/></radialGradient>`;
}
function bulbGrad(id, cx, cy, r) {
  return `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" gradientUnits="userSpaceOnUse">` +
    `<stop offset="0" stop-color="${C.core}"/><stop offset=".45" stop-color="${C.core}"/><stop offset="1" stop-color="${C.bulb}"/></radialGradient>`;
}
function mark({ variant = 'one', halo = 60, bulb = 21, core = 10, tile = C.ink, line = C.paper, id = 'tdm', w = 16, title = 'TwistDish' } = {}) {
  const [x, y] = G.tip;
  const paths = [G.stem, G.arm, ...(variant === 'two' ? [G.armL] : [])];
  const dx = variant === 'two' ? 12 : 0; // re-centre the wider 2-arm figure
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" role="img" aria-label="${title}">` +
    `<title>${title}</title><defs>${glow(id + '-g', x, y, halo)}${bulbGrad(id + '-b', x, y, bulb)}<clipPath id="${id}-c"><rect width="256" height="256" rx="69"/></clipPath></defs>` +
    `<rect width="256" height="256" rx="69" fill="${tile}"/>` +
    `<g clip-path="url(#${id}-c)" transform="translate(${dx} 0)">` +
    `<circle cx="${x}" cy="${y}" r="${halo}" fill="url(#${id}-g)"/>` +
    `<g fill="none" stroke="${line}" stroke-width="${w}" stroke-linecap="round">${paths.map(d => `<path d="${d}"/>`).join('')}</g>` +
    `<circle cx="${x}" cy="${y}" r="${bulb}" fill="url(#${id}-b)"/></g></svg>`;
}
// Mono: one colour, no glow. The tile is the colour; branch and bulb are cut out (show the background).
function mono({ color = 'currentColor', w = 16, id = 'tdm' } = {}) {
  const [x, y] = G.tip;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" role="img" aria-label="TwistDish"><title>TwistDish</title>` +
    `<defs><mask id="${id}-k" maskUnits="userSpaceOnUse" x="0" y="0" width="256" height="256"><rect width="256" height="256" fill="#fff"/>` +
    `<g fill="none" stroke="#000" stroke-width="${w}" stroke-linecap="round"><path d="${G.stem}"/><path d="${G.arm}"/></g>` +
    `<circle cx="${x}" cy="${y}" r="21" fill="#000"/></mask></defs>` +
    `<rect width="256" height="256" rx="69" fill="${color}" mask="url(#${id}-k)"/></svg>`;
}
// Small-size cut for 16–24 px: drawn on a 32 grid (x2 of favicon pixels). Heavier strokes, bigger bulb, short stem.
function small({ id = 'tds' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" role="img" aria-label="TwistDish"><title>TwistDish</title>` +
    `<defs>${glow(id + '-g', 22.5, 10, 12, .62)}${bulbGrad(id + '-b', 22.5, 10, 4.4)}<clipPath id="${id}-c"><rect width="32" height="32" rx="8.5"/></clipPath></defs>` +
    `<rect width="32" height="32" rx="8.5" fill="${C.ink}"/><g clip-path="url(#${id}-c)">` +
    `<circle cx="22.5" cy="10" r="12" fill="url(#${id}-g)"/>` +
    `<g fill="none" stroke="${C.paper}" stroke-width="4" stroke-linecap="round"><path d="M10 26V6"/><path d="M10 21.5C10 15.5 22.5 17 22.5 11"/></g>` +
    `<circle cx="22.5" cy="10" r="4.4" fill="url(#${id}-b)"/></g></svg>`;
}
module.exports = { G, mark, mono, small, glow, bulbGrad };
