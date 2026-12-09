// node qa/shot-scenes.cjs <fragment.js> <outdir> id:cat[,id:cat...] [sizes=300x300,240x500] [times=2,12]
// Screenshots scenes via qa/scene-harness.html. Run with NODE_PATH pointing at motion-lab/node_modules.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
(async () => {
  const [file, outdir, list, sizesArg, timesArg] = process.argv.slice(2);
  fs.mkdirSync(outdir, { recursive: true });
  const sizes = (sizesArg || '300x300,240x500').split(',').map(s => s.split('x').map(Number));
  const times = (timesArg || '2,12').split(',').map(Number);
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 600, height: 600 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const harness = 'file://' + path.resolve(__dirname, 'scene-harness.html');
  for (const pair of list.split(',')) {
    const [id, cat] = pair.split(':');
    for (const [w, h] of sizes) for (const t of times) {
      const url = `${harness}?file=${file}&id=${id}&cat=${cat || 'pop'}&w=${w}&h=${h}&t=${t}`;
      await page.setViewportSize({ width: w, height: h });
      await page.goto(url);
      await page.waitForFunction(() => window.__ready, null, { timeout: 30000 });
      const e = await page.evaluate(() => window.__err);
      const out = path.join(outdir, `${id}-${cat || 'pop'}-${w}x${h}-t${t}.png`);
      await page.screenshot({ path: out });
      // pixel variance check
      const v = await page.evaluate(() => {
        const c = document.getElementById('c'); const g = c.getContext('2d');
        const d = g.getImageData(0, 0, c.width, c.height).data; let s = 0, s2 = 0, n = 0;
        for (let i = 0; i < d.length; i += 16) { const l = (d[i] + d[i + 1] + d[i + 2]) / 3; s += l; s2 += l * l; n++; }
        const m = s / n; return { mean: +m.toFixed(1), sd: +Math.sqrt(s2 / n - m * m).toFixed(1) };
      });
      console.log(out, JSON.stringify(v), e.length ? 'ERRORS: ' + e.join(' | ') : 'ok');
    }
  }
  if (errs.length) console.log('PAGE ERRORS:', errs.join('\n'));
  await browser.close();
})();
