# Feature and Improvement Roadmap

## Implemented

### Core Platform, Quality & Release Readiness

- **Angular 19–21 Signals & Zoneless Architecture:** Standalone components,
  `OnPush` change detection, 14 secondary entry points (including
  `ngx-core-components/i18n/locales` for smaller initial bundles), and zero
  runtime dependencies beyond Angular peer packages and `tslib`.
- **CI Quality Gates:** Automated library + demo unit tests (581 library / 176
  demo specs passing), production builds, per-entrypoint bundle-size budgets,
  Storybook builds, SSR module/server-DI smoke checks (`npm run ssr:check`),
  package metadata validation (`npm run metadata:check`), and packed-consumer
  verification (`npm run test:consumer`).
- **Developer Experience & Distribution:** CSS design tokens, Tailwind v4 & JSON
  tokens, theme playground, `web-types.json`, `vscode-html-custom-data.json`,
  `llms.txt`, `ng-add`/`ng-update` schematics, public testing harnesses
  (`ngx-core-components/testing`), Compodoc API docs, OpenGraph/JSON-LD SEO
  metadata, and working StackBlitz sandbox recipes.
- **Security & Stability:** Resolved CodeQL alerts (safe rich-text tokenizer/AST
  sanitizer, `crypto.getRandomValues`) and applied safe same-major dependency
  upgrades across Angular `19.2.x` and Storybook `8.6.x`.

### Flagship Components & Upgrades

- **Data Grid & Pivot Grid (`ngx-core-components/grid`):** Remote data source
  contract (paging, sorting, filtering, cancellation, loading/error states),
  saved views with schema validation, column pinning/order/visibility, internal
  grid scroll with grouped pagination, nested detail views, inline editing,
  `valueGetter`, `sizeColumnsToFit`, virtualization, isolated iframe print,
  keyboard/RTL navigation, dedicated stylesheets, and O(N)-indexed Pivot Grid.
- **Gantt Chart Enterprise Suite (`ngx-core-components/charts`):**
  - Auto-Schedule engine (`FS`/`SS`/`FF`/`SF`, `lagDays`, `ASAP`/`SNET`/`FNLT`/`MSO`/`MFO` constraints, custom `workingDays`/`holidays` calendars, cycle detection with `cycleDetected`, working-day duration preservation across weekends).
  - Summary roll-up (`autoRollupSummary`), hierarchical WBS column (`showWbs`), split-task `segments`, vertical dashed `deadline` flags, and assignee avatars.
  - Bottom Resource Workload & Capacity histogram (`showResourceHistogram`) flagging over-allocated (`>100%`) days.
  - Toolbar search & quick filters (`All`/`Critical`/`Milestones`/`Overdue`), Undo/Redo (`Ctrl+Z`/`Ctrl+Y`), Fit-to-Project, `+ Add Task`, enterprise toggles, inline rename, sortable headers, built-in Task Editor modal, right-click context menu, and formula-safe CSV / JSON / escaped MS Project XML / Print exports.
  - Pure exported utilities (`applyAutoSchedule`, `rollupSummaryTasks`, `computeWbsMap`, `computeResourceWorkload`, `wouldCreateDependencyCycle`, working-day helpers, CSV/JSON/XML exporters).
  - Updated multi-tab demo (`Enterprise Studio`, `Resource Workload`), StackBlitz recipes, Storybook autodocs & stories, and `How to Use` / `API Reference` documentation.
- **Form Builder & Form Designer (`ngx-core-components/inputs`):** Conditional
  logic (show/hide, enable/disable, require/optional), cycle and missing-ref
  schema validation, async validators with pending/error/race handling,
  multi-step flows, repeatable field arrays, calculated formula fields, JSON
  Schema import/export, draft autosave, and rich field integrations (signature,
  upload, rating, currency).
- **Rich Text Editor (`ngx-core-components/inputs`):** WYSIWYG editing with
  toolbar, `/` slash commands, `@mentions`, tables (with row/col controls),
  checklists, code blocks, image drag/paste, links, undo/redo, HTML/Markdown/JSON
  output, and AI writing assistant hooks.
- **Kanban & Views (`ngx-core-components/views`):** Enterprise & agentic SDLC
  Kanban workflows (backend config schema, telemetry, lifecycle controls, tabbed
  drawer UI, RTL keyboard card movement), polished Calendar, and enhanced
  accessible Org Chart / Timeline / Tree View.
- **Dashboard Layout (`ngx-core-components/layout`):** Responsive breakpoints,
  auto-compact collision avoidance, layout preset persistence with undo/redo,
  widget palette drawer, and panel maximize/fullscreen.
- **AI Suite (`ngx-core-components/ai`):** Modernized AI Chat, Prompt Editor,
  Code Editor, and RAG Inspector with configurable enterprise controls.
- **Charts & Barcodes (`ngx-core-components/charts`, `ngx-core-components/barcodes`):**
  Native SVG charts across core, statistical, relational, financial, AI/ML, and
  geospatial families with keyboard/screen-reader accessibility, shared localized
  export menu, reusable mark focus helpers (line, pie, scatter), and
  ZXing-verified Code 128-B barcode encoding.
- **Localization & RTL (`ngx-core-components/i18n`):** Reactive
  `NgxCoreI18nService`, 6 built-in locale presets (`en`, `es`, `fr`, `de`, `ja`,
  `ar`) with partial nested overrides and English fallback, `NGX_CORE_I18N`
  wired into flagship components, live Demo language switcher with RTL toggle,
  and direction-aware keyboard navigation across grid, tabs, Kanban, and date
  pickers.

## Upcoming

### Near-Term

- [ ] Run repository-wide Prettier cleanup so CI can enforce formatting globally
      instead of changed files only, and resolve remaining pre-existing ESLint
      warnings (e.g., `@angular-eslint/no-output-native` on Gantt `scroll`).
- [ ] Continue raising library test coverage (currently 64.57% statements /
      42.29% branches) with deeper interaction tests for complex workflows.

### Component & Architecture Roadmap

- [ ] **Shared Chart Data Interactions:** Generalize hover/focus/tooltip/selection
      interactions beyond the shared export menu and line/pie/scatter SVG mark
      helpers across remaining chart components.
- [ ] **Gantt Follow-ups:** Live dependency arrow previews during bar drag,
      automated resource leveling, REST/WebSocket optimistic backend sync
      adapters, and vector PDF export.
- [ ] **Scheduler & Tree View Enterprise Parity:** Recurrence rules, resource
      timelines, and drag-to-reassign for Scheduler; server-side lazy loading and
      virtualization for large Tree View hierarchies.
- [ ] **Ongoing Dependency & Angular Compatibility:** Keep Dependabot alerts low
      via safe updates while maintaining Angular 19–21 peer compatibility and
      SSR/consumer smoke checks.

## Delivery Notes

- Preserve the zero-runtime-dependency policy unless maintainers explicitly
  approve an exception.
- Keep public APIs backward-compatible by default; intentional breaking changes
  require migration notes.
- Land each feature with focused unit tests and matching Storybook, demo, and
  API documentation updates.
