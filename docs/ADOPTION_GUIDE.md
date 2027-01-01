# Flagship Component Adoption Checklist (`v0.5.x`)

Standardized readiness reference linking each flagship component to its entry point, demo route, Storybook prefix, forms/templates support, states, accessibility notes, and SSR/hydration caveats.

| Component | Entry Point | Demo Route | Storybook Path | Forms / Templates | Loading / Empty / Error | A11y & Keyboard | SSR Caveat |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `DataGridComponent` (`ngx-data-grid`) | `/grid` | `/grid` | `Data Presentation/Data Grid` | Custom cell templates | Via `GridRemoteDataController` (`loading`, `error`, empty rows) | Arrow keys, RTL nav, `role="region"` / `role="toolbar"` | Trigger remote loads on client |
| `SpreadsheetComponent` (`ngx-spreadsheet`) | `/grid` | `/spreadsheet` | `Data Presentation/Spreadsheet` | Sheet data signals | Empty sheet defaults; formula error tokens (`#CYCLE!`) | Keyboard cell nav, clipboard TSV | Clipboard/print APIs browser-only |
| `FlowEditorComponent` (`ngx-flow-editor`) | `/views` | `/flow-editor` | `Workflow/Flow Editor` | `[nodeTemplate]`, `[paletteItems]`, `[iconTemplate]` | Empty canvas, validation popovers, import error messages | `Alt+Arrow` spatial nav, `Delete`, `Ctrl+Z/Y/D`, live announcements | Canvas pan/zoom & `localStorage` autosave client-only |
| `QueryBuilderComponent` (`ngx-query-builder`) | `/inputs` | `/query-builder` | `Inputs/Query Builder` | `[value]` / signal outputs, `readonly`, `maxDepth` | Empty group state (`empty` SQL preview) | Labeled inputs/selects, keyboard focus | Full SSR-safe render |
| `DiffViewerComponent` (`ngx-diff-viewer`) | `/views` | `/diff-viewer` | `Data Presentation/Diff Viewer/DiffViewer` | `original` / `modified`, `[editable]` | JSON parse errors shown inline (`jsonError`) | Labeled buttons/toggles, dark mode, responsive `<720px` | Blob `.patch` download browser-only |
| `SchedulerComponent` (`ngx-scheduler`) | `/views` | `/calendar` | `Data Presentation/Scheduler` | `events`, `resources`, `viewMode` | Empty slot rendering; DST-safe `yearly`/`monthly`/`weekly`/`daily` + `exdates` | Resource rows & keyboard-focusable controls | Print export browser-only |
| `PdfViewerComponent` (`ngx-pdf-viewer`) | `/views` | `/pdf-viewer` | `Data Presentation/PDF Viewer` | Upload / URL inputs + annotation JSON | Empty prompt; sanitized URL guard | Toolbar labels & zoom/rotate controls | Native PDF preview & blob URLs browser-only |
| `TextBox` / Inputs Suite | `/inputs` | `/inputs` | `Inputs/*` | `ControlValueAccessor` (`ngModel` & Reactive Forms) | Validation & error hints | Labels, ARIA invalid/described-by, RTL date pickers | Full SSR-safe render (verified in `test:consumer`) |
| Charts Suite (80 dirs) | `/charts` | `/charts` | `Charts/*` | Config & data signal inputs | `ChartSkeletonComponent` for loading | See [CHART_PARITY.md](CHART_PARITY.md) for audited gaps | Avoid `window` export/print during SSR |

## Per-Component Release Checklist

Before promoting any component to **Stable**, confirm:
1. Quick-start standalone import snippet verified by `build:demo` and `SandboxBar` recipe.
2. Complete `API Reference` table matching `public-api.ts` inputs, outputs, and types.
3. Forms (`ngModel` / Reactive) or template projection example documented where relevant.
4. Loading, empty, and error states demonstrated or documented.
5. Automated keyboard/focus test + Storybook `addon-a11y` review completed.
6. SSR/hydration behavior verified (`npm run ssr:check` + browser-only guards noted).
7. Working demo route and Storybook story link confirmed in `demo-nav.config.ts`.
