// shoot(list of {html|file, out, w, h, dsf, transparent})
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
module.exports = async function shoot(jobs) {
  const b = await chromium.launch();
  for (const j of jobs) {
    const p = await b.newPage({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: j.dsf || 1 });
    let file = j.file;
    if (j.html) { file = path.join(j.base || '/home/user/wo2/out', '_tmp_' + path.basename(j.out) + '.html'); fs.writeFileSync(file, j.html); }
    await p.goto('file://' + file); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200);
    await p.screenshot({ path: j.out, omitBackground: !!j.transparent, clip: { x: 0, y: 0, width: j.w, height: j.h } });
    await p.close(); if (j.html) fs.unlinkSync(file);
  }
  await b.close();
};
