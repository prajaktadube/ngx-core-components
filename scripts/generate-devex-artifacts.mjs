import { access, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const workspaceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const libraryRoot = join(workspaceRoot, 'projects', 'ngx-core-components');
const distRoot = join(workspaceRoot, 'dist', 'ngx-core-components');
const pkg = JSON.parse(await readFile(join(libraryRoot, 'package.json'), 'utf8'));

async function walkTs(dir) {
  const results = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'schematics') continue;
      results.push(...(await walkTs(full)));
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.ts') &&
      !entry.name.endsWith('.spec.ts') &&
      !entry.name.endsWith('.stories.ts')
    ) {
      results.push(full);
    }
  }
  return results;
}

function extractTagsFromSource(source, filePath) {
  const entries = [];
  const classMatch = source.match(/export\s+class\s+([A-Za-z0-9_]+)/);
  const symbolName = classMatch?.[1] ?? '';

  const componentSelector = source.match(/@Component\s*\(\s*\{[\s\S]*?selector\s*:\s*['"`]([^'"`]+)['"`]/);
  const directiveSelector = source.match(/@Directive\s*\(\s*\{[\s\S]*?selector\s*:\s*['"`]([^'"`]+)['"`]/);
  const rawSelector = componentSelector?.[1] ?? directiveSelector?.[1];
  if (!rawSelector) return entries;

  const inputs = new Set();
  for (const m of source.matchAll(
    /^\s*(?:readonly\s+)?([a-zA-Z0-9_]+)\s*=\s*(?:input|model)(?:\.required)?(?:<[^>]*>)?\s*\(/gm
  )) {
    inputs.add(m[1]);
  }
  for (const m of source.matchAll(/@Input\([^)]*\)\s*(?:set\s+)?([a-zA-Z0-9_]+)/g)) {
    inputs.add(m[1]);
  }

  const outputs = new Set();
  for (const m of source.matchAll(/^\s*(?:readonly\s+)?([a-zA-Z0-9_]+)\s*=\s*output(?:<[^>]*>)?\s*\(/gm)) {
    outputs.add(m[1]);
  }
  for (const m of source.matchAll(/@Output\([^)]*\)\s*([a-zA-Z0-9_]+)/g)) {
    outputs.add(m[1]);
  }

  const rel = relative(libraryRoot, filePath).replaceAll('\\', '/');
  const entryPoint = rel.split('/')[0];
  const importPath = entryPoint === 'src' ? 'ngx-core-components' : `ngx-core-components/${entryPoint}`;

  for (const part of rawSelector.split(',')) {
    const clean = part.trim();
    if (!clean || clean.startsWith('[')) continue;
    entries.push({
      tagName: clean,
      symbolName,
      importPath,
      inputs: [...inputs].sort(),
      outputs: [...outputs].sort(),
    });
  }
  return entries;
}

const files = await walkTs(libraryRoot);
const elements = [];
for (const file of files) {
  const source = await readFile(file, 'utf8');
  elements.push(...extractTagsFromSource(source, file));
}
elements.sort((a, b) => a.tagName.localeCompare(b.tagName));

const vscodeCustomData = {
  version: 1.1,
  tags: elements.map(el => ({
    name: el.tagName,
    description: `${el.symbolName} (${el.importPath})`,
    attributes: [
      ...el.inputs.map(attr => ({ name: `[${attr}]`, description: `Input property "${attr}"` })),
      ...el.outputs.map(evt => ({ name: `(${evt})`, description: `Output event "${evt}"` })),
    ],
  })),
};

const webTypes = {
  $schema: 'https://raw.githubusercontent.com/JetBrains/web-types/master/schema/web-types.json',
  framework: 'angular',
  name: pkg.name,
  version: pkg.version,
  'js-types-syntax': 'typescript',
  contributions: {
    html: {
      elements: elements.map(el => ({
        name: el.tagName,
        description: `${el.symbolName} from ${el.importPath}`,
        attributes: el.inputs.map(attr => ({ name: attr })),
        js: {
          events: el.outputs.map(evt => ({ name: evt })),
        },
      })),
    },
  },
};

const grouped = new Map();
for (const el of elements) {
  const list = grouped.get(el.importPath) ?? [];
  list.push(el);
  grouped.set(el.importPath, list);
}

const llmsLines = [
  `# ${pkg.name} v${pkg.version}`,
  '',
  `> ${pkg.description}`,
  '',
  '## Install & Theme Setup',
  '- `npm install ngx-core-components`',
  '- Stylesheet: `ngx-core-components/themes/theme.css` (supports light, dark, auto, compact/spacious density, high-contrast)',
  '- Runtime helper: `provideNgxTheme({ theme: "auto", density: "comfortable" })` from `ngx-core-components`',
  '- Localization: `provideNgxLocale("en" | "es" | "fr" | "de" | "ja" | "ar")` from `ngx-core-components/i18n/locales`',
  '- Custom Form Fields: `provideNgxFormFields({ type, label, component })` from `ngx-core-components/inputs`',
  '',
  '## Standalone Component Selectors by Entry Point',
  '',
];

for (const [entryPath, list] of [...grouped.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  llmsLines.push(`### ${entryPath}`);
  for (const el of list) {
    const ins = el.inputs.slice(0, 8).join(', ');
    llmsLines.push(`- \`<${el.tagName}>\` (\`${el.symbolName}\`)${ins ? ` — inputs: ${ins}` : ''}`);
  }
  llmsLines.push('');
}

try {
  await access(distRoot);
} catch {
  await mkdir(distRoot, { recursive: true });
}

await writeFile(join(distRoot, 'vscode-html-custom-data.json'), `${JSON.stringify(vscodeCustomData, null, 2)}\n`);
await writeFile(join(distRoot, 'web-types.json'), `${JSON.stringify(webTypes, null, 2)}\n`);
await writeFile(join(distRoot, 'llms.txt'), llmsLines.join('\n'));

const distPkgPath = join(distRoot, 'package.json');
try {
  const distPkg = JSON.parse(await readFile(distPkgPath, 'utf8'));
  distPkg.exports = {
    ...(distPkg.exports ?? {}),
    './themes/theme.css': { style: './themes/theme.css', default: './themes/theme.css' },
    './themes/tailwind-v4.css': { style: './themes/tailwind-v4.css', default: './themes/tailwind-v4.css' },
    './themes/design-tokens.json': { default: './themes/design-tokens.json' },
    './themes/*': { default: './themes/*' },
  };
  await writeFile(distPkgPath, `${JSON.stringify(distPkg, null, 2)}\n`);
} catch (error) {
  if (error?.code !== 'ENOENT') throw error;
}

// Strip large FESM sourcemaps from the publishable tarball unless explicitly kept.
if (process.env.KEEP_LIB_SOURCEMAPS !== '1') {
  const fesmDir = join(distRoot, 'fesm2022');
  let removedMaps = 0;
  try {
    for (const file of await readdir(fesmDir)) {
      if (file.endsWith('.mjs.map')) {
        await unlink(join(fesmDir, file));
        removedMaps++;
      }
    }
    if (removedMaps > 0) {
      console.log(
        `Stripped ${removedMaps} FESM sourcemap file(s) from ${relative(workspaceRoot, fesmDir).replaceAll('\\', '/')}.`
      );
    }
  } catch {
    // fesm2022 directory optional if script runs standalone
  }
}

console.log(
  `Generated DevEx artifacts for ${elements.length} selectors in ${relative(workspaceRoot, distRoot).replaceAll('\\', '/')}.`
);
