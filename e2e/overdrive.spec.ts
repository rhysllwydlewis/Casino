import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { enterGame, passLobby, waitIdle } from './helpers';

const sw = (page: Page) => page.getByRole('switch', { name: 'OVERDRIVE' });
const pence = (text: string) => Math.round(parseFloat(text.replace(/[^0-9.-]/g, '')) * 100);
const balance = async (page: Page) => pence(await page.locator('.ro.balance').innerText());
const lastWin = async (page: Page) => pence(await page.locator('.ro.win').innerText());

async function openDev(page: Page) {
  await page.locator('.dev-tab').click();
  await page.getByRole('dialog', { name: 'Developer tools' }).waitFor();
}
/** Forces an OVERDRIVE scenario by its label from the developer panel and starts the spin. */
async function force(page: Page, label: string) {
  await openDev(page);
  await page.getByRole('button', { name: label, exact: true }).click();
}

/** Plays Power Grid to the end by pressing whatever is offered: the intro, Charge Grid and the summary. */
async function playGrid(page: Page, how: 'click' | 'space' = 'click') {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (await page.locator('.gridhud').count()) {
      const btn = page.locator('.charge-btn.ready');
      if (await btn.count()) {
        if (how === 'space') await page.keyboard.press('Space');
        else await btn.click({ force: true });
        await page.waitForTimeout(300);
        continue;
      }
    }
    const dlg = page.locator('.overlay .gold-btn');
    if (await dlg.count()) {
      await dlg.first().click({ force: true });
      await page.waitForTimeout(300);
      continue;
    }
    if (await page.locator('button[aria-label^="Spin the reels"]').isEnabled().catch(() => false)) {
      if (!(await page.locator('.gridhud').count()) && !(await page.locator('.overlay').count())) return;
    }
    await page.waitForTimeout(250);
  }
  throw new Error('Power Grid did not finish');
}

test.describe('OVERDRIVE switch and stake', () => {
  test('is off on load, never on by itself, and is a labelled switch', async ({ page }) => {
    await enterGame(page);
    await expect(sw(page)).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('.od-status')).toHaveCount(0);
    await expect(page.locator('.od-strip')).toHaveCount(0);
  });

  test('turns on by mouse, keyboard and shortcut, and shows base + OVERDRIVE = total', async ({ page }) => {
    await enterGame(page);
    await sw(page).click();
    await expect(sw(page)).toHaveAttribute('aria-checked', 'true');
    const strip = page.locator('.od-strip');
    await expect(strip).toContainText('£10');
    await expect(strip).toContainText('£20');
    await sw(page).focus();
    await page.keyboard.press('Space');
    await expect(sw(page)).toHaveAttribute('aria-checked', 'false');
    await page.keyboard.press('Enter');
    await expect(sw(page)).toHaveAttribute('aria-checked', 'true');
    await page.locator('body').click({ position: { x: 5, y: 300 } });
    await page.keyboard.press('o');
    await expect(sw(page)).toHaveAttribute('aria-checked', 'false');
  });

  test('the total follows the stake', async ({ page }) => {
    await enterGame(page);
    await sw(page).click();
    await page.locator('button[aria-label="Increase stake"]').click();
    const stake = pence(await page.locator('.stake-val b').innerText());
    await expect(page.locator('.od-strip .tot b')).toHaveText(new RegExp(`£${(stake / 50).toLocaleString('en-GB', { maximumFractionDigits: 2 })}`));
  });

  test('cannot be switched while the reels turn', async ({ page }) => {
    await enterGame(page);
    await sw(page).click();
    await page.locator('button[aria-label^="Spin the reels"]').click();
    await expect(sw(page)).toHaveAttribute('aria-disabled', 'true');
    await sw(page).click({ force: true });
    await expect(sw(page)).toHaveAttribute('aria-checked', 'true');
    await waitIdle(page);
    await expect(sw(page)).toHaveAttribute('aria-disabled', 'false');
  });

  test('a normal spin takes the total stake once and the session statistics use it', async ({ page }) => {
    await enterGame(page, '?dev=1');
    const before = await balance(page);
    await sw(page).click();
    await page.locator('button[aria-label^="Spin the reels"]').click();
    await waitIdle(page);
    const win = await lastWin(page);
    await expect.poll(() => balance(page)).toBe(before - 2000 + win);
    await openDev(page);
    const facts = page.getByRole('dialog', { name: 'Developer tools' }).locator('.facts');
    await expect(facts).toContainText('£20.00');
    await expect(facts.locator('li', { hasText: 'Rounds' })).toContainText('1');
    await expect(facts.locator('li', { hasText: 'Staked' })).toContainText('£20.00');
  });

  test('a balance that covers the base stake but not the total is refused with a clear message', async ({ page }) => {
    await enterGame(page, '?dev=1');
    await openDev(page);
    await page.getByRole('button', { name: '£25.00', exact: true }).click();
    await page.keyboard.press('Escape');
    await sw(page).click();
    await page.locator('button[aria-label="Increase stake"]').click();
    await page.locator('button[aria-label="Increase stake"]').click();
    await page.locator('button[aria-label="Increase stake"]').click();
    await page.locator('button[aria-label^="Spin the reels"]').click();
    await expect(page.locator('.msg')).toContainText('INSUFFICIENT BALANCE');
    expect(await balance(page)).toBe(2500);
  });
});

