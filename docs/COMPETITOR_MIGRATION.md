# Migrating from AG Grid / Kendo UI / PrimeNG

Quick mapping guide for teams evaluating **`ngx-core-components`** (**MIT license**, Angular 19–21 Signals-first, **zero runtime UI dependencies** beyond `tslib`).

| Need | AG Grid / Kendo / PrimeNG | `ngx-core-components` | Entry Point |
| --- | --- | --- | --- |
| Enterprise Data Grid | `ag-grid-angular` / `kendo-grid` / `p-table` | `<ngx-data-grid>` + `GridRemoteDataController` | `ngx-core-components/grid` |
| Spreadsheet | AG Grid / SpreadJS / Handsontable | `<ngx-spreadsheet>` (zero-`eval` formula engine) | `ngx-core-components/grid` |
| Visual Workflow Canvas | JointJS / Foblex / React Flow | `<ngx-flow-editor>` (Mermaid/n8n/LangGraph/BPMN) | `ngx-core-components/views` |
| Query / Rule Builder | Kendo Filter / custom | `<ngx-query-builder>` (parameterized SQL/Mongo/OData/JSON-Logic) | `ngx-core-components/inputs` |
| Text / JSON Diff | Monaco Diff / react-diff-viewer | `<ngx-diff-viewer>` (split/unified + `.patch` export) | `ngx-core-components/views` |
| Gantt & Resource Workload | Bryntum / Kendo Gantt | `<ngx-gantt-chart>` + `suggestResourceLeveling()` | `ngx-core-components/charts` |
| Scheduler / Calendar | FullCalendar / Kendo Scheduler | `<ngx-scheduler>` (`daily`/`weekly`/`monthly`/`yearly` + `exdates`) | `ngx-core-components/views` |
| PDF Viewer + Annotations | PDF.js wrappers / Nutrient | `<ngx-pdf-viewer>` (sanitized URLs + annotation JSON) | `ngx-core-components/views` |
| Charts Suite | Highcharts / ECharts / Chart.js | 80 native SVG chart directories + `<ngx-chart-data-table>` | `ngx-core-components/charts` |
| Global Config | Module providers | `provideNgxCore({ theme, i18n, cspNonce })` | `ngx-core-components` |

## Practical Migration Tips
- **Install only what you need:** Import from secondary entry points (`ngx-core-components/grid`, `/inputs`, `/views`, `/charts`) so tree-shaking drops unused code.
- **Signals-first & `OnPush`:** All components are standalone and compatible with both Zone.js and Zoneless Angular.
- **Keep backend authorization server-side:** Pass `queryToSqlParameterized()` output to your API, never raw user-supplied strings.
