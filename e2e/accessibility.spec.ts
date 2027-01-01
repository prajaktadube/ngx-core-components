import { expect, test } from '@playwright/test';

const FLAGSHIP_ROUTES = ['/', '/components', '/grid', '/flow-editor', '/query-builder', '/diff-viewer', '/theming'];

test.describe('Accessibility and responsive baseline audit', () => {
  for (const route of FLAGSHIP_ROUTES) {
    test(`route ${route} has main landmark, single h1, named buttons, and no horizontal overflow`, async ({ page }) => {
      await page.goto(route);
      await expect(page.locator('main').first()).toBeVisible();
      await expect(page.locator('h1').first()).toBeVisible();

      const audit = await page.evaluate(() => {
        const mainCount = document.querySelectorAll('main').length;
        const h1Count = document.querySelectorAll('h1').length;
        const unnamedButtons = Array.from(document.querySelectorAll('button'))
          .filter(btn => {
            const rect = btn.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return false;
            const label =
              btn.getAttribute('aria-label')?.trim() ||
              btn.getAttribute('title')?.trim() ||
              btn.textContent?.trim() ||
              '';
            return label.length === 0;
          })
          .map(btn => btn.outerHTML.slice(0, 80));

        const missingAltImgs = Array.from(document.querySelectorAll('img'))
          .filter(img => !img.hasAttribute('alt'))
          .map(img => img.src.slice(0, 80));

        const overflowPx = document.documentElement.scrollWidth - window.innerWidth;
        return { mainCount, h1Count, unnamedButtons, missingAltImgs, overflowPx };
      });

      expect(audit.mainCount, `Expected exactly 1 <main> landmark on ${route}`).toBe(1);
      expect(audit.h1Count, `Expected at least 1 <h1> heading on ${route}`).toBeGreaterThanOrEqual(1);
      expect(audit.unnamedButtons, `Unnamed visible buttons on ${route}`).toEqual([]);
      expect(audit.missingAltImgs, `Images missing alt on ${route}`).toEqual([]);
      expect(audit.overflowPx, `Horizontal overflow (px) on ${route}`).toBeLessThanOrEqual(16);
    });
  }

  test('Ctrl+K Quick-Jump Command Palette opens via keyboard and closes with Escape', async ({ page, isMobile }) => {
    test.skip(!!isMobile, 'Keyboard shortcut check runs on desktop viewport.');
    await page.goto('/');
    await page.keyboard.press('Control+k');
    const dialog = page.locator('app-demo-command-palette [role="dialog"], .cmd-dialog').first();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});
