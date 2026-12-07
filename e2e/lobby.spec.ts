import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { passLobby } from './helpers';

test.describe('casino lobby', () => {
  test('opens first, and Play is the only interactive control', async ({ page }) => {
    await page.goto('/');
    const play = page.locator('.lobby-play');
    await expect(play).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName(/MON-OPOLY/i);

    // Everything inside the lobby except the Play button must be non-interactive.
    const interactive = await page.evaluate(() => {
      const lobby = document.querySelector('.lobby')!;
      const sel = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"]), [role="button"], [role="link"], [onclick]';
      return [...lobby.querySelectorAll<HTMLElement>(sel)].map((e) => (e.className || e.tagName).trim());
    });
    expect(interactive).toEqual(['lobby-play']);

    // The game behind the lobby cannot be reached while it is open.
    await expect(page.locator('.app')).toHaveAttribute('inert', '');
  });

  test('clicking a tile does nothing; tiles say they are coming soon', async ({ page }) => {
    await page.goto('/');
    await page.locator('.lobby-play').waitFor({ timeout: 60_000 });
    const tile = page.locator('.tile').first();
    await tile.click({ force: true });
    await expect(page.locator('.lobby')).toBeVisible();
    // The title button may already exist behind the lobby once loading ends; the game must stay unreachable.
    await expect(page.locator('.app')).toHaveAttribute('inert', '');
    await expect(tile).toHaveAttribute('aria-label', /coming soon/i);
  });

  test('Play closes the lobby and leads to the title card', async ({ page }) => {
    await page.goto('/');
    await passLobby(page);
    await expect(page.locator('.app')).not.toHaveAttribute('inert', '');
    await expect(page.locator('.enter')).toBeVisible({ timeout: 60_000 });
    await expect(page.locator('.enter')).toBeFocused();
  });

  test('keyboard: Enter on the focused Play button opens the game', async ({ page }) => {
    await page.goto('/');
    const play = page.locator('.lobby-play');
    await play.waitFor({ timeout: 60_000 });
    await expect(play).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator('.lobby')).toHaveCount(0, { timeout: 10_000 });
  });

  test('says plainly that it is a demo', async ({ page }) => {
    await page.goto('/');
    await page.locator('.lobby-play').waitFor({ timeout: 60_000 });
    const text = await page.locator('.lobby').innerText();
    expect(text).toMatch(/only .*MON-OPOLY: Grand Fortune.* is playable/is);
    expect(text).toMatch(/not a real casino/i);
  });

  test('accessibility (serious and critical WCAG A and AA issues)', async ({ page }) => {
    await page.goto('/');
    await page.locator('.lobby-play').waitFor({ timeout: 60_000 });
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(
      bad.map(
        (x) =>
          `${x.id}: ${x.nodes
            .slice(0, 3)
            .map((n) => n.target.join(' '))
            .join(' | ')}`,
      ),
    ).toEqual([]);
  });

  test('reduced motion: no lobby animation runs and the page still works', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.locator('.lobby-play').waitFor({ timeout: 60_000 });
    const running = await page.evaluate(
      () =>
        document.getAnimations().filter((a) => a.playState === 'running' && (a.effect as KeyframeEffect | null)?.target?.closest('.lobby'))
          .length,
    );
    expect(running).toBe(0);
    await page.locator('.lobby-play').click();
    await expect(page.locator('.enter')).toBeVisible({ timeout: 60_000 });
  });
});
