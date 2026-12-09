// Full QA pass for INFINITY. Run from motion-lab so playwright resolves:
//   cd ~/"web development/motion-lab" && NODE_PATH=$PWD/node_modules node ../infinity-music/qa/qa-full.cjs [part]
// parts: flow | cats | scenes | sheets | preview | audio | all (default)
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..');
const QA = __dirname;
const INDEX = 'file://' + path.join(ROOT, 'index.html');
const PIXEL7 = { viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true,
  userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36' };
const part = process.argv[2] || 'all';
const log = (...a) => console.log(...a);

async function newPage(browser, opts) {
  const ctx = await browser.newContext(opts || PIXEL7);
  const page = await ctx.newPage();
  page.__errs = []; page.__net = [];
  page.on('pageerror', e => page.__errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') page.__errs.push(m.type() + ': ' + m.text()); });
  page.on('request', r => { const u = r.url(); if (!u.startsWith('file:') && !u.startsWith('data:') && !u.startsWith('blob:')) page.__net.push(u); });
  return { ctx, page };
}

const SCENE_CAT = {
  galaxy: 'ambient', flow: 'ambient', kaleido: 'desi', blobs: 'pop', radial: 'gym', tunnel: 'synthwave', ridges: 'deep',
  runner: 'chip', blaster: 'chip', racer: 'synthwave', bricks: 'pop',
  rooftop: 'gym', wolf: 'gym', king: 'trap', walker: 'trap', eyes: 'gym',
  lofiroom: 'lofi', gridsun: 'synthwave', mandala: 'desi', rainpiano: 'sad', stage: 'rock', aurora: 'ambient'
};
const CATS = ['gym', 'pop', 'rock', 'band', 'deep', 'sad', 'lofi', 'synthwave', 'ambient', 'desi', 'trap', 'chip'];

(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const report = {};

  if (part === 'all' || part === 'flow') {
    const { ctx, page } = await newPage(browser);
    await page.goto(INDEX);
    await page.waitForTimeout(1500);
    report.fontsOK = await page.evaluate(() => document.fonts.check('700 20px Rubik'));
    await page.screenshot({ path: path.join(QA, 'welcome.png') });
    await page.tap('#welcome');
    await page.waitForTimeout(4000);
    await page.screenshot({ path: path.join(QA, 'player.png') });
    const client = await ctx.newCDPSession(page);
    const seen = [];
    for (let i = 0; i < 7; i++) {
      // real touch swipe (touchStart -> 10 moves -> touchEnd), 500 px upward
      await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 700 }] });
      for (let k = 1; k <= 10; k++) { await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 700 - k * 50 }] }); await page.waitForTimeout(12); }
      await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(1600);
      seen.push(await page.evaluate(() => window.__stats()));
    }
    report.swipes = seen.map(s => `${s.active}:${s.song}:${s.scene} canv=${s.canvases} voices=${s.voices}`);
    await page.screenshot({ path: path.join(QA, 'after-swipes.png') });
    // vinyl rotates while playing
    const ang = () => page.evaluate(() => getComputedStyle(document.querySelector('.card.active .vinyl .spin')).transform);
    const a1 = await ang(); await page.waitForTimeout(300); const a2 = await ang();
    report.vinylSpins = a1 !== a2;
    report.perf = await page.evaluate(() => window.__perf());
    report.flowErrors = page.__errs.slice(); report.network = page.__net.slice();
    await ctx.close();
  }

  if (part === 'all' || part === 'cats') {
    report.cats = {};
    for (const cat of CATS) {
      const { ctx, page } = await newPage(browser);
      await page.goto(INDEX + `?cat=${cat}&autostart=1`);
      await page.waitForTimeout(5000);
      await page.screenshot({ path: path.join(QA, `now-playing-${cat}.png`) });
      report.cats[cat] = { errs: page.__errs.slice(), stats: await page.evaluate(() => window.__stats()) };
      await ctx.close();
    }
  }

  if (part === 'all' || part === 'scenes' || part.startsWith('scenes:')) {
    report.scenes = {};
    const only = part.startsWith('scenes:') ? part.slice(7).split(',') : null;
    for (const id of Object.keys(SCENE_CAT)) {
      if (only && !only.includes(id)) continue;
      for (let attempt = 0; attempt < 3; attempt++) {
      const { ctx, page } = await newPage(browser, Object.assign({}, PIXEL7, { deviceScaleFactor: 2 }));
      try {
      await page.goto(INDEX + `?cat=${SCENE_CAT[id]}&scene=${id}&autostart=1`);
      await page.waitForTimeout(3500);
      // jump into the first chorus so chorus visuals show
      await page.evaluate(() => { const s = IM.player.state(); const c = s.song.sections.find(x => x.name === 'chorus'); if (c) IM.player.seekBar(c.startBar); });
      await page.waitForTimeout(3500);
      const bb = await page.evaluate(() => { const r = document.querySelector('.card.active .art').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
      await page.screenshot({ path: path.join(QA, `scene-${id}.png`), clip: bb, timeout: 20000 });
      log('scene', id, 'ok');
      const st = await page.evaluate(() => window.__stats());
      report.scenes[id] = { scene: st.scene, errs: page.__errs.slice(), perf: await page.evaluate(() => window.__perf()) };
      await ctx.close(); break;
      } catch (e) { log('scene', id, 'retry', e.message.split('\n')[0]); await ctx.close().catch(() => {}); }
      }
    }
  }

  if (part === 'all' || part === 'sheets') {
    const { ctx, page } = await newPage(browser);
    await page.goto(INDEX + '?cat=lofi&autostart=1');
    await page.waitForTimeout(3000);
    await page.tap('.card.active .like');
    await page.waitForTimeout(600);
    await page.evaluate(() => IM.feed.go(1)); await page.waitForTimeout(1500);
    await page.tap('.card.active .like');
    await page.waitForTimeout(400);
    await page.tap('#nav [data-nav="music"]');
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(QA, 'liked-drawer.png') });
    await page.tap('#sheet-backdrop', { position: { x: 200, y: 60 } });
    await page.waitForTimeout(600);
    await page.tap('#rail .tab[data-tab="genre"]');
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(QA, 'genre-picker.png') });
    await page.tap('#sheet .bub[data-cat="gym"]');
    await page.waitForTimeout(2000);
    report.afterGymPick = await page.evaluate(() => IM.feed.activeSong().cat);
    await page.tap('.card.active .expand');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(QA, 'expand-view.png') });
    await page.tap('#imm-close');
    await page.waitForTimeout(800);
    await page.tap('#nav [data-nav="inf"]');
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(QA, 'settings-sheet.png') });
    report.sheetErrors = page.__errs.slice(); report.sheetNet = page.__net.slice();
    await ctx.close();
  }

  if (part === 'all' || part === 'preview') {
    const { ctx, page } = await newPage(browser, { viewport: { width: 1440, height: 900 } });
    await page.goto('file://' + path.join(ROOT, 'preview.html'));
    await page.waitForTimeout(2500);
    await page.screenshot({ path: path.join(QA, 'preview-desktop.png') });
    // click inside the phone to start, then drag to swipe
    const fr = await page.$('iframe'); const box = await fr.boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(2500);
    const cx = box.x + box.width / 2, cy = box.y + box.height * 0.45;
    await page.mouse.move(cx, cy); await page.mouse.down();
    for (let i = 1; i <= 10; i++) { await page.mouse.move(cx, cy - i * 30); await page.waitForTimeout(16); }
    await page.mouse.up();
    await page.waitForTimeout(2000);
    const f = page.frames()[1];
    report.previewActiveAfterDrag = f ? await f.evaluate(() => IM.feed.active) : 'no frame';
    await page.screenshot({ path: path.join(QA, 'preview-desktop-playing.png') });
    report.previewErrors = page.__errs.slice();
    await ctx.close();
  }

  if (part === 'all' || part === 'audio') {
    const { ctx, page } = await newPage(browser);
    await page.goto(INDEX);
    await page.waitForTimeout(800);
    const rows = await page.evaluate(async () => await window.__renderAll());
    report.audio = rows;
    fs.writeFileSync(path.join(QA, 'audio-levels.json'), JSON.stringify(rows, null, 1));
    await ctx.close();
  }

  fs.writeFileSync(path.join(QA, `report-${part}.json`), JSON.stringify(report, null, 1));
  log(JSON.stringify(report, (k, v) => (k === 'audio' ? `[${v.length} rows -> audio-levels.json]` : v), 1));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
