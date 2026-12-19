const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const DIR = "/home/user/wo3/out/wo3-pages";
const only = process.argv[2] ? process.argv[2].split(",") : null;
(async () => {
  const browser = await chromium.launch();
  const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".html") && (!only || only.some((o) => f.includes(o))));
  for (const f of files) {
    const html = fs.readFileSync(path.join(DIR, f), "utf8");
    const w = +(html.match(/data-shot-width="(\d+)"/) || [0, 1440])[1];
    const phone = w === 390;
    const ctx = await browser.newContext({ viewport: { width: w, height: phone ? 844 : 900 }, deviceScaleFactor: 2, isMobile: phone, hasTouch: phone });
    const page = await ctx.newPage();
    await page.goto("file://" + path.join(DIR, f), { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    // audit: smallest text, small tap targets (phone), horizontal overflow
    const audit = await page.evaluate((phone) => {
      const small = new Set(); let minFont = 99;
      document.querySelectorAll("body *").forEach((el) => {
        if (el.closest("svg") && el.tagName !== "text") return;
        const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (!own) return;
        const r = el.getBoundingClientRect(); if (!r.width) return;
        let fs = parseFloat(getComputedStyle(el).fontSize);
        if (el.tagName === "text") { const m = el.getScreenCTM(); if (m) fs = +(fs * Math.hypot(m.a, m.b)).toFixed(2); } // SVG text as drawn, after viewBox scaling
        if (fs < minFont) minFont = fs;
        if (fs < 13) small.add(el.tagName + ":" + el.textContent.trim().slice(0, 30) + ":" + fs);
      });
      const tiny = [];
      if (phone) document.querySelectorAll("a,button,input").forEach((el) => { const r = el.getBoundingClientRect(); if (!r.width) return; if ((r.height < 44 || r.width < 44) && !el.closest(".main") && !el.closest(".site-f") && !el.closest(".crumbs") && !el.closest(".search")) tiny.push(el.tagName + ":" + (el.getAttribute("aria-label") || el.textContent.trim()).slice(0, 24) + ":" + Math.round(r.width) + "x" + Math.round(r.height)); });
      return { minFont, small: [...small].slice(0, 10), tiny: tiny.slice(0, 12), overflowX: document.documentElement.scrollWidth > innerWidth };
    }, phone);
    console.log(f, JSON.stringify(audit));
    const png = path.join(DIR, f.replace(".html", ".png"));
    await page.screenshot({ path: png, fullPage: true });
    await ctx.close();
  }
  await browser.close();
})();