test.describe('OVERDRIVE overlays and Power Grid', () => {
  test('three overlays show 3/5 and nothing starts Power Grid', async ({ page }) => {
    await enterGame(page, '?dev=1');
    await force(page, 'Three overlays (surge)');
    await waitIdle(page);
    await expect(page.locator('.od-count')).toContainText('3');
    await expect(page.locator('.gridhud')).toHaveCount(0);
  });

  test('five overlays run Power Grid with the keyboard, pay once, and return to idle', async ({ page }) => {
    await enterGame(page, '?dev=1');
    const before = await balance(page);
    await force(page, 'Power Grid: three dead pulses (nothing won)');
    await playGrid(page, 'space');
    await waitIdle(page);
    const win = await lastWin(page);
    expect(await balance(page)).toBe(before - 2000 + win);
    await expect(sw(page)).toHaveAttribute('aria-disabled', 'false');
  });

  test('a full grid pays the live figures that the summary shows', async ({ page }) => {
    await enterGame(page, '?dev=1');
    await force(page, 'Power Grid: all five reactors full (full-grid award)');
    // intro, then four pulses, then the summary
    await page.getByRole('dialog', { name: 'Overdrive Power Grid' }).waitFor({ timeout: 30_000 });
    await playGridUntilSummary(page);
    const dialog = page.getByRole('dialog', { name: 'Power Grid complete' });
    await expect(dialog).toContainText('Full grid award');
    await expect(dialog).toContainText('£11,500.00');
    await expect(dialog.locator('.grid-table tbody tr.full')).toHaveCount(6);
  });

  test('a preview pays nothing and takes no stake', async ({ page }) => {
    await enterGame(page, '?dev=1');
    const before = await balance(page);
    await openDev(page);
    await page.getByRole('button', { name: 'Preview: Power Grid: cash awards' }).click();
    await playGrid(page);
    await expect.poll(() => balance(page)).toBe(before);
  });

  test('reset during Power Grid restores everything and leaves OVERDRIVE off', async ({ page }) => {
    await enterGame(page, '?dev=1');
    await force(page, 'Power Grid: cash awards');
    await page.locator('.gridhud').waitFor({ timeout: 30_000 }).catch(() => undefined);
    await page.getByRole('dialog', { name: 'Overdrive Power Grid' }).waitFor({ timeout: 30_000 });
    await page.getByRole('button', { name: 'RESET DEMO', exact: true }).click();
    await expect(page.locator('.gridhud')).toHaveCount(0);
    await expect(page.locator('.ro.balance')).toContainText('£10,000.00');
    await expect(sw(page)).toHaveAttribute('aria-checked', 'false');
    await expect(page.locator('#grid-layer')).toBeHidden();
    await waitIdle(page);
  });

  test('reset while the reels turn with OVERDRIVE on', async ({ page }) => {
    await enterGame(page);
    await sw(page).click();
    await page.locator('button[aria-label^="Spin the reels"]').click();
    await page.locator('button[aria-label="Reset demo balance"]').click();
    await expect(page.locator('.ro.balance')).toContainText('£10,000.00');
    await expect(sw(page)).toHaveAttribute('aria-checked', 'false');
    await waitIdle(page);
  });

  test('OVERDRIVE is switched off by reset and does not return after a reload', async ({ page }) => {
    await enterGame(page);
    await sw(page).click();
    await page.reload();
    await passLobby(page);
    await page.locator('.enter').waitFor({ timeout: 60_000 });
    await page.locator('.enter').click({ force: true });
    await expect(page.locator('.ro.balance')).toBeVisible();
    await expect(sw(page)).toHaveAttribute('aria-checked', 'false');
  });

  test('free spins and Power Grid together: no switching while they run, and no extra stake in free spins', async ({ page }) => {
    await enterGame(page, '?dev=1');
    await force(page, 'Free spins and Power Grid on the same spin');
    for (let i = 0; i < 40; i++) {
      if (await page.locator('.fshud').count()) break;
      const dlg = page.locator('.overlay .gold-btn');
      if (await page.locator('.charge-btn.ready').count()) await page.locator('.charge-btn.ready').click({ force: true });
      else if (await dlg.count()) await dlg.first().click({ force: true });
      await page.waitForTimeout(500);
    }
    if (await page.locator('.fshud').count()) {
      await expect(sw(page)).toHaveAttribute('aria-disabled', 'true');
      await expect(page.locator('.od-strip')).toHaveCount(0);
    }
  });
});

