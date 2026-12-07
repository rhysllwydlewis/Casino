import { expect, type Page } from '@playwright/test';

/** Open the game, pass the title screen, and wait for the reels to be ready. */
export async function enterGame(page: Page, query = ''): Promise<void> {
  await page.goto(`/${query}`);
  const enter = page.locator('.enter');
  await enter.waitFor({ state: 'visible', timeout: 60_000 });
  await enter.click({ force: true });
  await expect(page.locator('.ro.balance')).toBeVisible({ timeout: 30_000 });
}

export const spinButton = (page: Page) =>
  page.locator('button.spin, button[aria-label*="reels"], button[aria-label="Stop autoplay"]').first();

export async function balanceText(page: Page): Promise<string> {
  return (await page.locator('.ro.balance').innerText()).replace(/\s+/g, ' ');
}

/** Wait until the reels have stopped and the round has settled. */
export async function waitIdle(page: Page): Promise<void> {
  // The button keeps its label but is disabled while a bonus plays, so require it to be enabled.
  await expect(page.locator('button[aria-label^="Spin the reels"]')).toBeEnabled({ timeout: 30_000 });
}
