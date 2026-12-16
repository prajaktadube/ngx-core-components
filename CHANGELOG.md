# Changelog

All notable changes to `ngx-core-components` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.0] - 2026-12-15

> Release highlights: runtime theme & density system (`NgxThemeService` / `provideNgxTheme`), `NgxOverlayService`, `DialogService.confirm`/`prompt`, `AppShellComponent`, enterprise inputs (`CurrencyInput`, `PhoneInput`, `InlineEdit`, FormBuilder registry/formulas/repeaters/JSON Schema), DataGrid `valueGetter`/`sizeColumnsToFit`/virtualization/undo-redo, `ngx-core-components/unstyled` headless primitives, `ngx-core-components/i18n` locale presets & RTL support, expanded typed harnesses, SSR server-DI & zoneless smoke checks, zero component style budget warnings, and stricter ESLint/coverage gates.

### Added

- **Unstyled / Headless Entry Point (`ngx-core-components/unstyled`)**: Added signal-first, zero-CSS ARIA behavior directives with keyboard navigation and `ControlValueAccessor`: `NgxHeadlessSwitchDirective`, `NgxHeadlessDropdownDirective` (+ Trigger/Listbox/Option), and `NgxHeadlessAccordionDirective` (+ Item/Trigger/Panel), plus updated `UNSTYLED.md` to Angular signal primitives.
- **Enterprise Input Primitives (`ngx-core-components/inputs`)**: Added `MaskedInputComponent` (phone, credit-card, date, SSN, custom patterns, and currency formatting), `OtpInputComponent` (multi-cell paste distribution, masking, RTL arrow navigation), `MarkdownEditorComponent` (write/preview/split modes, shortcuts, XSS-sanitized preview), and `TransferListComponent` (searchable dual-listbox with keyboard transfers).
- **Standalone Pagination & Guided Feature Tour**: Added `PaginatorComponent` (`ngx-core-components/navigation`) and `TourService` + `TourOverlayComponent` (`ngx-core-components/feedback`) for step-by-step spotlight onboarding with focus trapping and focus restoration.
- **Built-In Locale Presets & RTL Infrastructure (`ngx-core-components/i18n`)**: Shipped ready-to-import locale packs (`LOCALE_ES_I18N`, `LOCALE_FR_I18N`, `LOCALE_DE_I18N`, `LOCALE_JA_I18N`, `LOCALE_AR_I18N` with `dir: 'rtl'`), `NGX_I18N_LOCALES`, `getNgxLocalePreset`, `provideNgxLocale`, `createNgxI18nLocale`, and `isElementRtl`, plus complete i18n keys (`buttons`, `feedback`, `navigation`, `views`, `tour`, `layout`).
- **Typed Component Test Harnesses (`ngx-core-components/testing`)**: Added `NgxDataGridHarness`, `NgxDropdownHarness`, `NgxDatePickerHarness`, `NgxDialogHarness`, and `NgxFormBuilderHarness`.
- **Data Grid Power Features & Modularization (`ngx-core-components/grid`)**: Added windowed row & column virtualization (`virtualScroll`, `virtualColumnScroll`), `Shift+Click` / `Shift+Arrow` cell range selection, TSV/CSV clipboard copy/paste (`Ctrl+C`/`Ctrl+V`, `copySelectedCells`, `pasteFromText`), and inline edit undo/redo history (`undoEdit`, `redoEdit`, `canUndo`, `canRedo`, `Ctrl+Z`/`Ctrl+Y`), while extracting pure grid view helpers into `utils/grid-view.util.ts` and `GridEditService` / `GridClipboardService` / `GridVirtualizationService`.
- **Expanded Generator Schematics**: Added `crud-grid`, `form`, and `theme` schematics and refined `ng-add`, `grid`, and `dashboard` generators.
- **Demo Sandbox Integration & Documentation**: Added live **StackBlitz**, **CodeSandbox**, and **CodePen** launchers (`SandboxBarComponent` / `SandboxLauncherService`) across all demo routes alongside dedicated demos, interactive configurations, and "How to Use" guides for all new components.
- **Complete Storybook Coverage**: Added Storybook stories and `argTypes` configurations for `MaskedInput`, `OtpInput`, `MarkdownEditor`, `TransferList`, `NgxMaskDirective`, `Paginator`, `FeatureTour`, all `ngx-core-components/unstyled` directives, `LocalePresetsAndRTL`, `DataGrid` power features, `GridFilterBuilder`, `GridStatusBar`, and previously uncovered chart & shared chart utility components.
- **Enterprise Theming, Shell, Inputs & Utilities**: Added `NgxThemeService` and `provideNgxTheme` with density/high-contrast CSS tokens, `themes/design-tokens.json`, `themes/tailwind-v4.css`, `NgxOverlayService`, `DialogService.confirm`/`prompt`, `AppShellComponent`, `CopyButtonComponent`, `LoadingOverlayDirective`, `CurrencyInputComponent`, `PhoneInputComponent`, `InlineEditComponent`, FormBuilder custom field registry (`provideNgxFormFields` / repeaters / `evaluateFormFormula` / `jsonSchemaToFormFields`), `DataGrid` `valueGetter` and `sizeColumnsToFit`, expanded typed harnesses (`ngx-core-components/testing`), `ng-update` migrations, DevEx artifacts (`web-types.json`, `vscode-html-custom-data.json`, `llms.txt`), SSR smoke check (`npm run ssr:check`), and npm `--provenance` publishing.

### Changed & Improved