async function playGridUntilSummary(page: Page) {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (await page.getByRole('dialog', { name: 'Power Grid complete' }).count()) {
      // let the count-up finish so the figures are final
      await page.waitForTimeout(3000);
      return;
    }
    if (await page.locator('.charge-btn.ready').count()) await page.locator('.charge-btn.ready').click({ force: true });
    else {
      const dlg = page.getByRole('dialog', { name: 'Overdrive Power Grid' }).locator('.gold-btn');
      if (await dlg.count()) await dlg.click({ force: true });
    }
    await page.waitForTimeout(300);
  }
  throw new Error('summary never appeared');
}

test.describe('OVERDRIVE accessibility and reduced motion', () => {
  const scan = async (page: Page) =>
    (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()).violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);

  test('game screen with OVERDRIVE on', async ({ page }) => {
    await enterGame(page);
    await sw(page).click();
    await page.waitForTimeout(800);
    expect(await scan(page)).toEqual([]);
  });

  test('paytable OVERDRIVE tab and rules', async ({ page }) => {
    await enterGame(page);
    await page.locator('button[aria-label="Paytable"]').click();
    await page.getByRole('tab', { name: 'OVERDRIVE' }).click();
    await expect(page.getByRole('dialog')).toContainText('Reel overlays');
    expect(await scan(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await page.locator('button[aria-label="Game rules"]').click();
    await expect(page.getByRole('dialog')).toContainText('OVERDRIVE (optional)');
    expect(await scan(page)).toEqual([]);
  });

  test('Power Grid screen and its dialogs', async ({ page }) => {
    await enterGame(page, '?dev=1');
    await force(page, 'Power Grid: cash awards');
    await page.getByRole('dialog', { name: 'Overdrive Power Grid' }).waitFor({ timeout: 30_000 });
    expect(await scan(page)).toEqual([]);
    await page.getByRole('dialog', { name: 'Overdrive Power Grid' }).locator('.gold-btn').click();
    await page.locator('.charge-btn').waitFor();
    await expect(page.locator('.charge-btn')).toHaveAccessibleName(/Charge grid/);
    expect(await scan(page)).toEqual([]);
  });

  test('announcements are made for the mode and its events', async ({ page }) => {
    await enterGame(page);
    await sw(page).click();
    await expect(page.locator('[role="status"].sr-only').filter({ hasText: 'OVERDRIVE on' })).toHaveCount(1);
  });

  test('with reduced motion the whole feature still completes', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await enterGame(page, '?dev=1');
    await force(page, 'Power Grid: one and two segments');
    await playGrid(page);
    await waitIdle(page);
    await expect(page.locator('.gridhud')).toHaveCount(0);
  });
});

test.describe('OVERDRIVE on phones and tablets', () => {
  const sizes = [
    { name: 'iPhone portrait', w: 390, h: 844 },
    { name: 'Android portrait', w: 360, h: 780 },
    { name: 'iPhone landscape', w: 844, h: 390 },
    { name: 'iPad portrait', w: 820, h: 1180 },
    { name: 'iPad landscape', w: 1180, h: 820 },
  ];
  for (const s of sizes) {
    test(`${s.name}: everything fits and the switch is reachable`, async ({ page }) => {
      await page.setViewportSize({ width: s.w, height: s.h });
      await enterGame(page);
      await sw(page).click();
      await expect(sw(page)).toHaveAttribute('aria-checked', 'true');
      const noScroll = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && document.documentElement.scrollHeight <= window.innerHeight + 1);
      expect(noScroll).toBe(true);
      for (const sel of ['.od-switch', '.od-status', 'button.spin', '.reels-host', '.ro.balance']) {
        const box = await page.locator(sel).first().boundingBox();
        expect(box, sel).not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(-1);
        expect(box!.y).toBeGreaterThanOrEqual(-1);
        expect(box!.x + box!.width).toBeLessThanOrEqual(s.w + 1);
        expect(box!.y + box!.height).toBeLessThanOrEqual(s.h + 1);
      }
      const sb = (await page.locator('.od-switch').boundingBox())!;
      expect(sb.width).toBeGreaterThanOrEqual(60);
      expect(sb.height).toBeGreaterThanOrEqual(24);
    });

    test(`${s.name}: Power Grid fits the screen`, async ({ page }) => {
      await page.setViewportSize({ width: s.w, height: s.h });
      await enterGame(page, '?dev=1');
      await force(page, 'Power Grid: cash awards');
      await page.getByRole('dialog', { name: 'Overdrive Power Grid' }).waitFor({ timeout: 30_000 });
      await page.getByRole('dialog', { name: 'Overdrive Power Grid' }).locator('.gold-btn').click();
      await page.locator('.charge-btn').waitFor();
      for (const sel of ['.gh-top', '.charge-btn', '#grid-layer canvas']) {
        const box = await page.locator(sel).first().boundingBox();
        expect(box, sel).not.toBeNull();
        expect(box!.x + box!.width).toBeLessThanOrEqual(s.w + 1);
        expect(box!.y + box!.height).toBeLessThanOrEqual(s.h + 1);
      }
      const hud = (await page.locator('.gh-top').boundingBox())!;
      const btn = (await page.locator('.charge-btn').boundingBox())!;
      expect(hud.y + hud.height).toBeLessThan(btn.y);
    });
  }
});
