const shoot = require('./shoot.js'); const { C } = require('./lib.js'); const P = require('./parts.js'); const fs = require('fs');
const O = '/home/user/wo2/out/';
const FONTS = `<style>@font-face{font-family:Fraunces;font-weight:600;src:url(/home/user/wo2/fonts/Fraunces-600-opsz48.ttf)}@font-face{font-family:'Source Sans 3';font-weight:400;src:url(/home/user/wo2/fonts/SourceSans3-400.ttf)}@font-face{font-family:'Source Sans 3';font-weight:600;src:url(/home/user/wo2/fonts/SourceSans3-600.ttf)}
*{box-sizing:border-box} body{margin:0;font-family:'Source Sans 3'} .eb{font:600 13px 'Source Sans 3';letter-spacing:.08em;text-transform:uppercase} h1{font:600 30px Fraunces;margin:0}</style>`;
const keys = Object.keys(P.I);
(async () => {
  // ---- icons.png
  const grid = (night) => {
    const fg = night ? C.nightInk : C.ink, mu = night ? C.nightMuted : C.muted, bg = night ? C.night : C.paper, ln = night ? C.nightLine : C.line;
    return `<div style="background:${bg};color:${fg};padding:36px 48px 40px"><div class="eb" style="color:${mu};margin-bottom:22px">${night ? 'Night' : 'Day'} · 24 px grid · 1.5 px stroke · round caps · currentColor</div>` +
      `<div style="display:grid;grid-template-columns:repeat(9,1fr);gap:0">` + keys.map(k => `<div style="display:flex;flex-direction:column;align-items:center;gap:14px">` +
        `<div style="width:96px;height:96px;border:1px solid ${ln};border-radius:14px;display:flex;align-items:center;justify-content:center;background:repeating-linear-gradient(0deg,transparent 0 3px,${ln}55 3px 4px),repeating-linear-gradient(90deg,transparent 0 3px,${ln}55 3px 4px);background-size:4px 4px;background-position:12px 12px">${P.icon(k, 72).replace('stroke-width="1.5"', 'stroke-width="1.5" vector-effect="none"')}</div>` +
        `<div style="display:flex;gap:14px;align-items:center;height:24px">${P.icon(k, 24)}${P.icon(k, 20)}${P.icon(k, 16)}</div>` +
        `<div style="font-size:14px;color:${mu}">${k}</div></div>`).join('') + `</div></div>`;
  };
  const iconsHtml = `<!doctype html>${FONTS}<body><div style="background:${C.paper};padding:40px 48px 0"><h1 style="color:${C.ink}">Icons</h1><p style="margin:6px 0 0;color:${C.muted};font-size:15px">One family with the mark: same round caps, same soft quarter-curves. Shown at 72 (on the 24 grid), 24, 20 and 16 px.</p></div>${grid(false)}${grid(true)}</body>`;
  await shoot([{ html: iconsHtml, out: O + 'icons.png', w: 1240, h: 672, dsf: 2 }]);
  // ---- tags.png
  const names = Object.keys(C.tags);
  const K = require('./cranes.js');
  const tagPanel = (night) => {
    const fg = night ? C.nightInk : C.ink, mu = night ? C.nightMuted : C.muted, bg = night ? C.night : C.paper, th = night ? P.THREAD.night : P.THREAD.day;
    const big = names.map((n, i) => `<div style="display:flex;flex-direction:column;align-items:center;gap:10px"><svg width="120" height="128" viewBox="-60 -8 120 128"><path d="M0 -8V78" stroke="${th}" stroke-width="1"/>${K.crane(0, 78, 76, C.tags[n], i % 2 ? -1 : 1)}</svg>` +
      `<svg width="120" height="44" viewBox="-60 0 120 44">${[10, 12, 16].map((h, j) => K.hung(-36 + [0, 28, 60][j], 2, [8, 13, 18][j], h, C.tags[n], { thread: th })).join('')}</svg>` +
      `<div style="font-size:14px;color:${fg};font-weight:600">${n}</div><div style="font-size:13px;color:${mu};font-variant-numeric:tabular-nums;text-align:center">wing ${K.TINT[n]}<br>body ${C.tags[n]}</div></div>`).join('');
    return `<div style="background:${bg};padding:32px 48px 36px"><div class="eb" style="color:${mu};margin-bottom:10px">${night ? 'Night' : 'Day'}</div><div style="display:flex;justify-content:space-between;align-items:flex-start">${big}` +
      `<div style="display:flex;flex-direction:column;align-items:center;gap:8px"><img src="cranes-hanging-${night ? 'night' : 'day'}.svg" width="360"><div style="font-size:13px;color:${mu}">Cranes hang along the branch that leads to their version</div></div></div></div>`;
  };
  const tagsHtml = `<!doctype html>${FONTS}<body><div style="background:${C.paper};padding:40px 48px 4px"><h1 style="color:${C.ink}">Paper cranes <span style="font:400 15px 'Source Sans 3';color:${C.muted};margin-left:8px">cook logs · contract v1.1</span></h1><p style="margin:6px 0 0;color:${C.muted};font-size:15px">One origami crane, one fold: a lighter raised wing over the true colour. Five colours only. 10–12 px in UI, 14–16 px on night showcases, on a 0.75 px thread 8–18 px long.</p></div>${tagPanel(false)}${tagPanel(true)}</body>`;
  await shoot([{ html: tagsHtml, out: O + 'tags.png', w: 1240, h: 800, dsf: 2, base: O }]);
})();
