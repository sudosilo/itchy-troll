// Browser check of the tutorial, the jobs and the menus.
// Run: node test/jobs.cjs [outDir] [page] [footer script file]
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const out = process.argv[2] || '/tmp/skyshots-jobs';
const file = process.argv[3] ? path.resolve(process.argv[3]) : path.join(__dirname, '..', 'index.html');
const footer = process.argv[4] ? fs.readFileSync(process.argv[4], 'utf8') : '';
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const opts = { args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };
  if (fs.existsSync('/usr/bin/google-chrome')) opts.executablePath = '/usr/bin/google-chrome';
  const browser = await chromium.launch(opts);
  const errors = [];
  const need = (ok, what) => { console.log((ok ? 'PASS ' : 'FAIL ') + what); if (!ok) errors.push(what); };
  const open = async (w, h) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1.5, hasTouch: true });
    await ctx.route(/^https?:/, (r) => (/footer/.test(r.request().url()) && footer ? r.fulfill({ contentType: 'text/javascript', body: footer })
      : /unlock-kit/.test(r.request().url()) ? r.fulfill({ contentType: 'text/javascript', body: 'window.__asked=0;window.ItchyUnlock={isUnlocked:()=>false,offer:async()=>{window.__asked++;return false;}};' }) : r.abort()));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|net::|CORS/i.test(m.text())) errors.push(m.text()); });
    await page.goto('file://' + file + '#debug');
    await page.waitForTimeout(1000);
    return page;
  };
  const park = `(x,z,y)=>{const S=window.__sky._sim;S.trolley=Math.hypot(x,z);S.slew=Math.atan2(-z,x);S.hookX=x;S.hookZ=z;S.hookVX=S.hookVZ=0;S.cable=62.8-y;}`;
  // run the engine ahead without waiting for slow software drawing
  const run = (page, s) => page.evaluate((n) => { for (let i = 0; i < n; i++) window.__sky._step(); }, Math.round(s * 60));
  const move = async (page, x, z, y, s) => { await page.evaluate(`(${park})(${x},${z},${y})`); await run(page, s); };
  const grab = async (page) => { await page.evaluate(() => window.__sky.grab()); await run(page, 0.6); };

  const page = await open(412, 883);
  const shot = (n, p) => (p || page).screenshot({ path: path.join(out, n + '.png') });
  await shot('01-menu-first');
  await page.getByText('Tutorial').click();
  await page.waitForTimeout(700);
  await shot('02-tutorial-slew');
  need(await page.locator('.ctl.is-lit').count() === 2, 'tutorial lights the two slew buttons');
  const b = await page.getByLabel('Slew left').boundingBox();
  await page.mouse.move(b.x + 20, b.y + 20); await page.mouse.down(); await page.waitForTimeout(2500); await page.mouse.up();
  await page.waitForTimeout(400);
  need(/In or Out/.test(await page.locator('.card-lesson').innerText()), 'holding slew moves the tutorial on');
  await page.evaluate(() => { window.__sky._sim.trolley -= 4; }); await run(page, 0.2);
  await page.evaluate(() => { window.__sky._sim.cable -= 5; }); await run(page, 0.2);
  await page.waitForTimeout(500);
  await shot('03-tutorial-arrow');
  await move(page, -1, 20, 3, 1); await grab(page); await move(page, -1, 20, 14, 1);
  await move(page, 13, 6, 10, 2); await page.waitForTimeout(1200);
  await shot('04-tutorial-carry');

  await page.locator('.burger').click(); await page.waitForTimeout(200);
  await page.getByText('Main menu').click(); await page.waitForTimeout(600);
  await page.getByText('Jobs', { exact: true }).click(); await page.waitForTimeout(300);
  await shot('05-jobs');
  need(await page.locator('.job').count() === 12, 'twelve jobs listed');
  const gated = await page.evaluate(() => !!window.ItchyUnlock);
  if (gated) {
    need(await page.locator('.job-lock').count() === 9, 'demo opens three jobs');
    await page.getByText('Terminal').click(); await page.waitForTimeout(300);
    need(await page.evaluate(() => window.__asked) === 1 && await page.locator('.controls').count() === 0, 'a locked job asks for the purchase');
  }
  await page.getByText('First delivery').click(); await page.waitForTimeout(900);
  await shot('06-job');
  await move(page, -1, 20, 3, 1); await grab(page); await move(page, -1, 20, 14, 1);
  await move(page, 13, 6, 10, 2); await move(page, 13, 6, 1.5, 2); await grab(page); await run(page, 2.5);
  await page.waitForTimeout(700);
  await shot('07-job-done');
  need(/First delivery done/.test(await page.locator('.result').innerText()), 'job completes and shows its stars');
  await page.getByText('All jobs').click(); await page.waitForTimeout(400);
  need(await page.locator('.job').first().getByLabel('3 of 3 stars').count() === 1, 'stars are saved on the list');
  if (!gated) {
    for (const [name, n] of [['Terminal', '08-terminal'], ['Wrecker', '09-wrecker'], ['Sort the yard', '10-yard']]) {
      await page.locator('.job', { hasText: name }).first().click(); await page.waitForTimeout(1200);
      await move(page, 9, 3, 13, 1.5); await page.waitForTimeout(1500);
      await shot(n);
      await page.locator('.burger').click(); await page.waitForTimeout(200);
      await page.getByText('All jobs').click(); await page.waitForTimeout(400);
    }
    const land = await open(800, 360);
    await shot('11-land-menu', land);
    await land.getByText('Tutorial').click(); await land.waitForTimeout(900);
    await shot('12-land-tutorial', land);
    await land.locator('.burger').click(); await land.getByText('Main menu').click(); await land.waitForTimeout(400);
    await land.getByText('Jobs', { exact: true }).click(); await land.waitForTimeout(300);
    await shot('13-land-jobs', land);
    await land.locator('.job', { hasText: 'Weld and move' }).click(); await land.waitForTimeout(1200);
    await shot('14-land-job', land);
    const small = await open(360, 640);
    await shot('15-small-menu', small);
    await small.getByText('Tutorial').click(); await small.waitForTimeout(900);
    await shot('16-small-tutorial', small);
  }
  await browser.close();
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'NO PAGE ERRORS');
  process.exit(errors.length ? 1 : 0);
})();
