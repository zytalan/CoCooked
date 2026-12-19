const { C } = require('./lib.js');
// ---------- Paper tags ----------
// Unit tag on a 12-high box, origin = hang point (top vertex). Asymmetric kite = paper turning in air.
const TAG = { T: [0, 0], R: [5.6, 3.4], B: [1.0, 12], L: [-4.4, 6.0] };
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
const facets = hex => ({ top: mix(hex, '#FFFFFF', 0.30), bottom: hex });
// tag at (x,y) hang point, height h px, rotate deg
function tag(x, y, h, hex, rot = 0) {
  const s = h / 12, f = facets(hex), p = k => TAG[k].map(v => +(v * s).toFixed(2)).join(' ');
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M${p('T')}L${p('R')}L${p('L')}Z" fill="${f.top}"/><path d="M${p('L')}L${p('R')}L${p('B')}Z" fill="${f.bottom}"/></g>`;
}
// hanging tag: thread from (x,y) of length len then tag; whole thing swings by rot around the hang point
function hanging(x, y, len, h, hex, rot = 0, thread = C.branch, tw = 0.75) {
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0V${len}" stroke="${thread}" stroke-width="${tw}" stroke-linecap="round"/>${tag(0, len, h, hex)}</g>`;
}
// a string of tags on one thread (like a senbazuru crane string): first tag len below the bead, then gap between tags
function string(x, y, hexes, { h = 12, len = 10, gap = 4, rot = 0, thread = C.branch, tw = 0.75 } = {}) {
  const end = len + (hexes.length - 1) * (h + gap) + 2;
  return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="M0 0V${end}" stroke="${thread}" stroke-width="${tw}" stroke-linecap="round"/>` +
    hexes.map((c, i) => tag(0, len + i * (h + gap), h, c)).join('') + `</g>`;
}
// ---------- Light ----------
let n = 0;
function lit(x, y, { glow = 14, bead = 4, op = .55, id } = {}) {
  id = id || 'L' + (n++);
  const gr = `<radialGradient id="${id}h" cx="${x}" cy="${y}" r="${glow}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.halo}" stop-opacity="${op}"/><stop offset=".3" stop-color="${C.halo}" stop-opacity="${+(op * .5).toFixed(3)}"/><stop offset=".62" stop-color="${C.halo}" stop-opacity="${+(op * .14).toFixed(3)}"/><stop offset="1" stop-color="${C.halo}" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="${id}b" cx="${x}" cy="${y}" r="${bead}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${C.core}"/><stop offset=".45" stop-color="${C.core}"/><stop offset="1" stop-color="${C.bulb}"/></radialGradient>`;
  return `<defs>${gr}</defs>${glow ? `<circle cx="${x}" cy="${y}" r="${glow}" fill="url(#${id}h)"/>` : ''}<circle cx="${x}" cy="${y}" r="${bead}" fill="url(#${id}b)"/>`;
}
function unlit(x, y, r, night) { return `<circle cx="${x}" cy="${y}" r="${r}" fill="${night ? C.night : C.paper}" stroke="${night ? C.branchNight : C.branch}" stroke-width="1.5"/>`; }
// ---------- Icons (24 grid, 1.5 stroke, round caps/joins, currentColor) ----------
const I = {
  twist: '<path d="M8 20.5V3.5"/><path d="M8 15.5c0-4.6 8.5-3.6 8.5-8.2"/><circle cx="16.5" cy="5.1" r="2.2"/>',
  cook: '<path d="M3.5 10.5h17"/><path d="M5.5 10.5v6a3.5 3.5 0 0 0 3.5 3.5h6a3.5 3.5 0 0 0 3.5-3.5v-6"/><path d="M5.5 13.5h-2M18.5 13.5h2"/><path d="M7.5 10.5a4.5 3 0 0 1 9 0"/><path d="M12 7.5V5.5"/>',
  // v1.1: a bulb hanging on a short twig, three short rays (v1 read as a radio button)
  light: '<path d="M3 5.5c5 0 11-1.2 18-3"/><path d="M12.5 4.2v4.3"/><circle cx="12.5" cy="12" r="3.3" fill="currentColor" stroke="none"/><path d="M12.5 18.3v2.7M8.1 16.6l-1.8 1.8M16.9 16.6l1.8 1.8"/>',
  // v1.1: a cook log is an origami crane on a thread (raised wing over a boat-shaped body)
  tag: '<path d="M12 2.5v6"/><path d="M3 10l6 4.5h5.5L21 9.5l-5.5 8h-6z"/><path d="M9 14.5l-3-9 8.5 9"/>',
  compare: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M12 2.5v19"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5l5 5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  map: '<path d="M3.5 6.5L9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
  list: '<circle cx="5" cy="7" r=".9" fill="currentColor"/><circle cx="5" cy="12" r=".9" fill="currentColor"/><circle cx="5" cy="17" r=".9" fill="currentColor"/><path d="M9 7h11.5M9 12h11.5M9 17h11.5"/>',
};
// ---------- v1.1 light (WO-1 rendering). glow = contract radius in px; night adds the faint second bloom (2x, .12)
let m = 0;
function light11(x, y, glow, { night = true, k = 1, id } = {}) {
  id = id || 'G' + (m++);
  const B = 4 * k, R = B + glow * k, R2 = 2 * R;
  const st = (o) => o.map(([a, b]) => `<stop offset="${a}" stop-color="${C.halo}" stop-opacity="${b}"/>`).join('');
  return `<defs><radialGradient id="${id}h" cx="${x}" cy="${y}" r="${R}" gradientUnits="userSpaceOnUse">${st(night ? [[0, .55], [.3, .46], [.6, .2], [.84, .06], [1, 0]] : [[0, .55], [.3, .4], [.6, .16], [.84, .06], [1, 0]])}</radialGradient>` +
    (night ? `<radialGradient id="${id}a" cx="${x}" cy="${y}" r="${R2}" gradientUnits="userSpaceOnUse">${st([[0, .12], [.35, .075], [.7, .022], [1, 0]])}</radialGradient>` : '') +
    `<filter id="${id}f" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="${(night ? 2.6 : 1.4) * k}"/></filter></defs>` +
    (night ? `<circle cx="${x}" cy="${y}" r="${R2}" fill="url(#${id}a)"/>` : '') +
    (glow ? `<circle cx="${x}" cy="${y}" r="${R}" fill="url(#${id}h)"/>` : '') +
    `<circle cx="${x}" cy="${y}" r="${B + (night ? 2.2 : 0.6) * k}" fill="${C.bulb}" filter="url(#${id}f)" opacity="${night ? 1 : .55}"/>` +
    (night ? `<circle cx="${x}" cy="${y}" r="${B}" fill="${C.bulb}"/><circle cx="${x}" cy="${y}" r="${1.7 * k}" fill="${C.core}"/>`
           : `<circle cx="${x}" cy="${y}" r="${B}" fill="${C.bulb}" stroke="${C.halo}" stroke-width="${k}"/>`);
}
const GLOW = { night: { 1: 10, 2: 16, 3: 22, top: 32 }, day: { 1: 6, 2: 10, 3: 14, top: 20 } };
const THREAD = { day: C.branch, night: '#8A7766' };
const icon = (k, size = 24) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg>`;
module.exports = { TAG, tag, hanging, string, facets, mix, lit, unlit, I, icon, light11, GLOW, THREAD };
