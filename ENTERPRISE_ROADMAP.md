# Enterprise Adoption Roadmap

Master checklist tracking everything needed for multi-company production adoption of **`ngx-core-components`** (current release: **`v0.5.4`**). Items marked `[x]` are implemented and verified in this repository; `[ ]` items remain open or require external GitHub/infrastructure actions.

## A. Security, Supply Chain & Release Hygiene
- [x] Update `SECURITY.md` to `0.5.x` with CSP / zero-`innerHTML` / secret-redaction / SBOM notes (placeholder email removed)
- [x] Sync `SANDBOX_LIBRARY_VERSION` to `^0.5.4` (+ unit test assertions)
- [x] Add automated **WCAG AA Token Contrast Gate** (`scripts/check-token-contrast.mjs` — all 7 light/dark pairs pass)
- [x] Add zero-dependency **CycloneDX 1.5 SBOM generator** (`scripts/generate-sbom.mjs`)
- [x] npm `--provenance` attestation already enabled in `.github/workflows/release.yml`
- [x] Exclude `fesm2022/*.mjs.map` (`7.75 MB`) from the published npm tarball (`KEEP_LIB_SOURCEMAPS=1` to retain locally)
- [x] Automated **Public API export contract check** (`scripts/check-public-api-exports.mjs`) + `llms-full.txt` + contrast gate + SBOM wired into `.github/workflows/ci.yml`
- [ ] Clear the `82` Dependabot devDependency alerts on `main` (dedicated major Angular/Storybook migration PR)
- [ ] Add strict CSP + Trusted Types E2E mode & `@next` canary dist-tag release channel

## B. Reliability, QA & Compliance Evidence
- [x] Baseline Playwright accessibility, landmark, `<h1>`, named button, image `alt`, overflow, and keyboard checks (`e2e/accessibility.spec.ts`)
- [x] Desktop (`1440×900`) + mobile (`390×844`) Playwright projects; opt-in Firefox/WebKit (`PW_CROSS_BROWSER=1`)
- [x] Reproducible performance baseline (`scripts/bench-flagship.mjs`, `docs/PERFORMANCE.md`)
- [x] Publish honest baseline [`docs/VPAT_TEMPLATE.md`](docs/VPAT_TEMPLATE.md) (no unverified compliance claims)
- [ ] Add `@axe-core/playwright` WCAG 2.2 AA CI checks on top 10 components
- [ ] Add full `@angular/platform-server` + `provideClientHydration()` SSR hydration CI app
- [ ] Enable `PW_CROSS_BROWSER=1` (Firefox & WebKit) in CI release/PR checks
- [ ] Add memory-leak/soak, IME/Bidi, tablet/touch, and `10k`/`50k`-row `DataGrid` benchmarks

## C. Wire `v0.5.4` APIs Into Component UI
- [x] **`QueryBuilderComponent`:** wired `SQL (Params)` export tab (`sqlDialect` input) + live inline `qb-validation-banner`
- [x] **`FlowEditorComponent`:** automatically calls `redactFlowSecrets()` on `exportJson()`, `localStorage` drafts, and collab broadcasts, and `redactErrorMessage()` in execution step logs
- [ ] **`FlowEditorComponent`:** optional `[revisionAdapter]` Revisions & Diff drawer + `draft | validated | published` badge UI
- [ ] **`SchedulerComponent`:** recurring edit-scope dialog (*This / Future / Series*), conflict badges, business-hours shading, drag-to-reassign across all views
- [ ] **`DataGridComponent`:** live Remote API demo tab + infinite-scroll request deduplication
- [ ] **`GanttChartComponent`:** *Auto-Level Preview* panel, baseline variance chips, live dependency arrow preview
- [ ] **`Charts`:** standardize `role="img"` + `aria-label` across 51 directories in [`docs/CHART_PARITY.md`](docs/CHART_PARITY.md) and embed `<ngx-chart-data-table>` in flagship chart demos
- [ ] **`DiffViewerComponent`:** per-hunk collapse/expand, Copy Hunk, and lightweight syntax tinting

## D. Platform Architecture & Multi-Brand Adoption
- [x] Unified root provider **`provideNgxCore(...)`** + `NGX_CORE_CONFIG` (`cspNonce`, `theme`, `i18n`, `iconPrefix`, `defaultPageSize`, `onAuditEvent`)
- [x] Expanded `ngx-core-components/testing` with `NgxFlowEditorHarness`, `NgxQueryBuilderHarness`, and `NgxDiffViewerHarness` (16 total exports)
- [x] `@media print`, `prefers-reduced-motion`, and `forced-colors` rules in `themes/theme.css`
- [ ] Wrap library styles in CSS `@layer ngx-core` & verify `ViewEncapsulation.ShadowDom`
- [ ] Generalize `iconClass` / `[iconTemplate]` across all remaining components
- [ ] Add `ng update` migrations and PR Semantic-API diff gate

## E. Developer Experience, Accelerators & Ecosystem
- [x] Updated `.github/ISSUE_TEMPLATE/bug_report.md` for `v0.5.4` with StackBlitz repro launcher
- [x] Added `scripts/generate-llms-full.mjs` generating `dist/ngx-core-components/llms-full.txt`
- [x] Published [`docs/AGENTS_SNIPPET.md`](docs/AGENTS_SNIPPET.md), [`docs/REBRANDING_GUIDE.md`](docs/REBRANDING_GUIDE.md), and [`docs/COMPETITOR_MIGRATION.md`](docs/COMPETITOR_MIGRATION.md)
- [x] `storybook-static` already built and published via GitHub Pages (`/storybook/`)
- [ ] Practical Angular CLI schematics (`crud-page`, `dashboard`, `theme`)
- [ ] Full-stack reference backend examples (NestJS / Express / FastAPI)

## F. Community & Governance
- [x] Created [`ADOPTERS.md`](ADOPTERS.md) and [`rfcs/README.md`](rfcs/README.md)
- [x] Added comparison table and enterprise doc links to [`README.md`](README.md)
- [x] Enabled **GitHub Discussions** (`https://github.com/prajaktadube/ngx-core-components/discussions`)
- [x] Captured live desktop preview screenshots for `README.md` (`docs/assets/preview-*.png`, reproducible via `scripts/capture-readme-previews.mjs`)
- [x] Added **Sustainability & Support** note to [`README.md`](README.md)
- [ ] Publish deep-dive technical articles (drafts saved outside repo)
- [ ] Create public **Roadmap Project board** (requires GitHub Web UI / `project` OAuth scope)
- [ ] Optionally record 20s animated GIF/MP4 clips and configure **GitHub Sponsors** payout account on GitHub Web UI
