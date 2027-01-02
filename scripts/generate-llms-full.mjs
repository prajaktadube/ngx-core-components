import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const webTypesPath = join(root, 'dist/ngx-core-components/web-types.json');
const libPkg = JSON.parse(await readFile(join(root, 'projects/ngx-core-components/package.json'), 'utf8'));

let elements = [];
try {
  const webTypes = JSON.parse(await readFile(webTypesPath, 'utf8'));
  elements = webTypes?.contributions?.html?.elements ?? [];
} catch {
  console.warn('web-types.json not found — run "npm run build:lib" first for full selector catalog.');
}

const lines = [
  `# ${libPkg.name} — Full AI Coding Reference`,
  '',
  `License: ${libPkg.license} | Angular: ${libPkg.peerDependencies['@angular/core']} | Runtime deps: ${Object.keys(libPkg.dependencies ?? {}).join(', ')}`,
  `Selectors cataloged: ${elements.length}`,
  '',
  '## Quick Start (Standalone Angular 19–21)',
  '```ts',
  "import { provideNgxCore } from 'ngx-core-components';",
  "provideNgxCore({ theme: { theme: 'light', density: 'comfortable' } });",
  '```',
  '',
  '## Key Secondary Entry Points',
  '- `ngx-core-components/grid` — DataGrid, PivotGrid, TreeList, Spreadsheet, GridRemoteDataController',
  '- `ngx-core-components/inputs` — Forms, Pickers, RichTextEditor, QueryBuilder (parameterized SQL AST)',
  '- `ngx-core-components/views` — FlowEditor, DiffViewer, Kanban, Scheduler, Calendar, PdfViewer',
  '- `ngx-core-components/charts` — 80 SVG chart directories, Gantt, ChartDataTableComponent',
  '- `ngx-core-components/ai` — AI Chat, Prompt Editor, Code Editor, RAG Inspector, NgxAiStreamService',
  '- `ngx-core-components/testing` — Typed component test harnesses',
  '- `ngx-core-components/i18n` & `/i18n/locales` — Reactive i18n & RTL presets (en/es/fr/de/ja/ar)',
  '',
  '## Security & SSR Rules',
  '- Always use `queryToSqlParameterized()` on QueryBuilder ASTs for backend execution.',
  '- Call `redactFlowSecrets()` / `redactErrorMessage()` before persisting or logging FlowEditor state.',
  '- Wrap `localStorage`, `window.open`, PDF blob previews, and canvas pan/zoom in browser checks for SSR.',
  '',
  '## Selector Index',
  ...elements.map(
    el => `- \`<${el.name}>\`${el.description ? ` — ${el.description.replace(/\s+/g, ' ').trim().slice(0, 120)}` : ''}`
  ),
  '',
];

const outDir = join(root, 'dist/ngx-core-components');
await mkdir(outDir, { recursive: true });
const outPath = join(outDir, 'llms-full.txt');
await writeFile(outPath, lines.join('\n'), 'utf8');
console.log(`Generated ${outPath} (${elements.length} selectors, ${lines.length} lines).`);
