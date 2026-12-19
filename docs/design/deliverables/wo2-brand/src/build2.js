const shoot = require('./shoot.js'); const { C } = require('./lib.js'); const P = require('./parts.js'); const fs = require('fs');
const O = '/home/user/wo2/out/';
const img = (f, s) => `<!doctype html><body style="margin:0;background:transparent"><img src="${f}" width="${s}" height="${s}" style="display:block"></body>`;
const FONTS = `<style>@font-face{font-family:Fraunces;font-weight:600;src:url(/home/user/wo2/fonts/Fraunces-600-opsz48.ttf)}@font-face{font-family:'Source Sans 3';font-weight:400;src:url(/home/user/wo2/fonts/SourceSans3-400.ttf)}@font-face{font-family:'Source Sans 3';font-weight:600;src:url(/home/user/wo2/fonts/SourceSans3-600.ttf)}</style>`;
(async () => {
  const jobs = [
    { html: img('favicon.svg', 16), out: O + 'favicon-16.png', w: 16, h: 16, transparent: 1 },
    { html: img('mark.svg', 32), out: O + 'favicon-32.png', w: 32, h: 32, transparent: 1 },
    { html: img('apple-touch-icon.svg', 180), out: O + 'apple-touch-icon-180.png', w: 180, h: 180 },
    { html: img('mark.svg', 512), out: O + 'icon-512.png', w: 512, h: 512, transparent: 1 },
  ];
  await shoot(jobs);
  // ---- logo-sizes.png (true pixels, DSF 1) + 6x pixel zoom of the favicons
  const sizes = [16, 24, 32, 48, 128];
  const rows = [
    ['A · One lit twist (recommended) — small cut at 16 px', s => s <= 20 ? 'mark-small.svg' : 'mark.svg'],
    ['A · same mark without the small cut', () => 'mark.svg'],
    ['B · Two arms, one lit', () => 'mark-variant-b-two-arms.svg'],
    ['C · Wide glow', () => 'mark-variant-c-wide-glow.svg'],
    ['Mono · one colour, no glow', () => 'MONO'],
  ];
  const panel = (night) => `<div style="background:${night ? C.night : C.paper};color:${night ? C.nightMuted : C.muted};padding:28px 32px;flex:1">` +
    `<div style="font:600 13px 'Source Sans 3';letter-spacing:.08em;text-transform:uppercase;margin-bottom:18px">${night ? 'Night' : 'Day'}</div>` +
    rows.map(([label, f]) => `<div style="display:flex;align-items:center;gap:26px;margin:0 0 22px">` +
      sizes.map(s => `<div style="width:${Math.max(s, 24)}px;display:flex;justify-content:center"><img src="${f(s) === 'MONO' ? (night ? 'mark-mono-night.svg' : 'mark-mono-ink.svg') : f(s)}" width="${s}" height="${s}" style="display:block"></div>`).join('') +
      `<div style="font:400 14px 'Source Sans 3';max-width:220px">${label}</div></div>`).join('') +
    `<div style="display:flex;gap:18px;align-items:center;margin-top:6px"><span style="font:400 14px 'Source Sans 3'">favicon-16.png and favicon-32.png at 4×:</span><img src="favicon-16.png" width="64" style="image-rendering:pixelated"><img src="favicon-32.png" width="128" style="image-rendering:pixelated"></div>` +
    `<div style="display:flex;align-items:center;gap:10px;margin-top:22px"><img src="mark.svg" width="28"><img src="lockup-${night ? 'night' : 'day'}.svg" height="28"><span style="font:400 14px 'Source Sans 3';margin-left:14px">header, 28 px</span></div></div>`;
  const ls = `<!doctype html>${FONTS}<body style="margin:0;display:flex">${panel(false)}${panel(true)}</body>`;
  await shoot([{ html: ls, out: O + 'logo-sizes.png', w: 1240, h: 1010 }]);
})();