- **100% `OnPush` Change Detection**: Migrated the remaining 41 library components to `ChangeDetectionStrategy.OnPush`.
- **`AIChatComponent` Security & Code Copy Hardening**: Replaced regex-chained syntax highlighting with a single-pass tokenizer and HTML-escaped message prose before restoring fenced/inline code blocks, keeping unescaped source code in `data-code` and adding image attachment `alt` text.
- **`DataGridComponent`, `FormDesignerComponent`, `GanttChartComponent`, & `SchedulerComponent` Modularization**: Extracted external `.html`/`.scss` files, sub-components (`grid-pagination`, `grid-context-menu`, `grid-column-chooser`, `grid-grouping-panel`, `grid-filter-popover`, `ngx-gantt-toolbar`, `ngx-gantt-tooltip`, `ngx-scheduler-toolbar`, demo `app-home-hero-art`), and pure helpers so every library and demo stylesheet fits cleanly under the `16 kB` component style budget with zero compiler warnings.
- **Deterministic IDs, Zoneless & SSR Readiness**: Replaced `Math.random()` DOM/internal ID generators across 15 files with deterministic monotonic counters, removed deprecated `{ allowSignalWrites: true }` flags, added `zoneless-smoke.spec.ts` (`provideExperimentalZonelessChangeDetection()`), and extended `npm run ssr:check` to verify server-side DI instantiation (`PLATFORM_ID = 'server'`) across core services with zero browser globals.
- **Stricter Quality, Accessibility & Coverage Gates**: Cleared all library-side keyboard/focus/label accessibility, `prefer-inject`, `array-type`, `no-inferrable-types`, `prefer-for-of`, `use-lifecycle-interface`, `no-empty-lifecycle-method`, `no-unused-expressions`, `no-useless-escape`, `no-empty-function` (non-spec), and debug `no-console` findings, promoted those rules to `error` in `eslint.config.js`, untracked generated `storybook-static` and `documentation.json`, and raised Karma global coverage floors to 50% statements, 30% branches, 28% functions, and 55% lines.

- **Accessibility, Focus Restoration & RTL**: Completed WCAG 2.2 AA focus restoration across `MenuComponent`, `ContextMenuComponent`, `DialogService`/`DialogContainerComponent`, `PopoverComponent`/`TooltipDirective`, `DrawerComponent`, `DatePickerComponent`, and `CarouselComponent`, extended RTL arrow-key mirroring across components, and ensured mobile/touch-target sizing.
- **Shared Chart Interactions (`chart-interactions.util.ts`)**: Consolidated chart focus, keyboard navigation, and synchronization helpers across chart widgets and `ChartBrushZoomComponent` / `ChartSyncGroupDirective`.
- **CVA Signal Reactivity**: Fixed computed value dependency tracking when switching between input bindings and `ControlValueAccessor` writes across `DropdownComponent`, `DatePickerComponent`, `OtpInputComponent`, `MaskedInputComponent`, and `MarkdownEditorComponent`.

## [0.3.34] - 2026-12-05

### Added

- **Data Visualization Enhancements**: Added hierarchical drill-down, zoom/pan, and location markers to `MapChoroplethComponent`, moving average and throughput calculations to `TokenStreamingChartComponent`, and `selectedCategory` signal model binding to `BarChartComponent` and `LineChartComponent`.
- **Data Grid Navigation & Context Menu**: Added keyboard boundary navigation and context menu enhancements across releases `0.3.23`–`0.3.34` along with expanded enterprise Form Builder fields (`FileUpload`, `TimePicker`, `DateRangePicker`, `FormDesigner`, async validation, and multi-step forms).

## [0.3.22] - 2026-07-16

### Added

- **API Reference**: Setup material-themed API docs using Compodoc with auto-deploy on GitHub Pages.
- **Developer Experience**: Added rich JSDoc inline IDE documentation to `DataGrid` and `FormBuilder` inputs/outputs.
- **Accessibility**: Added global `prefers-reduced-motion` and `forced-colors` high-contrast CSS overrides in `theme.css`.

### Fixed

- **CI/CD Hardening**: Resolved peer-dependency conflicts with `--legacy-peer-deps` flags across all workflows.
- **SSR Compatibility**: Wrapped `window` and `document` references in `BackToTopComponent` to prevent SSR/pre-render failures.

## [0.3.21] - 2026-07-14

### Added

- **VirtualListComponent**: Shipped high-performance list virtualization support with dynamic item templates, click event bindings, and viewport window mapping.
- **Internationalization (i18n)**: Shipped full internationalization support via `NGX_CORE_I18N` token and `provideNgxI18n()` configuration helper.

## [0.3.20] - 2026-06-29

### Added

- **Calendar**: Enhanced calendar component with range selection and month/year picker views.

## [0.3.19] - 2026-06-07

### Added

- **UI Enhancements**: Enhanced global component layout responsiveness and optimized in-app search functionality.

## [0.3.18] - 2026-06-05

### Added

- **TextBox**: Added built-in validation status indicators (success, error, warning) and refreshed component styling.

## [0.3.17] - 2026-06-05

### Added

- **Performance**: Integrated `size-limit` bundle tracking to monitor compile assets weight.

## [0.3.15] - 2026-06-03

### Added

- **Charts**: Enhanced visual styling, layouts, and interactivity controls across SVG charting components.

## [0.3.14] - 2026-06-01

### Added

- **New Chart Types**: Added Waterfall, Radial Bar, and Candlestick chart components.
- **Pie Chart**: Added export to CSV/PDF/Image functionality.
