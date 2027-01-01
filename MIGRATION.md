# Migration & Stabilization Policy

`ngx-core-components` follows Semantic Versioning. Current releases (`v0.5.x`) maintain backward compatibility by default while stabilizing public APIs across minor releases.

## Breaking-Change Policy

- **Minor (`0.x.0` → `0.y.0`):** Additive components, inputs, outputs, utilities, and opt-in behaviors.
- **Patch (`0.5.x` → `0.5.y`):** Bug fixes, security hardening, accessibility improvements, and documentation updates.
- **Preview APIs:** Experimental/preview APIs listed in [`docs/API_STABILITY.md`](docs/API_STABILITY.md) may be refined with explicit deprecation warnings and migration entries below.

## Version Notes

### `v0.5.4` (Upcoming)

- **Data Grid (`ngx-core-components/grid`):** Additive `GridRemoteStatus`, `groups`/`aggregates` on `GridDataSourceResult`, computed signals (`status`, `isInitialLoading`, `isRefreshing`, `isEmpty`, `initialError`, `refreshError`, `lastRequest`), and `refresh()`, `retry()`, and `invalidateCache()`.
- **Query Builder (`ngx-core-components/inputs`):** Additive `QUERY_AST_VERSION = 1`, `queryToSqlParameterized()` (`postgres`/`mysql`/`sqlite`/`mssql`), `validateQueryAst()`, `migrateQueryAst()`, and field metadata fields.
- **Flow Editor (`ngx-core-components/views`):** Additive `FLOW_GRAPH_SCHEMA_VERSION = 2`, `migrateFlowGraph()`, `diffFlowGraphs()`, `FlowRevisionAdapter`/`InMemoryFlowRevisionAdapter`, `FlowExecutionAdapter`, `redactFlowSecrets()`, and `redactErrorMessage()`.
- **Scheduler (`ngx-core-components/views`):** Additive `'yearly'` frequency, optional `exdates?: Date[]`, UTC DST-safe recurrence math, `applyRecurringEdit()`, `detectSchedulerConflicts()`, and `toWallClockInZone()`.
- **Gantt (`ngx-core-components/charts`):** Additive `suggestResourceLeveling()`, `computeBaselineVariance()`, and `GanttPersistenceAdapter`/`createOptimisticGanttSaver()`.
- **Charts (`ngx-core-components/charts`):** Additive `<ngx-chart-data-table>` accessible non-SVG table alternative with escaped CSV copy.
- **Docs & E2E:** Added `docs/GRID_REMOTE_DATA.md`, `docs/CHART_PARITY.md`, `docs/API_STABILITY.md`, `docs/ADOPTION_GUIDE.md`, `docs/PERFORMANCE.md`, and Playwright `mobile-chrome`, `grid`, `studio-components`, and `accessibility` suites.

### `v0.5.3` and Earlier

- **`SchedulerRecurrence` (additive, backward-compatible):**
  - Added `'yearly'` to `frequency: 'daily' | 'weekly' | 'monthly' | 'yearly'`.
  - Added optional `exdates?: Date[]` to skip specific calendar dates.
  - Fixed a spring-forward DST calculation bug by switching daily/weekly recurrence day deltas to UTC calendar midnights.
- **New components (additive):**
  - `FlowEditorComponent` (`ngx-core-components/views`, `v0.5.2`)
  - `QueryBuilderComponent` (`ngx-core-components/inputs`, `v0.5.2`)
  - `DiffViewerComponent` (`ngx-core-components/views`, `v0.5.3`)
- **Security & leak hardening (`v0.5.3`):**
  - `PdfViewerComponent`: sanitizes URLs via `sanitizePdfResourceUrl()` (`https:` / `http:` / `blob:` / `data:application/pdf` allowlist).
  - `ChartExportService` & `TiledWebMapComponent`: HTML escaping + `opener = null` + `URL.revokeObjectURL()` cleanup.
  - `DialogService`: validates input keys via `reflectComponentType()` to prevent `NG0303` errors.
- **Demo & Sandbox target:** `SANDBOX_LIBRARY_VERSION` synced to `^0.5.3` in PR #56.

## Angular Version Policy

- **Currently supported (`v0.5.x`):** **Angular 19, 20, and 21** (verified via `npm run test:consumer` with `ANGULAR_MAJOR=19|20|21`).
- **Angular 22:** Will **not** be added to `peerDependencies` until TypeScript 6 / Storybook / CLI compatibility passes in CI and `SUPPORT.md` + `scripts/test-package-consumer.mjs` are updated together.
