// Renders the WO-1 PNG stills from lit-branches.html with Playwright (deviceScaleFactor 2).
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");

const OUT = process.argv[2] || "/home/user/wo1/out";
const only = process.argv[3] ? process.argv[3].split(",") : null;
const url = "file://" + path.join(OUT, "lit-branches.html");
const want = (n) => !only || only.includes(n);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 1500 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1400); // after the 900ms light-up

  // collision check with real glyph boxes: every label vs every branch, tag, bulb and other label
  const report = await page.evaluate(() => {
    const out = {};
    document.querySelectorAll("svg.lit-branches").forEach((svg) => {
      if (!svg.getBoundingClientRect().width) return;
      const issues = [];
      const texts = [...svg.querySelectorAll("text")].map((t) => ({ t, b: t.getBBox(), s: t.textContent }));
      const pts = [];
      svg.querySelectorAll("path.lb-e").forEach((p, i) => {
        const L = p.getTotalLength();
        for (let k = 0; k <= L; k += 2) { const q = p.getPointAtLength(k); pts.push([q.x, q.y]); }
      });
      const tagBoxes = [...svg.querySelectorAll(".lb-tag")].map((g) => g.getBBox());
      const beads = [...svg.querySelectorAll(".lb-bead")].map((c) => [+c.getAttribute("cx"), +c.getAttribute("cy")]);
      const ov = (a, b, m = 0) => a.x - m < b.x + b.width && b.x - m < a.x + a.width && a.y - m < b.y + b.height && b.y - m < a.y + a.height;
      let minSize = 99;
      texts.forEach((A, i) => {
        minSize = Math.min(minSize, parseFloat(getComputedStyle(A.t).fontSize));
        const b = A.b;
        if (pts.some(([x, y]) => x > b.x - 1 && x < b.x + b.width + 1 && y > b.y && y < b.y + b.height)) issues.push("text on branch: " + A.s);
        if (tagBoxes.some((tb) => ov(tb, b))) issues.push("text on tag: " + A.s);
        if (beads.some(([x, y]) => x > b.x - 5 && x < b.x + b.width + 5 && y > b.y - 5 && y < b.y + b.height + 5)) issues.push("text on bead: " + A.s);
        texts.forEach((B, j) => { if (j > i && B.t.parentNode !== A.t.parentNode && ov(A.b, B.b, 1)) issues.push("text on text: " + A.s + " / " + B.s); });
        const vb = svg.viewBox.baseVal;
        if (b.x < vb.x || b.y < vb.y || b.x + b.width > vb.x + vb.width || b.y + b.height > vb.y + vb.height) issues.push("text clipped: " + A.s);
      });
      // cranes vs cranes and threads (shapes, not the group boxes that include each thread)
      const tg = [...svg.querySelectorAll(".lb-tag")].map((g) => { const p = g.querySelectorAll("path"); const a = p[1].getBBox(), b = p[2].getBBox();
        const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { crane: { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x, height: Math.max(a.y + a.height, b.y + b.height) - y }, thread: p[0].getBBox() }; });
      tg.forEach((a, i) => tg.forEach((b, j) => { if (j !== i && (ov(a.crane, b.crane, 0.5) && j > i || ov(a.crane, { ...b.thread, x: b.thread.x - 0.4, width: 0.8 }, 0))) issues.push("tag on tag " + i + "/" + j); }));
      // cranes vs branches (WO-1b): the painted crane shape, not its bounding box. A branch sample counts as a hit
      // when it, or any point 1.25px around it (half the 1.5px stroke + 0.5px air), is inside a crane facet.
      const ring = [[0, 0]].concat(Array.from({ length: 8 }, (_, k) => [1.25 * Math.cos(k * Math.PI / 4), 1.25 * Math.sin(k * Math.PI / 4)]));
      const dense = [];
      svg.querySelectorAll("path.lb-e").forEach((p) => { const L = p.getTotalLength(); for (let k = 0; k <= L; k += 0.5) { const q = p.getPointAtLength(k); dense.push([q.x, q.y]); } });
      [...svg.querySelectorAll(".lb-tag")].forEach((g, i) => {
        const facets = [...g.querySelectorAll("path")].slice(1);
        const b = tg[i].crane;
        const near = dense.filter(([x, y]) => x > b.x - 2 && x < b.x + b.width + 2 && y > b.y - 2 && y < b.y + b.height + 2);
        const P = svg.createSVGPoint();
        if (near.some(([x, y]) => ring.some(([dx, dy]) => { P.x = x + dx; P.y = y + dy; return facets.some((f) => f.isPointInFill(P)); }))) issues.push("tag on branch " + i);
      });
      out[svg.id] = { texts: texts.length, minFont: minSize, scale: svg.viewBox.baseVal.width / svg.width.baseVal.value, issues };
    });
    return out;
  });
  console.log(JSON.stringify(report, null, 1));

  const shotEl = async (sel, file) => {
    const el = await page.$(sel);
    await el.screenshot({ path: path.join(OUT, file) });
    console.log("shot", file);
  };
  if (want("night-hero")) await shotEl("#night-hero", "night-hero.png");
  if (want("day")) await shotEl("#day", "day.png");
  if (want("today")) await shotEl("#today", "today-unlit.png");
  if (want("stress")) await shotEl("#stress", "stress-25.png");
  if (want("minis")) await shotEl("#minis", "minis.png");
  if (want("lineage")) await shotEl("#lineage", "lineage-day.png");

  // hover lineage check (CSS :has)
  if (want("hover")) {
    const h = await page.$("#hero .lb-h-v4");
    if (h) { await h.hover(); await page.waitForTimeout(350); await shotEl("#night-hero", "hover-night.png"); await page.mouse.move(0, 0); }
  }

  // light-up frame strip: pause every animation of the hero at fixed times
  if (want("frames")) {
    const times = [0, 120, 300, 480, 660, 900];
    const frames = [];
    for (const t of times) {
      await page.evaluate((t) => {
        const svg = document.getElementById("hero");
        svg.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation).forEach((a) => { a.pause(); a.currentTime = t; });
      }, t);
      await page.waitForTimeout(60);
      const buf = await (await page.$("#hero")).screenshot();
      frames.push({ t, src: "data:image/png;base64," + buf.toString("base64") });
    }
    const strip = await ctx.newPage();
    await strip.setViewportSize({ width: 1900, height: 1000 });
    await strip.setContent(`<html><head><link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;600&display=swap" rel="stylesheet"><style>
      body{margin:0;background:#14100C;font:400 14px 'Source Sans 3',sans-serif;color:#B9AC9C}
      .g{display:grid;grid-template-columns:repeat(3,600px);gap:12px;padding:24px}
      .f{background:#14100C;border:1px solid #3A2F27;border-radius:14px;overflow:hidden}
      .f img{width:600px;display:block}.f p{margin:0;padding:8px 14px 12px}.f b{color:#F4EDE2;font-weight:600}
    </style></head><body><div class="g" id="g">${frames.map((f) => `<div class="f"><img src="${f.src}"><p><b>${f.t} ms</b></p></div>`).join("")}</div></body></html>`, { waitUntil: "networkidle" });
    await (await strip.$("#g")).screenshot({ path: path.join(OUT, "lightup-frames.png") });
    console.log("shot lightup-frames.png");
    await page.evaluate(() => document.getElementById("hero").getAnimations({ subtree: true }).forEach((a) => a.play()));
  }

  // phone 390, night
  if (want("phone")) {
    const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    const pp = await ph.newPage();
    await pp.goto(url, { waitUntil: "networkidle" });
    await pp.evaluate(() => document.fonts.ready);
    await pp.waitForTimeout(1400);
    await (await pp.$("#night-hero")).screenshot({ path: path.join(OUT, "phone-390-night.png") });
    console.log("shot phone-390-night.png");
  }

  // reduced motion: no animations running, final state shown
  if (want("reduced")) {
    const rm = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
    const rp = await rm.newPage();
    await rp.goto(url, { waitUntil: "networkidle" });
    await rp.emulateMedia({ reducedMotion: "reduce" });
    const info = await rp.evaluate(() => ({
      running: document.getAnimations().length,
      traces: [...document.querySelectorAll(".lb-trace")].filter((t) => getComputedStyle(t).display !== "none").length,
      bulbsVisible: [...document.querySelectorAll("#hero .lb-bulb")].map((b) => getComputedStyle(b).opacity),
    }));
    console.log("reduced-motion:", JSON.stringify(info));
    await (await rp.$("#night-hero")).screenshot({ path: path.join(OUT, "reduced-motion-check.png") });
  }
  await browser.close();
})();
