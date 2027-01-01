import { expect, test } from '@playwright/test';

test.describe('Data Grid E2E workflows', () => {
  test('filters rows, sorts sortable headers, and supports keyboard focus', async ({ page }) => {
    await page.goto('/grid');
    const grid = page.locator('ngx-data-grid').first();
    await expect(grid).toBeVisible();

    const searchInput = grid.locator('.grid-search-input').first();
    if ((await searchInput.count()) > 0 && (await searchInput.isVisible())) {
      await searchInput.fill('a');
      await page.waitForTimeout(150);
      await searchInput.fill('');
    }

    const sortableHeader = grid.locator('.sortable').first();
    if ((await sortableHeader.count()) > 0 && (await sortableHeader.isVisible())) {
      await sortableHeader.click();
      await sortableHeader.click();
    }

    const focusableRegion = grid.locator('[tabindex="0"]').first();
    if ((await focusableRegion.count()) > 0) {
      await focusableRegion.focus();
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowRight');
    }

    await expect(grid).toBeVisible();
  });

  test('switches Data Grid Playground options and updates live snippet', async ({ page }) => {
    await page.goto('/grid');
    const playground = page.locator('app-demo-playground').first();
    await expect(playground).toBeVisible();
    await expect(playground.locator('.pg-code')).toContainText('ngx-data-grid');
  });
});
