// Regenerates docs/screenshots from a running build.
//   npm run build && npm run preview -- --port 4173 &
//   SHOT_URL=http://127.0.0.1:4173 CHROMIUM_PATH=/path/to/chrome node scripts/screenshots.mjs
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const URL_ = process.env.SHOT_URL || 'http://127.0.0.1:4173';
const OUT = new URL('../docs/screenshots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});

async function open(viewport, mobile = false, query = '?dev=1') {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile });
  const page = await ctx.newPage();
  await page.goto(URL_ + '/' + query);
  await page.waitForSelector('.lobby-play', { timeout: 60000 });
  await page.click('.lobby-play', { force: true });
  await page.waitForSelector('.enter', { timeout: 60000 });
  await page.click('.enter', { force: true });
  await page.waitForTimeout(2500);
  return page;
}

async function force(page, label) {
  await page.click('.dev-tab', { force: true });
  await page.waitForTimeout(300);
  await page.click(`.dev-btn:text-is("${label}")`, { force: true });
}

/** Click through a bonus until the page text matches, then wait a beat and shoot. */
async function until(page, re, ms = 150000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (re.test(await page.evaluate(() => document.body.innerText))) return true;
    for (const sel of ['.roll:not(:disabled)', '.chest:not(:disabled)', '.chance-card:not(:disabled)', '.overlay .gold-btn']) {
      const el = await page.$(sel);
      if (el && !re.test(await page.evaluate(() => document.body.innerText))) await el.click({ force: true, timeout: 800 }).catch(() => {});
    }
    await page.waitForTimeout(1200);
  }
  return false;
}

const only = process.env.SHOTS;
const want = (n) => !only || only.split(',').includes(n);
let p;
if (want('base')) {
  p = await open({ width: 1440, height: 900 });
  await p.screenshot({ path: OUT + '01-base-game.png' });
  await p.click('button[aria-label^="Spin the reels"]');
  await p.waitForTimeout(450);
  await p.screenshot({ path: OUT + '02-reels-spinning.png' });
  await p.waitForSelector('button[aria-label^="Spin the reels"]', { timeout: 30000 });
  await p.click('button[aria-label="Paytable"]');
  await p.waitForTimeout(800);
  await p.screenshot({ path: OUT + '05-paytable.png' });
  await p.context().close();
}

if (want('freespins')) {
  p = await open({ width: 1440, height: 900 });
  await force(p, '3 scatters: 10 free spins');
  await p.waitForSelector('.overlay .gold-btn', { timeout: 60000 });
  await p.click('.overlay .gold-btn', { force: true });
  await p.waitForTimeout(6500);
  await p.screenshot({ path: OUT + '03-free-spins.png' });
  await p.context().close();
}

if (want('tour')) {
  p = await open({ width: 1440, height: 900 });
  await force(p, 'Grand Tour (3 symbols)');
  await p.waitForSelector('.overlay .gold-btn', { timeout: 60000 });
  await p.click('.overlay .gold-btn', { force: true });
  await p.waitForSelector('.roll:not(:disabled)', { timeout: 60000 });
  await p.waitForTimeout(1500);
  await p.screenshot({ path: OUT + '04-grand-tour-board.png' });
  await p.context().close();
}

if (want('mobile')) {
  p = await open({ width: 390, height: 844 }, true, '');
  await p.waitForTimeout(800);
  await p.screenshot({ path: OUT + '06-mobile-portrait.png' });
  await p.context().close();
}

if (want('jackpot')) {
  p = await open({ width: 1440, height: 900 });
  await force(p, 'Grand jackpot (Mayfair)');
  if (await until(p, /GRAND JACKPOT!/)) {
    await p.waitForTimeout(1200);
    await p.screenshot({ path: OUT + '07-grand-jackpot.png' });
  } else console.log('Grand jackpot screen not reached; 07 left unchanged');
  await p.context().close();
}

await browser.close();
console.log('screenshots written to', OUT);
