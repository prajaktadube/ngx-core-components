import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const libPkg = JSON.parse(await readFile(join(root, 'projects/ngx-core-components/package.json'), 'utf8'));

const components = [];
for (const [name, version] of Object.entries(libPkg.dependencies ?? {})) {
  components.push({
    type: 'library',
    name,
    version: String(version),
    purl: `pkg:npm/${encodeURIComponent(name)}@${String(version).replace(/^[\^~]/, '')}`,
    scope: 'required',
  });
}
for (const [name, version] of Object.entries(libPkg.peerDependencies ?? {})) {
  components.push({
    type: 'library',
    name,
    version: String(version),
    scope: 'optional',
  });
}

const sbom = {
  bomFormat: 'CycloneDX',
  specVersion: '1.5',
  serialNumber: `urn:uuid:00000000-0000-4000-8000-${String(Date.now()).padStart(12, '0').slice(-12)}`,
  version: 1,
  metadata: {
    timestamp: new Date().toISOString(),
    component: {
      type: 'library',
      name: libPkg.name,
      version: libPkg.version,
      licenses: [{ license: { id: libPkg.license } }],
    },
  },
  components,
};

const outDir = join(root, 'dist/sbom');
await mkdir(outDir, { recursive: true });
const outPath = join(outDir, 'ngx-core-components.cdx.json');
await writeFile(outPath, `${JSON.stringify(sbom, null, 2)}\n`, 'utf8');
console.log(`Generated CycloneDX 1.5 SBOM (${components.length} dependencies/peers) at ${outPath}`);
