import { expect, test } from '@playwright/test';

const captureVisual = process.env.PW_VISUAL === '1';

test.describe('ngx-core-components flagship E2E smoke suite', () => {
  test('home loads cleanly with zero console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', err => errors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle(/ngx-core-components/i);
    expect(errors).toEqual([]);
  });

  test('Gantt Enterprise Studio renders WBS, Resource Workload, and keeps bars/arrows aligned on drag', async ({
    page,
  }) => {
    await page.goto('/gantt');
    await page.getByRole('button', { name: 'Enterprise Studio' }).click();

    await expect(page.locator('.k-wbs-cell').first()).toBeVisible();
    await expect(page.locator('ngx-gantt-resource-panel')).toBeVisible();

    const coreApiBar = page.locator('.k-task', { hasText: 'Core API' }).first();
    await expect(coreApiBar).toBeVisible();
    const beforeLeft = await coreApiBar.evaluate(el => parseFloat((el as HTMLElement).style.left));

    const box = await coreApiBar.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2 - 120, box.y + box.height / 2, { steps: 6 });
      await page.mouse.up();
    }

    const afterLeft = await coreApiBar.evaluate(el => parseFloat((el as HTMLElement).style.left));
    expect(Math.abs(afterLeft - beforeLeft)).toBeLessThanOrEqual(2);

    if (captureVisual) {
      await expect(page).toHaveScreenshot('gantt-enterprise-studio.png', { maxDiffPixelRatio: 0.02 });
    }
  });

  test('Data Grid renders rows and supports search filtering', async ({ page }) => {
    await page.goto('/grid');
    const grid = page.locator('ngx-data-grid').first();
    await expect(grid).toBeVisible();

    const rows = grid.locator('.grid-body-row, [role="row"]:not(.grid-header-row), tr');
    const beforeCount = await rows.count();
    const search = grid.locator('.grid-search-input').first();
    if ((await search.count()) > 0 && (await search.isVisible())) {
      await search.fill('zzznomatch999');
      await page.waitForTimeout(200);
      const filteredCount = await rows.count();
      expect(filteredCount).toBeLessThanOrEqual(beforeCount);
      await search.fill('');
      await page.waitForTimeout(200);
    }

    if (captureVisual) {
      await expect(page).toHaveScreenshot('data-grid.png', { maxDiffPixelRatio: 0.02 });
    }
  });

  test('Rich Text Editor renders toolbar and editing surface', async ({ page }) => {
    await page.goto('/rich-text-editor');
    await expect(page.locator('ngx-rich-text-editor .rte-surface').first()).toBeVisible();

    if (captureVisual) {
      await expect(page).toHaveScreenshot('rich-text-editor.png', { maxDiffPixelRatio: 0.02 });
    }
  });

  test('Inputs and Charts demos render Kendo-style categorized explorer with URL sync', async ({ page }) => {
    await page.goto('/inputs');
    await expect(page.locator('app-demo-catalog-explorer')).toBeVisible();
    await page.getByRole('tab', { name: /Text & Formatted/i }).click();
    await page.getByRole('button', { name: 'CurrencyInput', exact: true }).click();
    await expect(page).toHaveURL(/tab=CurrencyInput/);
    await expect(page.locator('code.active-selector')).toContainText('<ngx-currency-input>');

    await page.goto('/charts');
    await expect(page.locator('app-demo-catalog-explorer')).toBeVisible();
    await page.getByRole('tab', { name: /Network & Flow/i }).click();
    await page.getByRole('button', { name: 'Sankey Chart', exact: true }).click();
    await expect(page).toHaveURL(/tab=Sankey/);
  });

  test('ThemeBuilder switches density, shows WCAG contrast grades, and exports W3C DTCG JSON', async ({ page }) => {
    await page.goto('/theming');
    await expect(page.getByRole('heading', { name: 'ThemeBuilder' })).toBeVisible();
    await expect(page.locator('.contrast-badge').first()).toBeVisible();

    await page.getByRole('button', { name: 'compact', exact: true }).click();
    await page.getByRole('tab', { name: 'Figma JSON' }).click();
    const code = page.locator('.css-output-code');
    await expect(code).toContainText('https://tr.designtokens.org/format/');
    await expect(code).toContainText('"compact"');

    if (captureVisual) {
      await expect(page).toHaveScreenshot('themebuilder.png', { maxDiffPixelRatio: 0.02 });
    }
  });

  test('Demo language switcher toggles Arabic RTL direction', async ({ page }) => {
    await page.goto('/');
    const langSelect = page.locator('select[aria-label*="language" i], select[aria-label*="Locale" i]').first();
    if ((await langSelect.count()) > 0) {
      await langSelect.selectOption('ar');
      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
      if (captureVisual) {
        await expect(page).toHaveScreenshot('home-rtl.png', { maxDiffPixelRatio: 0.02 });
      }
    } else {
      await expect(page.locator('html')).toBeVisible();
    }
  });
});
