// Regenerates docs/screenshots/overdrive from a running production build.
//   npm run build && npm run preview -- --port 4173 &
//   SHOT_URL=http://127.0.0.1:4173 CHROMIUM_PATH=/opt/pw-browsers/chromium node scripts/overdrive-screenshots.mjs
// Real browser, software WebGL. These show layout and state. They say nothing about how anything sounds.
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const URL_ = process.env.SHOT_URL || 'http://127.0.0.1:4173';
const OUT = new URL('../docs/screenshots/overdrive/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});

async function open(viewport, { mobile = false, reduced = false } = {}) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: mobile, isMobile: mobile, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage();
  await page.goto(`${URL_}/?dev=1`);
  await page.waitForSelector('.lobby-play', { timeout: 60000 });
  await page.click('.lobby-play', { force: true });
  await page.waitForSelector('.enter', { timeout: 60000 });
  await page.click('.enter', { force: true });
  await page.waitForSelector('.ro.balance');
  await page.waitForTimeout(2000);
  return page;
}
const sw = (page) => page.getByRole('switch', { name: 'OVERDRIVE' });
const shot = async (page, name) => {
  await page.screenshot({ path: `${OUT}${name}.png` });
  console.log('saved', name);
};
async function force(page, label) {
  await page.locator('.dev-tab').click({ force: true });
  await page.getByRole('dialog', { name: 'Developer tools' }).waitFor();
  await page.getByRole('button', { name: label, exact: true }).click({ force: true });
}
async function idle(page) {
  await page.locator('button[aria-label^="Spin the reels"]').waitFor({ state: 'visible', timeout: 60000 });
  await page.waitForFunction(() => !document.querySelector('.overlay') && !document.querySelector('.gridhud'), null, { timeout: 120000 });
  await page.waitForTimeout(800);
}
async function charge(page, times) {
  for (let i = 0; i < times; i++) {
    const b = page.locator('.charge-btn.ready');
    await b.waitFor({ timeout: 30000 });
    await b.click({ force: true });
    await page.waitForTimeout(3500);
  }
}
async function startGrid(page, label) {
  await force(page, label);
  const dlg = page.getByRole('dialog', { name: 'Overdrive Power Grid' });
  await dlg.waitFor({ timeout: 60000 });
  await page.waitForTimeout(1200);
}
async function pastIntro(page) {
  await page.getByRole('dialog', { name: 'Overdrive Power Grid' }).locator('.gold-btn').click({ force: true });
  await page.waitForSelector('.gridhud', { timeout: 30000 });
  await page.waitForTimeout(1500);
}
async function toSummary(page) {
  for (let i = 0; i < 40; i++) {
    if (await page.getByRole('dialog', { name: 'Power Grid complete' }).count()) break;
    const b = page.locator('.charge-btn.ready');
    if (await b.count()) await b.click({ force: true });
    await page.waitForTimeout(1500);
  }
  await page.waitForTimeout(4000);
}

// Desktop
{
  const p = await open({ width: 1440, height: 900 });
  await shot(p, '01-off-default');
  await sw(p).click();
  await p.waitForTimeout(1500);
  await shot(p, '02-on-idle');
  await force(p, 'Three overlays (surge)');
  await p.waitForTimeout(3600);
  await shot(p, '03-overlays-while-spinning');
  await idle(p);
  await shot(p, '04-three-overlays-surge');
  await force(p, 'Four overlays (surge)');
  await idle(p);
  await shot(p, '05-four-overlays-surge');
  await p.getByRole('button', { name: 'Paytable' }).click({ force: true });
  await p.getByRole('tab', { name: 'OVERDRIVE' }).click();
  await p.waitForTimeout(600);
  await shot(p, '06-paytable-overdrive-tab');
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'Game rules' }).click({ force: true });
  await p.waitForTimeout(400);
  await p.locator('.modal-scroll').evaluate((e) => { const h = [...e.querySelectorAll('h3,h2')].find((x) => /OVERDRIVE/.test(x.textContent || '')); h?.scrollIntoView(); });
  await p.waitForTimeout(400);
  await shot(p, '07-rules-overdrive');
  await p.keyboard.press('Escape');
  await startGrid(p, 'Power Grid: cash awards');
  await shot(p, '08-grid-intro');
  await pastIntro(p);
  await shot(p, '09-grid-ready');
  await charge(p, 2);
  await shot(p, '10-grid-after-two-pulses');
  await toSummary(p);
  await shot(p, '11-grid-summary');
  await p.close();
}
// Full grid
{
  const p = await open({ width: 1440, height: 900 });
  await sw(p).click();
  await startGrid(p, 'Power Grid: all five reactors full (full-grid award)');
  await pastIntro(p);
  await charge(p, 3);
  await shot(p, '12-grid-near-full');
  await toSummary(p);
  await shot(p, '13-full-grid-summary');
  await p.close();
}
// Insufficient funds
{
  const p = await open({ width: 1440, height: 900 });
  await p.locator('.dev-tab').click({ force: true });
  await p.getByRole('button', { name: '£10.00', exact: true }).click({ force: true });
  await p.keyboard.press('Escape');
  await sw(p).click();
  await p.waitForTimeout(600);
  await p.locator('button[aria-label^="Spin the reels"]').click({ force: true });
  await p.waitForTimeout(900);
  await shot(p, '14-cannot-afford-total-stake');
  await p.close();
}
// Phones and tablets
for (const [name, w, h, mobile] of [
  ['phone-portrait-390x844', 390, 844, true],
  ['phone-small-360x780', 360, 780, true],
  ['phone-landscape-844x390', 844, 390, true],
  ['tablet-portrait-820x1180', 820, 1180, true],
  ['tablet-landscape-1180x820', 1180, 820, true],
]) {
  const p = await open({ width: w, height: h }, { mobile });
  await sw(p).tap().catch(() => sw(p).click({ force: true }));
  await p.waitForTimeout(1200);
  await shot(p, `20-${name}-on`);
  await startGrid(p, 'Power Grid: cash awards');
  await pastIntro(p);
  await charge(p, 1);
  await shot(p, `21-${name}-grid`);
  await p.close();
}
// Reduced motion
{
  const p = await open({ width: 1440, height: 900 }, { reduced: true });
  await sw(p).click();
  await p.waitForTimeout(800);
  await shot(p, '30-reduced-motion-on');
  await startGrid(p, 'Power Grid: cash awards');
  await pastIntro(p);
  await charge(p, 1);
  await shot(p, '31-reduced-motion-grid');
  await p.close();
}
await browser.close();
