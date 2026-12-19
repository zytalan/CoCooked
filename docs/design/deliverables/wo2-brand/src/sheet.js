const fs = require('fs'); const { C } = require('./lib.js'); const P = require('./parts.js'); const M = require('./marks.js');
const O = '/home/user/wo2/out/'; const K = require('./cranes.js');
const LOCAL = `@font-face{font-family:Fraunces;font-weight:600;src:url(/home/user/wo2/fonts/Fraunces-600-opsz48.ttf)}@font-face{font-family:'Source Sans 3';font-weight:400;src:url(/home/user/wo2/fonts/SourceSans3-400.ttf)}@font-face{font-family:'Source Sans 3';font-weight:600;src:url(/home/user/wo2/fonts/SourceSans3-600.ttf)}`;
const GF = `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Source+Sans+3:wght@400;600&display=block">`;
const sw = (hex, name, dark) => `<div class="sw"><div class="chip" style="background:${hex};${dark ? '' : `box-shadow:inset 0 0 0 1px ${C.line}`}"></div><b>${name}</b><span>${hex}</span></div>`;
const inl = s => s.replace(/<title>.*?<\/title>/, '');
// don't: neon second-colour glow
const neon = inl(M.mark({ id: 'neon', halo: 96 })).replaceAll(C.halo, '#22E1FF').replaceAll(C.bulb, '#FF3BD4').replaceAll(C.core, '#FFFFFF');
function doFig() {
  const e1 = [[20, 96], [60, 96], [96, 64], [124, 54]], e2 = [[124, 54], [160, 40], [180, 32], [204, 26]], e0 = [[-4, 100], [6, 98], [12, 97], [20, 96]];
  const d = c => `M${c[0].join(' ')}C${c.slice(1).map(p => p.join(' ')).join(' ')}`;
  const world = { edges: [e1, e2], bulbs: [{ x: 124, y: 54, r: 9 }, { x: 204, y: 26, r: 8 }], taken: [], keepIn: { x: 4, y: 4, w: 212, h: 104 } };
  const cr = K.hangAll(e1, [C.tags.rose, C.tags.herb], world, { s: 12, thread: P.THREAD.night, seed: 3 });
  return `<svg width="290" height="145" viewBox="0 0 220 110"><path d="${d(e1)}" fill="none" stroke="${C.branchNight}" stroke-width="1.5" stroke-linecap="round"/><path d="${d(e2)}" fill="none" stroke="${C.branchNight}" stroke-width="1.5" stroke-linecap="round"/>` +
    P.light11(124, 54, 16, { night: true, id: 'dofig' }) + P.unlit(204, 26, 3.5, true) + cr + `</svg>`;
}
const body = `
<header><img src="lockup-day.svg" height="40"><div class="meta">Brand sheet · v1.1 · “Lit branches” · Dec 2026</div></header>

<section class="hero">
  <div class="night big"><img src="mark.svg" width="232"><p>The app icon. A paper stem, one twist, and its tip is lit: a version someone cooked.</p></div>
  <div class="col">
    <div class="paper lock"><img src="lockup-day.svg" height="76"></div>
    <div class="night lock"><img src="lockup-night.svg" height="76"></div>
    <div class="note">Wordmark Fraunces 600 (opsz 48), outlined, tracking −1%. Mark = 1.16 × font size, centred on the cap height, gap = 0.3 × mark.</div>
  </div>
</section>

<h2>Mark</h2>
<section class="variants">
  <figure class="rec"><div class="night v"><img src="mark.svg" width="120"></div><figcaption><span class="pill">Recommended</span><br><b>A · One lit twist</b><br>Keeps the v2 shape people know. The lit tip turns the “r” into a lamp on a twig. Approved by the director; Alan has final say.</figcaption></figure>
  <figure><div class="night v"><img src="mark-variant-b-two-arms.svg" width="120"></div><figcaption><b>B · Two arms, one lit</b><br>Reads most like a branch; busier at 16 px.</figcaption></figure>
  <figure><div class="night v"><img src="mark-variant-c-wide-glow.svg" width="120"></div><figcaption><b>C · Wide glow</b><br>Most atmospheric; the halo turns muddy below 32 px.</figcaption></figure>
  <figure><div class="paper v"><img src="mark-mono-ink.svg" width="120"></div><figcaption><b>Mono</b><br>One colour, no glow. Branch and bulb cut out of the tile.</figcaption></figure>
  <figure><div class="paper v sizes"><img src="mark-small.svg" width="16"><img src="mark.svg" width="24"><img src="mark.svg" width="32"><img src="mark.svg" width="48"></div><figcaption><b>Small sizes</b><br>At 16–20 px use the small cut (mark-small.svg = favicon). Min 16 px. Clear space 25%.</figcaption></figure>
</section>

<section class="two">
<div>
<h2>Colour</h2>
<div class="pal"><div class="lbl">Day</div><div class="row">${sw(C.paper,'paper')}${sw(C.card,'card')}${sw(C.paperDeep,'paper-deep')}${sw(C.line,'line')}${sw(C.branch,'branch')}${sw(C.muted,'muted',1)}${sw(C.ink,'ink',1)}${sw(C.accent,'accent',1)}${sw(C.link,'link',1)}${sw(C.herb,'herb',1)}${sw(C.butter,'butter',1)}</div></div>
<div class="pal"><div class="lbl">Night</div><div class="row">${sw(C.night,'night',1)}${sw(C.nightRaised,'night-raised',1)}${sw(C.nightLine,'night-line',1)}${sw(C.branchNight,'branch-night',1)}${sw(C.nightMuted,'night-muted',1)}${sw(C.nightInk,'night-ink',1)}${sw(C.accentNight,'accent-night',1)}</div></div>
<div class="pal"><div class="lbl">Light · v1.1 <em>glow only · never text or UI chrome</em></div><div class="row">
  <div class="glowchip"><svg width="236" height="96" viewBox="0 0 236 96"><rect width="236" height="96" rx="10" fill="${C.night}"/><svg x="0" y="0" width="236" height="96" viewBox="0 0 236 96" overflow="hidden">${P.light11(52, 48, 22, { night: true, id: 'sw3' })}${P.light11(142, 48, 10, { night: true, id: 'sw1' })}</svg>${P.unlit(204, 48, 3.5, true)}</svg><div class="gl"><span style="left:52px">3+ cooks</span><span style="left:142px">1 cook</span><span style="left:204px">unlit</span></div></div>
  ${sw(C.core,'core')}${sw(C.bulb,'bulb')}${sw(C.halo,'halo .55→0')}<div class="sw"><div class="chip" style="background:radial-gradient(circle,${C.halo}1F 0,${C.halo}00 70%),${C.night}"></div><b>2nd bloom</b><span>2× · .12</span></div></div>
  <div class="spec">Night radius: 1 cook 10 · 2 cooks 16 · 3+ 22 · top 32 (+ twinkle), faint second bloom at 2×. Day: 6 · 10 · 14 · 20.</div></div>
</div>
<div>
<h2>Type</h2>
<div class="type"><div class="f1">Every recipe is a branch.</div><div class="spec">Fraunces 600 · headings, wordmark · opsz auto</div>
<div class="f2">Coffee-soaked ladyfingers layered with mascarpone cream. Cook it to light it up.</div><div class="spec">Source Sans 3 400 · body, UI · min 13 px</div>
<div class="f3">Add your own twist · Compare top versions</div><div class="spec">Source Sans 3 600 · labels, buttons</div></div>
<h2 style="margin-top:34px">Icons</h2>
<div class="icons">${Object.keys(P.I).map(k => `<div>${P.icon(k, 28)}<span>${k}</span></div>`).join('')}</div>
<div class="spec">24 grid · 1.5 stroke · round caps · currentColor</div>
<div style="margin-top:34px"><div class="pal"><div class="lbl">Paper cranes <em>cook logs · wing tint over body colour</em></div><div class="row">${Object.entries(C.tags).map(([n,h]) => `<div class="sw"><svg width="62" height="56" viewBox="-31 -6 62 56">${K.hung(0, -6, 38, 30, h, { thread: C.branch, tw: 1 })}</svg><b>${n}</b><span>${K.TINT[n]}</span><span>${h}</span></div>`).join('')}</div></div>
</div>
</div>
</section>

<h2>Do · Don't</h2>
<section class="dd">
  <figure class="do"><div class="night t"><img src="mark.svg" width="84"></div><figcaption><b>Do</b> keep one warm light, at the tip.</figcaption></figure>
  <figure class="do"><div class="night t">${doFig()}</div><figcaption><b>Do</b> light what was cooked; hang cooks as cranes.</figcaption></figure>
  <figure class="do"><div class="paper t"><div style="padding:16px;outline:1px dashed ${C.branch};outline-offset:0"><img src="mark.svg" width="64" style="display:block"></div></div><figcaption><b>Do</b> give it air: clear space = 25% of the mark.</figcaption></figure>
  <figure class="dont"><div class="night t">${neon.replace('<svg ', '<svg width="84" height="84" ')}</div><figcaption><b>Don't</b> use neon or a second glow colour.</figcaption></figure>
  <figure class="dont"><div class="night t"><span style="font:600 34px Fraunces;color:${C.nightInk};text-shadow:0 0 14px ${C.bulb},0 0 28px ${C.halo}">TwistDish</span></div><figcaption><b>Don't</b> glow text, buttons or UI chrome.</figcaption></figure>
  <figure class="dont"><div class="paper t"><svg width="200" height="110" viewBox="0 0 200 110"><path d="M20 96C60 90 100 60 150 40S180 24 186 20" fill="none" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/><path d="M80 72c-6-16 4-28 20-30-2 16-8 26-20 30zM130 50c4-18 18-22 30-18-8 12-16 18-30 18z" fill="${C.herb}"/><circle cx="168" cy="44" r="7" fill="#C0392B"/></svg></div><figcaption><b>Don't</b> draw leaves, bark, fruit or thick trunks.</figcaption></figure>
  <figure class="dont"><div class="paper t"><svg width="160" height="90" viewBox="0 0 160 90">${K.hung(56, 4, 40, 36, '#8E5BD6', { thread: C.branch, tw: 1, wing: '#B08EE4' })}${K.hung(112, 4, 50, 36, '#1FB5A4', { thread: C.branch, tw: 1, wing: '#6FD0C5' })}</svg></div><figcaption><b>Don't</b> use a crane colour outside the five.</figcaption></figure>
  <figure class="dont"><div class="paper t"><img src="mark.svg" width="84" style="transform:scaleX(1.35)"></div><figcaption><b>Don't</b> stretch, rotate or recolour the tile.</figcaption></figure>
</section>
<footer>Files: design/deliverables/wo2-brand/ · Voice: warm, plain, brief — “Cook it to light it up.”</footer>`;
const css = `*{box-sizing:border-box}body{margin:0;background:${C.paper};color:${C.ink};font:400 15px/1.45 'Source Sans 3';padding:56px 72px 48px;width:1440px}
header{display:flex;justify-content:space-between;align-items:center;padding-bottom:28px;border-bottom:1px solid ${C.line};margin-bottom:36px}.meta{color:${C.muted};font-size:14px}
h2{font:600 26px Fraunces;margin:0 0 18px;letter-spacing:-.005em}
.night{background:${C.night};color:${C.nightMuted}}.paper{background:${C.card};box-shadow:inset 0 0 0 1px ${C.line}}
.hero{display:grid;grid-template-columns:1fr 1.25fr;gap:20px;margin-bottom:44px}.big{border-radius:22px;height:452px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:34px}.big p{max-width:340px;text-align:center;margin:0;font-size:15px}
.col{display:grid;grid-template-rows:1fr 1fr auto;gap:20px}.lock{border-radius:22px;display:flex;align-items:center;justify-content:center}.note{color:${C.muted};font-size:14px}
.variants{display:grid;grid-template-columns:repeat(5,1fr);gap:20px;margin-bottom:48px}figure{margin:0}.v{border-radius:18px;height:184px;display:flex;align-items:center;justify-content:center}.v.sizes{gap:16px;align-items:center}
figcaption{font-size:14px;color:${C.muted};margin-top:12px;line-height:1.4}figcaption b{color:${C.ink};font-weight:600}figcaption i{font-style:normal;font-weight:600;color:${C.accent};font-size:13px;margin-left:4px}
.rec .v{box-shadow:0 0 0 2px ${C.paper},0 0 0 3.5px ${C.accent}}
.two{display:grid;grid-template-columns:1.32fr 1fr;gap:56px;margin-bottom:46px}
.pal{margin-bottom:20px}.lbl{font:600 13px 'Source Sans 3';letter-spacing:.08em;text-transform:uppercase;color:${C.muted};margin-bottom:10px}.lbl em{font-style:normal;font-weight:400;letter-spacing:0;text-transform:none;margin-left:8px}
.row{display:flex;flex-wrap:wrap;gap:12px 10px}.sw{width:62px;display:flex;flex-direction:column;gap:3px}.chip{height:48px;border-radius:10px}.sw b{font-size:13px;font-weight:600;line-height:1.15;margin-top:4px}.sw span{font-size:13px;color:${C.muted};font-variant-numeric:tabular-nums}
.glowchip{margin-right:8px}.glowchip .gl{position:relative;height:20px;font-size:13px;color:${C.muted};margin-top:6px}.glowchip .gl span{position:absolute;transform:translateX(-50%);white-space:nowrap}.pill{display:inline-block;font:600 13px 'Source Sans 3';color:#fff;background:${C.accent};border-radius:999px;padding:1px 10px 2px;margin-bottom:6px}.sw svg{display:block}
.type .f1{font:600 40px/1.1 Fraunces;letter-spacing:-.01em}.type .f2{font:400 18px/1.45 'Source Sans 3';margin-top:20px;max-width:460px}.type .f3{font:600 16px 'Source Sans 3';margin-top:16px}.spec{font-size:13px;color:${C.muted};margin-top:6px}
.icons{display:grid;grid-template-columns:repeat(9,1fr);gap:8px}.icons div{display:flex;flex-direction:column;align-items:center;gap:6px}.icons span{font-size:13px;color:${C.muted}}
.dd{display:grid;grid-template-columns:repeat(4,1fr);gap:22px 20px}.t{border-radius:16px;height:150px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.do figcaption b{color:${C.herb}}.dont figcaption b{color:${C.accent}}
footer{margin-top:40px;padding-top:20px;border-top:1px solid ${C.line};color:${C.muted};font-size:14px}`;
const page = (fonts) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>TwistDish brand sheet v1</title>${fonts}<style>${css}</style></head><body>${body}</body></html>`;
fs.writeFileSync(O + 'brand-sheet.html', page(GF + `<style>${''}</style>`));
fs.writeFileSync(O + '_brand-local.html', page(`<style>${LOCAL}</style>`));
(async () => {
  const { chromium } = require('playwright'); const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 800 }, deviceScaleFactor: 2 });
  await p.goto('file://' + O + '_brand-local.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  const h = await p.evaluate(() => document.body.scrollHeight); console.log('height', h);
  await p.setViewportSize({ width: 1440, height: h }); await p.screenshot({ path: O + 'brand-sheet.png', fullPage: true }); await b.close();
})();
