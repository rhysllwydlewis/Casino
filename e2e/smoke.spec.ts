import { expect, test } from '@playwright/test';
import { balanceText, enterGame, passLobby, waitIdle } from './helpers';

test.describe('base game', () => {
  test('loads and shows the starting balance', async ({ page }) => {
    await enterGame(page);
    expect(await balanceText(page)).toContain('£10,000.00');
    await expect(page.getByText('Unofficial, non-affiliated demonstration', { exact: false })).toBeVisible();
  });

  test('a spin settles and the balance is a valid amount', async ({ page }) => {
    await enterGame(page);
    await page.locator('button[aria-label^="Spin the reels"]').click();
    await waitIdle(page);
    expect(await balanceText(page)).toMatch(/£[\d,]+\.\d{2}/);
  });

  test('reset demo restores the starting balance', async ({ page }) => {
    await enterGame(page);
    await page.locator('button[aria-label^="Spin the reels"]').click();
    await waitIdle(page);
    await page.locator('button[aria-label="Reset demo balance"]').first().click();
    await expect.poll(() => balanceText(page), { timeout: 15_000 }).toContain('£10,000.00');
  });

  test('stake can be changed and is clamped to the available steps', async ({ page }) => {
    await enterGame(page);
    const dec = page.locator('button[aria-label="Decrease stake"]');
    const inc = page.locator('button[aria-label="Increase stake"]');
    for (let i = 0; i < 12; i++) if (await dec.isEnabled()) await dec.click();
    await expect(dec).toBeDisabled();
    await inc.click();
    await expect(dec).toBeEnabled();
  });
});

test.describe('autoplay', () => {
  test('the A key starts autoplay and a press stops it', async ({ page }) => {
    await enterGame(page);
    await page.keyboard.press('a');
    const stop = page.locator('button[aria-label="Stop autoplay"]');
    await expect(stop).toBeVisible({ timeout: 10_000 });
    await page.waitForTimeout(3_000);
    await stop.click();
    await expect(page.locator('button[aria-label^="Spin the reels"]')).toBeEnabled({ timeout: 30_000 });
  });

  test('holding the spin button starts autoplay', async ({ page }) => {
    await enterGame(page);
    const spin = page.locator('button[aria-label^="Spin the reels"]');
    const box = (await spin.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(900);
    await page.mouse.up();
    await expect(page.locator('button[aria-label="Stop autoplay"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('button[aria-label="Stop autoplay"]').click();
    await expect(page.locator('button[aria-label^="Spin the reels"]')).toBeEnabled({ timeout: 30_000 });
  });

  test('autoplay settings are available', async ({ page }) => {
    await enterGame(page);
    await page.locator('button[aria-label="Sound settings"]').click();
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Autoplay spins')).toBeVisible();
    await expect(dialog.getByLabel('Stop on win multiple')).toBeVisible();
    await expect(dialog.getByLabel('Autoplay loss limit')).toBeVisible();
  });
});

test.describe('information screens', () => {
  test('Escape closes settings even while a control inside has focus', async ({ page }) => {
    await enterGame(page);
    await page.locator('button[aria-label="Sound settings"]').click();
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await dialog.getByLabel('Sound effects').focus();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.locator('button[aria-label="Sound settings"]').click();
    await dialog.getByLabel('Autoplay spins').focus();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('paytable opens and closes with the keyboard', async ({ page }) => {
    await enterGame(page);
    await page.locator('button[aria-label="Paytable"]').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test.describe('dialog focus', () => {
  test('Tab stays inside the paytable and focus returns to its button on close', async ({ page }) => {
    await enterGame(page);
    const opener = page.locator('button[aria-label="Paytable"]');
    await opener.focus();
    await opener.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Paytable' });
    await expect(dialog).toBeVisible();
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    }
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });
});

test.describe('preferences and session reminder', () => {
  test('sound and autoplay choices are remembered, but the balance is not', async ({ page }) => {
    await enterGame(page);
    await page.locator('button[aria-label="Sound settings"]').click();
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    await dialog.getByLabel('Autoplay spins').selectOption('25');
    await dialog.getByLabel('Session reminder').selectOption('15');
    await dialog.getByLabel('Music', { exact: true }).uncheck();
    await page.keyboard.press('Escape');
    await page.locator('button[aria-label^="Spin the reels"]').click();
    await waitIdle(page);
    await page.reload();
    await passLobby(page);
    await page.locator('.enter').click({ force: true });
    await expect(page.locator('.ro.balance')).toBeVisible({ timeout: 30_000 });
    expect(await balanceText(page)).toContain('£10,000.00');
    await page.locator('button[aria-label="Sound settings"]').click();
    const again = page.getByRole('dialog', { name: 'Settings' });
    await expect(again.getByLabel('Autoplay spins')).toHaveValue('25');
    await expect(again.getByLabel('Session reminder')).toHaveValue('15');
    await expect(again.getByLabel('Music', { exact: true })).not.toBeChecked();
  });

  test('the session reminder appears between rounds once it is due', async ({ page }) => {
    await page.clock.install();
    await enterGame(page);
    await page.locator('button[aria-label="Sound settings"]').click();
    await page.getByRole('dialog', { name: 'Settings' }).getByLabel('Session reminder').selectOption('15');
    await page.keyboard.press('Escape');
    await page.clock.fastForward('16:00');
    const dialog = page.getByRole('dialog', { name: 'Session reminder' });
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    await expect(dialog.getByText('You have been playing for')).toBeVisible();
    await dialog.getByRole('button', { name: 'KEEP PLAYING' }).click();
    await expect(dialog).toBeHidden();
  });
});

test.describe('Grand Tour', () => {
  test('a forced Grand Tour reaches the board and offers a roll', async ({ page }) => {
    await enterGame(page, '?dev=1');
    await page.locator('.dev-tab').click({ force: true });
    await page.locator('.dev-btn', { hasText: 'Grand Tour (3 symbols)' }).click({ force: true });
    const begin = page.locator('.overlay .gold-btn');
    await expect(begin).toBeVisible({ timeout: 60_000 });
    await begin.click();
    await expect(page.locator('.tourhud')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('.roll')).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('#board-layer canvas')).toBeVisible();
  });
});
