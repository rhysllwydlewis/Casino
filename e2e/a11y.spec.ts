import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { enterGame } from './helpers';

async function scan(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  return results.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
}

const summary = (v: Awaited<ReturnType<typeof scan>>) =>
  v.map(
    (x) =>
      `${x.id}: ${x.nodes
        .slice(0, 3)
        .map((n) => n.target.join(' '))
        .join(' | ')}`,
  );

test.describe('accessibility (serious and critical WCAG A and AA issues)', () => {
  test('game screen', async ({ page }) => {
    await enterGame(page);
    expect(summary(await scan(page))).toEqual([]);
  });

  test('paytable', async ({ page }) => {
    await enterGame(page);
    await page.locator('button[aria-label="Paytable"]').click();
    await page.getByRole('dialog').waitFor();
    expect(summary(await scan(page))).toEqual([]);
  });

  test('settings', async ({ page }) => {
    await enterGame(page);
    await page.locator('button[aria-label="Sound settings"]').click();
    await page.getByRole('dialog').waitFor();
    expect(summary(await scan(page))).toEqual([]);
  });
});
