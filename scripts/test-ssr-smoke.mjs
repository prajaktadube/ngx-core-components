import '@angular/compiler';
import { ApplicationRef, PLATFORM_ID, createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { access, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fesmDir = join(workspaceRoot, 'dist', 'ngx-core-components', 'fesm2022');

try {
  await access(fesmDir);
} catch {
  throw new Error(`Missing built FESM output at ${fesmDir}. Run "npm run build:lib" before "npm run ssr:check".`);
}

if (typeof window !== 'undefined' || typeof document !== 'undefined') {
  throw new Error('scripts/test-ssr-smoke.mjs must run in a server Node environment without window/document globals.');
}

const files = (await readdir(fesmDir))
  .filter(name => name.endsWith('.mjs'))
  .sort();

if (files.length === 0) {
  throw new Error('No FESM .mjs bundles found to verify SSR module evaluation.');
}

const loadedModules = new Map();
for (const file of files) {
  const fullPath = join(fesmDir, file);
  const mod = await import(pathToFileURL(fullPath).href);
  if (!mod || Object.keys(mod).length === 0) {
    throw new Error(`Bundle ${file} exported zero symbols during SSR Node evaluation.`);
  }
  loadedModules.set(file, mod);
}

// Verify SSR-safe DI creation and service instantiation under PLATFORM_ID='server'
const primary = loadedModules.get('ngx-core-components.mjs');
const dialog = loadedModules.get('ngx-core-components-dialog.mjs');
const feedback = loadedModules.get('ngx-core-components-feedback.mjs');
const ai = loadedModules.get('ngx-core-components-ai.mjs');
const grid = loadedModules.get('ngx-core-components-grid.mjs');

const rootLikeInjector = createEnvironmentInjector(
  [
    { provide: PLATFORM_ID, useValue: 'server' },
    {
      provide: ApplicationRef,
      useValue: {
        attachView: () => undefined,
        detachView: () => undefined,
      },
    },
    primary.provideNgxTheme({ theme: 'dark', density: 'compact', highContrast: true }),
    primary.provideNgxI18n({ common: { ok: 'Confirm' } }),
    primary.NgxThemeService,
    dialog.NgxOverlayService,
    dialog.DialogService,
    feedback.NotificationService,
    feedback.TourService,
    ai.NgxWebLlmService,
    grid.GridStateService,
  ],
  null
);

try {
  const theme = rootLikeInjector.get(primary.NgxThemeService);
  if (theme.resolvedTheme() !== 'dark' || theme.density() !== 'compact') {
    throw new Error('NgxThemeService did not apply server-side configuration.');
  }
  theme.setTheme('light');

  const overlay = rootLikeInjector.get(dialog.NgxOverlayService);
  const entry = overlay.register({ close: () => undefined });
  if (!overlay.isTopMost(entry.id)) {
    throw new Error('NgxOverlayService did not track SSR overlay stack entry.');
  }
  overlay.unregister(entry.id);

  rootLikeInjector.get(dialog.DialogService);
  rootLikeInjector.get(feedback.NotificationService);
  rootLikeInjector.get(feedback.TourService);
  rootLikeInjector.get(ai.NgxWebLlmService);
  const gridState = rootLikeInjector.get(grid.GridStateService);
  gridState.loadState('ssr-check-key');

  const envInj = rootLikeInjector.get(EnvironmentInjector);
  if (!envInj) {
    throw new Error('EnvironmentInjector was not resolved.');
  }
} finally {
  rootLikeInjector.destroy();
}

console.log(
  `SSR module & server-DI evaluation passed for ${loadedModules.size} FESM2022 bundle(s) with zero browser globals.`
);
