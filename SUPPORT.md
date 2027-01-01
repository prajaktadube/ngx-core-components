# Support and Compatibility

## Angular and Node.js

The package peer range is declared in
[`projects/ngx-core-components/package.json`](projects/ngx-core-components/package.json).
The clean-consumer smoke test builds the library, packs it, installs the tarball
without workspace aliases, imports all 14 secondary entry points (including
explicit imports for `QueryBuilderComponent`, `FlowEditorComponent`, and
`DiffViewerComponent`), type-checks a standalone Angular consumer, and runs a
production build. It also exercises `TextBoxComponent` ControlValueAccessor
through `FormsModule` and `ngModel`.

| Angular major | Consumer result | Angular / CLI / TypeScript | Local test Node.js |
| ------------- | --------------- | -------------------------- | ------------------ |
| 19            | Passed          | 19.2.20 / 19.2.23 / 5.7.3  | 22.12.0            |
| 20            | Passed          | 20.3.36 / 20.3.43 / 5.9.3  | 22.12.0            |
| 21            | Passed          | 21.2.27 / 21.2.33 / 5.9.3  | 22.12.0            |

**Angular 22 policy:** Angular 19–21 is the currently supported contract (`v0.5.x`). Angular
22 will not be added until TypeScript 6 / Storybook / CLI compatibility passes
in CI and `peerDependencies`, `scripts/test-package-consumer.mjs`, and this
document are updated together.

All three local runs included the `ngModel` form-control check. CI repeats the
matrix using the Node.js version pinned in [`.nvmrc`](.nvmrc), currently
22.13.0. Local environments below the declared minimum do not replace CI
verification.

```bash
npm run test:consumer
```

## Platform, Browser, and Accessibility Status

| Capability | Status | Evidence / Limits |
| --- | --- | --- |
| Server-side rendering | Module & server-DI verified | `npm run ssr:check` passes across all **16** built FESM2022 bundles under `PLATFORM_ID = 'server'` with zero browser globals |
| Hydration | Not yet verified end-to-end | `@angular/platform-server` is not installed in this workspace, so full `renderApplication` + `provideClientHydration()` HTML replay has not been executed locally. Host SSR apps should wrap browser-only APIs (`localStorage`, `window.open`, PDF blobs, canvas pan/zoom) in platform checks |
| Zoneless Angular | Smoke-tested | `zoneless-smoke.spec.ts` exercises representative interactive components, `DialogService`, and `NgxThemeService` |
| Desktop browser E2E | Chromium verified | `npm run test:e2e` runs `smoke`, `grid`, `studio-components`, and `accessibility` specs (`1440×900`) |
| Mobile viewport E2E | Chromium (`390×844`) verified | `mobile-chrome` project runs `smoke` and `accessibility` (landmark, `<h1>`, named buttons, `alt`, horizontal overflow) |
| Firefox & WebKit E2E | Opt-in (`PW_CROSS_BROWSER=1`) | Projects configured in `playwright.config.ts`; browsers are not pre-installed in the default local Windows environment |
| Accessibility conformance | Baseline automated checks (not full WCAG certification) | `e2e/accessibility.spec.ts` enforces landmark, heading, button name, image `alt`, overflow, and `Ctrl+K` keyboard checks; chart gaps tracked in [`docs/CHART_PARITY.md`](docs/CHART_PARITY.md). Do not treat this table as a blanket WCAG AA/AAA certification |
| Performance benchmarks | Baseline published | Reproducible headless Chromium timings in [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md) (`node scripts/bench-flagship.mjs`) |

## Component Scope Decisions (`v0.5.x`)

- **Data Grid Remote Data:** Transport-agnostic `(dataStateChange)` + `GridRemoteDataController<T>` documented in [`docs/GRID_REMOTE_DATA.md`](docs/GRID_REMOTE_DATA.md).
- **Scheduler Recurrence:** Supports `'daily'`, `'weekly'`, `'monthly'`, and `'yearly'` (Feb 29 clamps to Feb 28 in non-leap years), optional `exdates?: Date[]`, and UTC calendar-day DST-safe math. Conflict detection UI and drag-to-reassign remain future roadmap items unless explicitly promoted.
- **Public API & Migration:** See [`docs/API_STABILITY.md`](docs/API_STABILITY.md), [`docs/ADOPTION_GUIDE.md`](docs/ADOPTION_GUIDE.md), and [`MIGRATION.md`](MIGRATION.md).
