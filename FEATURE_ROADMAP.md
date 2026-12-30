# Feature and Improvement Roadmap

## Implemented

### Core Platform, Quality & Release Readiness

- **Angular 19–21 Signals & Zoneless Architecture:** Standalone components,
  `OnPush` change detection, 14 secondary entry points (including
  `ngx-core-components/i18n/locales` for smaller initial bundles), and zero
  runtime dependencies beyond Angular peer packages and `tslib`.
- **CI Quality Gates:** Automated library + demo unit tests (622 library /
  176 demo specs passing), production builds, per-entrypoint bundle-size
  budgets, Storybook builds, SSR module/server-DI smoke checks
  (`npm run ssr:check`), package metadata validation (`npm run metadata:check`),
  packed-consumer verification (`npm run test:consumer`), and Playwright E2E
  smoke tests (`npm run test:e2e`).
- **Developer Experience & Distribution:** CSS design tokens, Tailwind v4 & JSON
  tokens, theme playground, `web-types.json`, `vscode-html-custom-data.json`,
  `llms.txt`, `ng-add`/`ng-update` schematics, public testing harnesses
  (`ngx-core-components/testing`), Compodoc API docs, OpenGraph/JSON-LD SEO
  metadata, and working StackBlitz sandbox recipes.
- **Security & Stability:** Resolved CodeQL alerts (safe rich-text tokenizer/AST
  sanitizer, `crypto.getRandomValues`) and applied safe same-major dependency
  upgrades across Angular `19.2.x` and Storybook `8.6.x`.

### Flagship Components & Upgrades

- **Data Grid, Pivot Grid, TreeList & Spreadsheet (`ngx-core-components/grid`):**
  Remote data source contract (paging, sorting, filtering, cancellation,
  loading/error states), saved views with schema validation, column
  pinning/order/visibility, internal grid scroll with grouped pagination, nested
  detail views, inline editing, `valueGetter`, `sizeColumnsToFit`,
  virtualization, isolated iframe print, keyboard/RTL navigation, O(N)-indexed
  Pivot Grid, multi-column hierarchical **`TreeListComponent`** (`ngx-tree-list`)
  with sibling sorting, ancestor-preserving search, and cascading tri-state
  checkboxes, plus Excel-like **`SpreadsheetComponent`** (`ngx-spreadsheet`)
  with a zero-`eval` formula engine (`SUM`, `AVG`, `MIN`, `MAX`, `MEDIAN`, `IF`,
  `ROUND`, `CONCAT`, `#CYCLE!`), multi-sheet tabs with inline rename,
  Copy/Cut/Paste (internal + system TSV clipboard + relative formula shifting),
  drag fill handle, resizable columns, Find & Replace, right-click context menu,
  paste auto-expansion with sticky-aware scrolling, CSV/JSON export, and print.
- **PDF Viewer & Views (`ngx-core-components/views`):** Enterprise & agentic
  SDLC Kanban workflows, polished Calendar, accessible Org Chart / Timeline /
  Tree View, and zero-dep **`PdfViewerComponent`** (`ngx-pdf-viewer`) with local
  PDF upload (full-height native browser preview + byte-level metadata
  inspection), zoom, rotate, full-text search with highlights, interactive
  annotations (highlight, note, text callout, freehand draw, undo, JSON export),
  thumbnail strip, fullscreen, and isolated print.
- **Kendo-Grade Inputs & Pickers (`ngx-core-components/inputs`):**
  - **`DateTimePickerComponent`** (`ngx-datetime-picker`) with segmented
    `Date | Time` tabs, Day → Month → Year drill-down, `use12h`, `minuteStep`,
    `min`/`max` bounds, centered active-row auto-scroll, `Cancel` / `Set` draft
    semantics, and `NGX_CORE_I18N`.
  - Upgraded **`DatePicker`** (drill-down + `min`/`max`), **`DateRangePicker`**
    (dual side-by-side months + live hover preview), **`TimePicker`**
    (`minuteStep`, `ControlValueAccessor`, `Cancel` / `Set`, arrow stepping),
    and **`Slider`** (single & dual-thumb overlaid track + pill badges).
  - **`DropDownTreeComponent`** (`ngx-dropdown-tree`) with cascading
    tri-state parent/child checkboxes + indeterminate states and
    **`MultiColumnComboBoxComponent`** (`ngx-multi-column-combobox`) with
    filtering, keyboard navigation, and `ControlValueAccessor`.
- **ThemeBuilder, Design Tokens & Demo UX:** W3C DTCG `design-tokens.json` +
  Tokens Studio for Figma import docs, live WCAG contrast checker, density and
  radius controls, `theme.css` / `tailwind-v4.css` / DTCG JSON export, and
  Kendo-style categorized demo explorers with instant search and `?tab=` URL
  sync for Inputs and Charts.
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
- **AI Suite (`ngx-core-components/ai`):** Modernized AI Chat (pre-send PII
  guardrails + `< 1 / 2 >` message branching), Chat Widget (controlled
  `messages`, `isStreaming`, dark theme, i18n), Prompt Editor (snapshot A/B diff
  - JSON Schema validation), Code Editor (real LCS line-by-line hunk diff with
    per-hunk accept/reject + `readOnly`), RAG Inspector (external `query`, context
    token budget bar, Markdown/APA/JSON citation export, XSS-safe highlighting),
    zero-dep **`NgxAiStreamService`** (OpenAI/Anthropic/Gemini/custom SSE
    streaming), and `NGX_CORE_I18N` across all 8 AI components.
- **Workflow & Query Builders:** Zero-dep **`FlowEditorComponent`**
  (`ngx-flow-editor` in `ngx-core-components/views` — GPU-composited `rAF`
  drag/pan/zoom, viewport virtualization, custom `nodeTemplate` &
  `paletteItems`, resize/rotate handles, `AUTO` nearest-side connectors, edge
  bend waypoints, smart obstacle-avoiding routing, auto-expanding parent
  groups, swimlanes, sticky notes, magnetic snap guides, breakpoints +
  `executeNode` branching runner, Mermaid/n8n/LangGraph/BPMN adapters, SVG/PNG
  export, comments, locking, `localStorage` draft restore, live collaborator
  cursors, spatial keyboard nav, and 4 flagship demo studios: **AI Model
  Builder**, **Call Center IVR**, **AI Low-Code Platform**, and live **Circuit
  Studio**) and **`QueryBuilderComponent`** (`ngx-query-builder` in
  `ngx-core-components/inputs` — nested `AND`/`OR`/`NOT` groups, `in` lists,
  `readonly`/`maxDepth`, duplicate rule, mobile grid layout, and live escaped
  SQL `WHERE`, MongoDB, OData, and JSON-Logic exports).
- **Demo Experience, StackBlitz & Analytics:** Full configurable StackBlitz
  launcher (Angular 19/20/21, Light/Dark, 6 locales/RTL, Zoneless, view mode,
  lazy-loaded recipe catalog), privacy-first GA4/GTM developer funnel tracking
  (`DemoAnalyticsService`), and zero-backend **`FeedbackWidgetComponent`**
  (1-click GA4 ratings + pre-filled GitHub Issue launcher).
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
- [ ] Continue raising library test coverage (currently 66.17%+ statements /
      46.00%+ branches; demo 60.97% statements / 40.99% branches) with deeper
      interaction tests for complex workflows.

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
