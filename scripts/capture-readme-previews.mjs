import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const outDir = join('docs', 'assets');
await mkdir(outDir, { recursive: true });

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

const shots = [
  { file: 'preview-home.png', route: '/', wait: 'h1' },
  { file: 'preview-flow-editor.png', route: '/flow-editor', wait: 'ngx-flow-editor' },
  { file: 'preview-data-grid.png', route: '/grid', wait: 'ngx-data-grid' },
  { file: 'preview-diff-viewer.png', route: '/diff-viewer', wait: 'ngx-diff-viewer' },
  { file: 'preview-query-builder.png', route: '/query-builder', wait: 'ngx-query-builder' },
];

try {
  await waitForServer();
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const shot of shots) {
    await page.goto(`${baseUrl}${shot.route}`, { waitUntil: 'networkidle' });
    await page.waitForSelector(shot.wait, { timeout: 15000 });
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(outDir, shot.file), fullPage: false });
    console.log(`Captured ${shot.file}`);
  }
  await browser.close();
} finally {
  server.kill();
}
