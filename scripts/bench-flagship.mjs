import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { platform, cpus, arch, totalmem } from 'node:os';

const server = spawn(process.execPath, ['e2e/serve-demo.mjs'], { stdio: 'pipe' });
const baseUrl = 'http://127.0.0.1:4205';

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(baseUrl);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise(r => setTimeout(r, 200));
  }
  throw new Error('Demo server did not start on port 4205.');
}

async function measureRoute(page, route, readySelector, extraAction) {
  const t0 = performance.now();
  await page.goto(`${baseUrl}${route}`, { waitUntil: 'networkidle' });
  await page.waitForSelector(readySelector, { timeout: 15000 });
  const navMs = Math.round(performance.now() - t0);

  let actionMs = null;
  if (extraAction) {
    const a0 = performance.now();
    await extraAction(page);
    actionMs = Math.round(performance.now() - a0);
  }

  const domStats = await page.evaluate(() => ({
    domNodes: document.querySelectorAll('*').length,
    jsHeapMb: performance.memory ? +(performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1) : null,
  }));

  return { route, navMs, actionMs, ...domStats };
}

try {
  await waitForServer();
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const results = [];
  results.push(await measureRoute(page, '/grid', 'ngx-data-grid'));
  results.push(
    await measureRoute(page, '/flow-editor', 'ngx-flow-editor', async p => {
      await p.getByRole('tab', { name: /Scale \(120 Nodes\)/i }).click();
      await p.waitForSelector('ngx-flow-editor .flow-node');
    })
  );
  results.push(
    await measureRoute(page, '/diff-viewer', 'ngx-diff-viewer', async p => {
      await p.locator('app-demo-playground label', { hasText: 'Layout' }).locator('select').selectOption('unified');
    })
  );
  results.push(await measureRoute(page, '/query-builder', 'ngx-query-builder'));

  console.log(
    JSON.stringify(
      {
        capturedAt: new Date().toISOString(),
        environment: {
          os: `${platform()} ${arch()}`,
          cpu: cpus()[0]?.model ?? 'unknown',
          cores: cpus().length,
          ramGb: Math.round(totalmem() / 1024 ** 3),
          node: process.version,
          browser: `Chromium ${browser.version()}`,
          viewport: '1440x900',
        },
        results,
      },
      null,
      2
    )
  );

  await browser.close();
} finally {
  server.kill();
}
