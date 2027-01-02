import '@angular/compiler';
import { readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fesmDir = join(root, 'dist/ngx-core-components/fesm2022');

const requiredExports = {
  'ngx-core-components.mjs': ['provideNgxCore', 'NGX_CORE_CONFIG', 'provideNgxTheme', 'NgxThemeService'],
  'ngx-core-components-grid.mjs': ['DataGridComponent', 'SpreadsheetComponent', 'GridRemoteDataController'],
  'ngx-core-components-inputs.mjs': [
    'TextBoxComponent',
    'QueryBuilderComponent',
    'queryToSqlParameterized',
    'validateQueryAst',
    'migrateQueryAst',
  ],
  'ngx-core-components-views.mjs': [
    'FlowEditorComponent',
    'DiffViewerComponent',
    'SchedulerComponent',
    'redactFlowSecrets',
    'redactErrorMessage',
    'migrateFlowGraph',
    'applyRecurringEdit',
    'detectSchedulerConflicts',
  ],
  'ngx-core-components-charts.mjs': [
    'GanttChartComponent',
    'ChartDataTableComponent',
    'suggestResourceLeveling',
    'computeBaselineVariance',
    'createOptimisticGanttSaver',
  ],
  'ngx-core-components-testing.mjs': [
    'NgxComponentTestHarness',
    'NgxDataGridHarness',
    'NgxFlowEditorHarness',
    'NgxQueryBuilderHarness',
    'NgxDiffViewerHarness',
  ],
};

const files = (await readdir(fesmDir)).filter(f => f.endsWith('.mjs')).sort();
if (files.length === 0) {
  throw new Error(`No FESM2022 bundles found in ${fesmDir}. Run "npm run build:lib" first.`);
}

let verified = 0;
for (const [bundle, symbols] of Object.entries(requiredExports)) {
  const mod = await import(pathToFileURL(join(fesmDir, bundle)).href);
  const missing = symbols.filter(sym => !(sym in mod));
  if (missing.length > 0) {
    throw new Error(`Missing expected public export(s) in ${bundle}: ${missing.join(', ')}`);
  }
  verified += symbols.length;
}

console.log(
  `Public API export contract check passed (${verified} critical exports across ${Object.keys(requiredExports).length} bundles).`
);
