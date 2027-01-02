# ngx-core-components

> Standalone Angular component library for data-rich applications, with interactive grids, native SVG charts, workflow views, and form controls.

[![npm version](https://img.shields.io/npm/v/ngx-core-components.svg)](https://www.npmjs.com/package/ngx-core-components)
[![npm downloads](https://img.shields.io/npm/dm/ngx-core-components.svg)](https://www.npmjs.com/package/ngx-core-components)
[![npm provenance](https://img.shields.io/badge/provenance-SLSA-brightgreen?logo=npm)](https://www.npmjs.com/package/ngx-core-components)
[![Snyk Security](https://img.shields.io/badge/security-snyk_advisor-4C4A73?logo=snyk)](https://security.snyk.io/package/npm/ngx-core-components)
[![CI](https://github.com/prajaktadube/ngx-core-components/actions/workflows/ci.yml/badge.svg)](https://github.com/prajaktadube/ngx-core-components/actions/workflows/ci.yml)
[![Bundle Size](https://img.shields.io/badge/bundlephobia-tree--shakable-0ea5e9)](https://bundlephobia.com/package/ngx-core-components)
[![Angular](https://img.shields.io/badge/Angular-19--21-dd0031?logo=angular)](SUPPORT.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![StackBlitz](https://img.shields.io/badge/StackBlitz-Try_It_Live-blue?logo=stackblitz)](https://stackblitz.com/github/prajaktadube/ngx-core-components?file=projects%2Fdemo%2Fsrc%2Fapp%2Fapp.component.ts)

## Overview

- **Standalone & Signals-first** — Built with Angular `input()`, `output()`, `signal()`, `computed()`, `OnPush` change detection, and zoneless smoke verification
- **Tree-shakable** — 14 secondary entry points so applications bundle only what they import
- **Zero-dependency enterprise suite** — Data Grid, Pivot Grid, TreeList, Spreadsheet, PDF Viewer, Flow Editor, Query Builder, Diff Viewer, native SVG charts, and Enterprise Gantt Studio with no runtime dependencies beyond `tslib`
- **Unified bootstrap config** — `provideNgxCore({ theme, i18n, cspNonce, iconPrefix, defaultPageSize, onAuditEvent })` for clean multi-brand enterprise setup
- **Themeable & localizable** — Runtime CSS custom properties (light/dark, density, high contrast, print) with Tailwind v4 & JSON tokens ([THEMING.md](THEMING.md)), WCAG AA contrast gate, and built-in i18n/RTL presets
- **SSR & Angular compatibility** — Supports the Angular 19–21 peer range with server-side DI (`npm run ssr:check`) and packed-consumer build verification; see [SUPPORT.md](SUPPORT.md)

## Why `ngx-core-components`?

| Capability | `ngx-core-components` | Typical Commercial Suites (AG Grid / Kendo / Bryntum) |
| --- | --- | --- |
| **License & Cost** | **MIT (\$0, unlimited seats)** | Paid per-developer / per-deployment enterprise tiers |
| **Runtime Dependencies** | **`tslib` only** (zero UI framework deps) | Varying external packages |
| **Angular Architecture** | Standalone, Signals-first, `OnPush`, Zoneless-ready (19–21) | Mixed legacy/standalone APIs |
| **Built-In Studios** | Data Grid + Spreadsheet + Flow Editor + Query Builder + Diff Viewer + Gantt + Scheduler + PDF Viewer + 80 SVG Charts + AI Suite | Usually sold as separate products or add-ons |
| **Tree-Shaking** | 14 secondary entry points + `"sideEffects": false` | Varies by package |
| **Supply Chain** | SLSA npm `--provenance`, CycloneDX SBOM, `llms-full.txt` | Varies |

See [docs/COMPETITOR_MIGRATION.md](docs/COMPETITOR_MIGRATION.md) for side-by-side mapping tables and [docs/REBRANDING_GUIDE.md](docs/REBRANDING_GUIDE.md) to white-label in 10 lines of CSS.

## Live Previews

| Landing Page & Component Directory | Flow Editor (Workflow & Circuit Studios) |
| --- | --- |
| ![Landing Page](docs/assets/preview-home.png) | ![Flow Editor](docs/assets/preview-flow-editor.png) |

| Data Grid Enterprise | Diff Viewer (Text / JSON) |
| --- | --- |
| ![Data Grid](docs/assets/preview-data-grid.png) | ![Diff Viewer](docs/assets/preview-diff-viewer.png) |

![Query Builder](docs/assets/preview-query-builder.png)

## Installation

```bash
npm install ngx-core-components
```

## Quick Start

Import standalone components directly from their secondary entry points:

```typescript
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TextBoxComponent } from 'ngx-core-components/inputs';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, TextBoxComponent],
  template: `<ngx-textbox [formControl]="name" label="Name" />`,
})
export class ProfileComponent {
  name = new FormControl('', { nonNullable: true });
}
```

For design tokens and dark mode overrides, see [THEMING.md](THEMING.md).

## Components

| Entry point                      | Summary                                                                                                                                                                                                                                 |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ngx-core-components`            | Primary entry (`TooltipDirective`, `PopoverComponent`, `NgxThemeService`, `provideNgxTheme`) plus re-exports                                                                                                                            |
| `ngx-core-components/charts`     | Native SVG charts (core, statistical, relational, financial, AI/ML, geospatial) and enterprise Gantt (auto-schedule, WBS, resources, export)                                                                                            |
| `ngx-core-components/inputs`     | Form controls, Query Builder (SQL/Mongo/OData/JSON-Logic), Kendo-style Date/DateTime/Range/Time pickers, DropDownTree, MultiColumnComboBox, Form Builder                                                                                |
| `ngx-core-components/grid`       | Data Grid, Pivot Grid, hierarchical TreeList (TreeGrid), and Excel-like Spreadsheet (formulas, cell ranges, sheets, copy/paste)                                                                                                         |
| `ngx-core-components/views`      | Flow Editor (workflow studio, AI Model Builder, Call Center IVR, Circuit DC simulator, virtualization, Mermaid/n8n/BPMN), Tree View, List View, Kanban, Timeline, Scheduler, Virtual List, Org Chart, Calendar, JSON Viewer, PDF Viewer |
| `ngx-core-components/layout`     | Card, Tab Strip, Accordion, Stepper, Splitter, Dashboard Layout, Carousel, Drawer                                                                                                                                                       |
| `ngx-core-components/buttons`    | Button, Button Group, Chip, Split Button, Dropdown Button, Speed Dial                                                                                                                                                                   |
| `ngx-core-components/feedback`   | Badge, Progress Bar, Skeleton, Notification, Alert, Avatar, Stat Card, Countdown, Empty State, Feature Tour, Copy Button, `[ngxLoading]`                                                                                                |
| `ngx-core-components/navigation` | App Shell, Breadcrumb, Menu, Command Palette, Context Menu, Back-to-Top, Paginator                                                                                                                                                      |
| `ngx-core-components/dialog`     | Programmatic `DialogService` (`confirm`, `prompt`), `NgxOverlayService`, and `DialogContainerComponent`                                                                                                                                 |
| `ngx-core-components/ai`         | AI Chat (PII guard, branching), Chat Widget, Prompt Editor (A/B diff, JSON Schema), Code Editor (LCS hunk diff), RAG Inspector (budget, citations), SSE streaming                                                                       |
| `ngx-core-components/barcodes`   | QR Code and Code 128-B Barcode                                                                                                                                                                                                          |
| `ngx-core-components/i18n`       | Translation provider, built-in locale presets (`es`, `fr`, `de`, `ja`, `ar`), and RTL helpers                                                                                                                                           |
| `ngx-core-components/testing`    | Component test harnesses (`NgxComponentTestHarness`, Grid, Dropdown, DatePicker, Dialog, FormBuilder, Button, TextBox, TabStrip, etc.)                                                                                                  |
| `ngx-core-components/unstyled`   | Headless ARIA behavior directives (Switch, Dropdown, Accordion, Tabs, Dialog)                                                                                                                                                           |

## Documentation

- **[Live Sandbox Demo](https://prajaktadube.github.io/ngx-core-components/)** — Interactive component showcase
- **[Storybook Playground](https://prajaktadube.github.io/ngx-core-components/storybook/)** — Component stories, controls, and a11y checks
- **[Compodoc API Reference](https://prajaktadube.github.io/ngx-core-components/docs/)** — Classes, inputs, outputs, and type definitions
- **[Library Package README](projects/ngx-core-components/README.md)** — Detailed integration guides and API tables
- **[Theming](THEMING.md)** · **[Rebranding](docs/REBRANDING_GUIDE.md)** · **[Migration](MIGRATION.md)** · **[Security & CSP](SECURITY.md)** · **[Architecture](ARCHITECTURE.md)** · **[Support Policy](SUPPORT.md)** · **[API Stability](docs/API_STABILITY.md)** · **[Enterprise Roadmap](ENTERPRISE_ROADMAP.md)** · **[AI Agents Rules](docs/AGENTS_SNIPPET.md)** · **[Changelog](CHANGELOG.md)** · **[Releasing](RELEASING.md)**

## Contributing, Sustainability & License

- **Community & Q&A:** [GitHub Discussions](https://github.com/prajaktadube/ngx-core-components/discussions) · [Issues](https://github.com/prajaktadube/ngx-core-components/issues) · [RFCs](rfcs/README.md) · [Adopters](ADOPTERS.md)
- **Sustainability:** The core library is **MIT-licensed and free forever** for personal and commercial use. Organizations needing dedicated enterprise support, custom component integration, or SLA backing can reach out via GitHub Discussions or repository issues.
- **Contributing:** See [CONTRIBUTING.md](CONTRIBUTING.md) for workspace setup, build commands, and Karma/Playwright tests.

Licensed under the [MIT License](LICENSE).
