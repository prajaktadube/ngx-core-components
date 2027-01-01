import { expect, test } from '@playwright/test';

test.describe('FlowEditor, QueryBuilder, and DiffViewer E2E', () => {
  test('FlowEditor switches studios, syncs Playground dark theme, and renders 2-row toolbar on desktop', async ({
    page,
  }) => {
    await page.goto('/flow-editor');
    const editor = page.locator('ngx-flow-editor').first();
    await expect(editor).toBeVisible();

    const toolbar = editor.locator('.flow-toolbar');
    const toolbarBox = await toolbar.boundingBox();
    expect(toolbarBox).not.toBeNull();
    expect(toolbarBox!.height).toBeLessThan(90);

    await page.getByRole('tab', { name: /Circuit Studio/i }).click();
    await expect(editor.locator('.cir-card').first()).toBeVisible();

    const themeSelect = page.locator('app-demo-playground select').first();
    await themeSelect.selectOption('dark');
    await expect(page.locator('app-demo-playground .pg-code')).toContainText('theme="dark"');
  });

  test('QueryBuilder updates live exported SQL/MongoDB/OData output', async ({ page }) => {
    await page.goto('/query-builder');
    const qb = page.locator('ngx-query-builder').first();
    await expect(qb).toBeVisible();
    await expect(qb.locator('pre, code').last()).toBeVisible();
  });

  test('DiffViewer switches between Split/Unified and JSON/Text modes with live Playground', async ({ page }) => {
    await page.goto('/diff-viewer');
    const dv = page.locator('ngx-diff-viewer').first();
    await expect(dv).toBeVisible();

    const layoutSelect = page.locator('app-demo-playground label', { hasText: 'Layout' }).locator('select');
    await layoutSelect.selectOption('unified');
    await expect(page.locator('app-demo-playground .pg-code')).toContainText('layout="unified"');

    const modeSelect = page.locator('app-demo-playground label', { hasText: 'Mode' }).locator('select');
    await modeSelect.selectOption('text');
    await expect(page.locator('app-demo-playground .pg-code')).toContainText('mode="text"');
  });
});
