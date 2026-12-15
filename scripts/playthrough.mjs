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
    await hit(815, 445);
    await check('article h1', /Without help/);
    await close();
    await hit(704, 380);
    await check('.connect', /drawer/);
    await click('.connect');
    await hit(455, 448);
    await click('.connect');
    await click('.wake');
    await check('.lockscreen', /No service/);
    await click('.connect');
    await check('.hardware header', /Disconnected/i);
    await close();
    await hit(573, 452);
    await check('.postcards', /Zofia/);
    await close();
    await turn(800, 300, -474, 38);
    await hit(600, 315);
    await turn(300, 338, 474, -38);
  } else {
    await hit(630, 210);
    await check('article h1', /class of 1999/);
    await close();
    await p.keyboard.press('h');
    await check('.instructions', /drawer/);
    await p.keyboard.press('h');
  }
  await hit(870, 511);
  await p.waitForTimeout(450);
  await hit(900, 530);
  if (!early) {
    await p.waitForTimeout(2100);
    await turn(887, 375, -651, -160);
    await hit(574, 318);
    await p.waitForTimeout(2700);
    await turn(181, 314, 674, -117);
  }
  await hit(...(early ? [704, 380] : [610, 346]));
  await check('.connect', /Connect charger/);
  await click('.connect');
  await click('.mount');
  assert.equal(await p.locator('.draft details').count(), 7);
  await click('.draft details:first-of-type summary');
  await check('.draft details[open]', /bowline/);
  await close();
  if (!early) {
    await hit(568, 400);
    await close();
  }
  await hit(...(early ? [630, 210] : [557, 228]));
  const cross = (id) => click('[data-id="' + id + '"]');
  await cross('04');
  await cross('06');
  await click('.mark');
  await check('.register aside', /Agnieszka/);
  await cross('06');
  await cross('16');
  await check('output', /9 pupils/);
  await click('.mark');
  await check('article h2', early ? /recall/i : /prediction/i);
  await p.locator('.forecasts button').last().click();
  await close();
  await hit(...(early ? [815, 445] : [693, 377]));
  await check('.comparison', /Above.*17% lower/);
  await click('#next');
  await click('#next');
  assert.equal(await p.locator('textarea').isEditable(), true);
  await p.locator('textarea').fill('Thread a needle.');
  await click('#next');
  assert.equal(await p.locator('textarea').isEditable(), false);
  await click('#next');
  if (early) await turn(914, 223, -666, 98);
  else await turn(330, 243, 599, 68);
  await hit(600, 300);
  if (!early) await p.waitForTimeout(2200);
  await p.keyboard.press('h');
  await check('.instructions', /in the hall/);
  await p.close();
  console.log(early ? 'Exam first with reduced motion passed' : 'Walk, collect, predict and deliver passed');
}
async function mobile() {
  const p = await start({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await p.locator('.scan').tap();
  await p.waitForSelector('.scan[aria-pressed=true]');
  await p.touchscreen.tap(216, 335);
  await p.waitForSelector('article[data-paper=calendar]');
  await p.locator('#close').tap();
  await p.touchscreen.tap(171, 560);
  await p.waitForSelector('.postcards');
  await p.locator('#close').tap();
  await p.locator('.help').tap();
  assert.match(await p.locator('.instructions').innerText(), /drawer/);
  await p.close();
  console.log('Touch controls and papers passed');
}
try {
  await desktop(true);
  await mobile();
  await desktop(false);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await server?.close();
}
