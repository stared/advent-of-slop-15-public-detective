import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const errors = [];
const server = process.env.BASE ? null : await preview({ preview: { host: '127.0.0.1', port: 0 } });
const url = process.env.BASE ?? server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
async function start(options = {}) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, ...options });
  page.setDefaultTimeout(7500);
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.goto(url);
  await page.waitForSelector('canvas[data-ready]');
  await page.waitForTimeout(300);
  return page;
}
async function desktop(early) {
  const p = await start({ reducedMotion: early ? 'reduce' : 'no-preference' });
  const hit = async (x, y) => {
    await p.mouse.click(x, y);
    await p.waitForTimeout(200);
  };
  const turn = async (x, y, dx, dy) => {
    x = 600 + dx / 2;
    y = 315 + dy / 2;
    dx = -dx;
    dy = -dy;
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.mouse.move(x + dx, y + dy, { steps: 10 });
    await p.mouse.up();
    await p.waitForTimeout(260);
  };
  const close = () => p.keyboard.press('Escape');
  const click = (s) => p.locator(s).click();
  const check = async (s, pattern) => assert.match(await p.locator(s).innerText(), pattern);
  if (early) {
    await hit(236, 375);
    await p.waitForSelector('.controller[open][aria-label*="Cisowianka"]');
    assert.equal(await p.locator('.take').isVisible(), false);
    await close();
    for (const [x, y, title, citation] of [
      [164, 411, 'A warmer world', 'WMO'],
      [356, 447, 'In a litre of water', 'Qian'],
    ]) {
      await hit(x, y);
      assert.ok((await p.locator('article .figure').getAttribute('alt')).startsWith(title));
      await p.keyboard.press('r');
      await check('article a', new RegExp(citation));
      await close();
    }
    for (const [x, y, result, source] of [
      [738, 246, /Practice .*48%.*Exam −17%/, 'PMC12232635'],
      [473, 167, /1975 .*2.8/, 'PMC6042097'],
      [549, 169, /2022 model 70%/, 'worldbank.org'],
      [746, 170, /Mean gain 2.93/, '24979188'],
      [482, 317, /GPT Tutor .*127%/, 'PMC12232635'],
      [554, 305, /2024 2.25/, 'un.org'],
      [630, 319, /2024 .*1.55/, 'wmo.int'],
      [720, 315, /Reading ≈ 10/, '10.1787'],
    ]) {
      await hit(x, y);
      assert.match(await p.locator('article .figure').getAttribute('alt'), result);
      await p.keyboard.press('r');
      assert.ok((await p.locator('article a').getAttribute('href')).includes(source));
      await close();
    }
    await turn(900, 310, 144, -10);
    await hit(570, 350);
    await p.waitForSelector('.folder .cover.current');
    await click('.inspection[open] .turn');
    await check('.sleeve.current .recto h1', /Reading at age ten/);
    await p.keyboard.press('ArrowRight');
    await check('.sleeve.current .recto h1', /PISA at fifteen/);
    await p.keyboard.press('ArrowRight');
    await check('.sleeve.current .recto h1', /next sitting/);
    assert.ok(await p.locator('.inspection[open]:focus-within').count());
    await p.keyboard.press('ArrowLeft');
    await check('.sleeve.current .recto h1', /PISA at fifteen/);
    await close();
    await hit(620, 291);
    await p.waitForSelector('.binding.vol2');
    assert.equal(await p.locator('article.research, article.december').count(), 0);
    await p.keyboard.press('r');
    await p.waitForSelector('.binding.open');
    await close();
    await turn(900, 310, -144, 10);
    await hit(472, 243);
    await p.waitForSelector('article .print.class');
    await p.keyboard.press('ArrowRight');
    await check('article .reverse', /September 1999/);
    assert.equal(await p.locator('article button').count(), 0);
    await close();
    await hit(815, 445);
    assert.match(await p.locator('article .figure').getAttribute('alt'), /Maths with GPT-4/);
    await close();
    await hit(704, 380);
    await check('.connect', /drawer/);
    await click('.connect');
    await hit(455, 448);
    await click('.connect');
    await click('.wake');
    await check('.lockscreen', /No service/);
    await click('.connect');
    await p.waitForSelector('.hardware .dark');
    await close();
    await hit(573, 452);
    await check('article', /crossed-out bits/);
    await close();
    await turn(800, 300, -474, 38);
    await hit(600, 315);
    await close();
    await hit(600, 315);
    await click('.take');
    await p.waitForSelector('.controller', { state: 'hidden' });
    await p.waitForTimeout(250);
    await turn(300, 338, 474, -38);
  } else {
    await hit(630, 210);
    await p.waitForSelector('article .month');
    assert.match(await p.locator('.month').getAttribute('alt'), /Whose mark/);
    assert.ok(await p.locator('.inspection[open] .turn').isHidden());
    await close();
    await p.keyboard.press('h');
    await check('.instructions', /turn over/);
    await p.keyboard.press('h');
  }
  await hit(870, 511);
  await p.waitForTimeout(450);
  await hit(900, 530);
  await click('.controller .turn');
  await click('.take');
  await p.waitForSelector('.controller', { state: 'hidden' });
  await p.waitForTimeout(250);
  if (!early) {
    await p.waitForTimeout(2100);
    await turn(887, 375, -651, -160);
    await hit(574, 318);
    await click('.take');
    await p.waitForSelector('.controller', { state: 'hidden' });
    await p.waitForTimeout(250);
    await p.waitForTimeout(3500);
    await turn(181, 314, 674, -117);
  }
  await hit(...(early ? [704, 380] : [610, 346]));
  await check('.electronics[open] .connect', /Connect charger/);
  await click('.connect');
  await click('.mount');
  assert.equal(await p.locator('.draft details').count(), 17);
  await click('.draft details:first-of-type summary');
  await check('.draft details[open]', /Flynn/);
  await close();
  if (!early) {
    await hit(568, 400);
    await close();
  }
  await hit(...(early ? [630, 210] : [557, 228]));
  await p.waitForSelector('article .month');
  await close();
  await hit(...(early ? [815, 445] : [707, 375]));
  await click('.inspection[open] .turn');
  await p.waitForSelector('.in-motion', { state: 'detached' });
  await check('article p', /17% below/);
  await check('article a', /Bastani/);
  await p.close();
  console.log(
    early
      ? 'Independent paper and device inspections passed'
      : 'Walking, reading list and repeat inspection passed',
  );
}
async function mobile() {
  const p = await start({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  });
  await p.locator('.scan').tap();
  await p.waitForSelector('.scan[aria-pressed=true]');
  await p.touchscreen.tap(216, 335);
  await p.waitForSelector('article[data-paper=calendar]');
  await p.locator('#close').tap();
  await p.touchscreen.tap(171, 560);
  await p.waitForSelector('article[data-paper=book]');
  await p.locator('#close').tap();
  await p.locator('.help').tap();
  assert.match(await p.locator('.instructions').innerText(), /swipe/);
  await p.locator('.help').tap();
  const tap = (x, y) => p.touchscreen.tap(x, y);
  const act = (s) => p.locator(s).tap();
  const c = await p.context().newCDPSession(p);
  // Several swipes are needed for a half turn in portrait orientation.
  async function drag(dx, dy) {
    dx = -dx;
    dy = -dy;
    const n = Math.max(Math.ceil(Math.abs(dx) / 260), 1);
    for (let i = 0; i < n; i++) {
      const x = 195 - dx / n / 2,
        y = 422 - dy / n / 2;
      await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let j = 1; j <= 6; j++)
        await c.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: x + ((dx / n) * j) / 6, y: y + ((dy / n) * j) / 6 }],
        });
      await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await p.waitForTimeout(260);
  }
  await drag(110, 62);
  await tap(195, 425);
  await p.waitForTimeout(600);
  await tap(205, 450);
  await act('.take');
  await drag(-584, -24);
  await tap(196, 420);
  await act('.take');
  await drag(474, -38);
  await tap(295, 484);
  await act('.connect');
  await act('.mount');
  await act('.electronics .leave');
  await tap(216, 335);
  assert.match(await p.locator('.month').getAttribute('alt'), /Whose mark/);
  assert.ok(await p.locator('.inspection[open] .turn').isHidden());
  await act('#close');
  await drag(110, 62);
  await tap(136, 393);
  await act('.inspection[open] .turn');
  assert.match(await p.locator('article p').innerText(), /17% below/);
  await act('#close');
  await drag(34, -72);
  await tap(171, 476);
  await p.waitForSelector('.folder');
  await tap(200, 395);
  await tap(260, 487);
  assert.match(await p.locator('.current .recto h1').innerText(), /PISA at fifteen/);
  await drag(-170, 0);
  assert.match(await p.locator('.current .recto h1').innerText(), /Reading at age ten/);
  await p.close();
  console.log('Touch exploration, calendar, study and reverse sleeve swipe passed');
}
async function camera() {
  const page = await start();
  // Start each turn slowly. Discarding the movements before the drag
  // threshold would add enough drift to miss the switch after three turns.
  for (const distance of [191, 280, 279]) {
    await page.mouse.move(250, 315);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(250 + i, 315);
    await page.mouse.move(250 + distance, 315, { steps: 10 });
    await page.mouse.up();
  }
  await page.waitForFunction(() => document.querySelector('.hint').textContent === 'Turn room lights off');
  await page.keyboard.press('e');
  await page.waitForFunction(() => document.querySelector('.hint').textContent === 'Turn room lights on');
  await page.keyboard.press('f');
  assert.equal(await page.locator('.light').getAttribute('aria-pressed'), 'true');
  await page.mouse.click(100, 480);
  await page.waitForSelector('.view.aiming');
  await page.mouse.move(220, 480, { steps: 10 });
  await page.waitForFunction(() => !document.querySelector('.hint').textContent.includes('room lights'));
  await page.evaluate(() => document.exitPointerLock());
  await page.waitForSelector('.view:not(.aiming)');
  await page.close();
  console.log('Slow turns, keyboard use and inspection light passed');
}
try {
  await camera();
  await desktop(true);
  await mobile();
  await desktop(false);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}
