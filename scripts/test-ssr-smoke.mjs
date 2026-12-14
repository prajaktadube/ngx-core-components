import '@angular/compiler';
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

let verified = 0;
for (const file of files) {
  const fullPath = join(fesmDir, file);
  const mod = await import(pathToFileURL(fullPath).href);
  if (!mod || Object.keys(mod).length === 0) {
    throw new Error(`Bundle ${file} exported zero symbols during SSR Node evaluation.`);
  }
  verified++;
}

console.log(`SSR module evaluation passed for ${verified} FESM2022 bundle(s) with zero browser globals.`);
