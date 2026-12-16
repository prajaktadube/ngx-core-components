# ngx-core-components

> Standalone Angular component library for data-rich applications, with interactive grids, native SVG charts, workflow views, and form controls.

[![npm version](https://img.shields.io/npm/v/ngx-core-components.svg)](https://www.npmjs.com/package/ngx-core-components)
[![npm downloads](https://img.shields.io/npm/dm/ngx-core-components.svg)](https://www.npmjs.com/package/ngx-core-components)
[![npm provenance](https://img.shields.io/badge/provenance-SLSA-brightgreen?logo=npm)](https://www.npmjs.com/package/ngx-core-components)
[![Snyk Package Health](https://snyk.io/advisor/npm-package/ngx-core-components/badge.svg)](https://snyk.io/advisor/npm-package/ngx-core-components)
[![Known Vulnerabilities](https://img.shields.io/snyk/vulnerabilities/npm/ngx-core-components)](https://security.snyk.io/package/npm/ngx-core-components)
[![CI](https://github.com/prajaktadube/ngx-core-components/actions/workflows/ci.yml/badge.svg)](https://github.com/prajaktadube/ngx-core-components/actions/workflows/ci.yml)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/ngx-core-components)](https://bundlephobia.com/package/ngx-core-components)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![StackBlitz](https://img.shields.io/badge/StackBlitz-Try_It_Live-blue?logo=stackblitz)](https://stackblitz.com/github/prajaktadube/ngx-core-components?file=projects%2Fdemo%2Fsrc%2Fapp%2Fapp.component.ts)

## Overview

- **Standalone & Signals-first** — Built with Angular `input()`, `output()`, `signal()`, `computed()`, `OnPush` change detection, and zoneless smoke verification
- **Tree-shakable** — 14 secondary entry points so applications bundle only what they import
- **Native SVG charts** — Zero D3 or Chart.js runtime dependencies
- **Themeable & localizable** — Runtime CSS custom properties (light/dark, density, high contrast) with Tailwind v4 & JSON tokens ([THEMING.md](THEMING.md)) and built-in i18n/RTL presets
- **SSR & Angular compatibility** — Supports the Angular 19–21 peer range with server-side DI (`npm run ssr:check`) and packed-consumer build verification; see [SUPPORT.md](SUPPORT.md)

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

| Entry point                      | Summary                                                                                                                                  |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `ngx-core-components`            | Primary entry (`TooltipDirective`, `PopoverComponent`, `NgxThemeService`, `provideNgxTheme`) plus re-exports                             |
| `ngx-core-components/charts`     | Native SVG charts (core, statistical, relational, financial, AI/ML, geospatial, and Gantt)                                               |
| `ngx-core-components/inputs`     | Form controls, Currency/Phone/InlineEdit, pickers, Form Builder (repeaters, formulas, custom registry, JSON Schema import)               |
| `ngx-core-components/grid`       | Data Grid (sort, filter, group, paginate, inline edit, `valueGetter`, `sizeColumnsToFit`, virtualization, export) and Pivot Grid         |
| `ngx-core-components/views`      | Tree View, List View, Kanban, Timeline, Scheduler, Virtual List, Org Chart, Calendar, JSON Viewer                                        |
| `ngx-core-components/layout`     | Card, Tab Strip, Accordion, Stepper, Splitter, Dashboard Layout, Carousel, Drawer                                                        |
| `ngx-core-components/buttons`    | Button, Button Group, Chip, Split Button, Dropdown Button, Speed Dial                                                                    |
| `ngx-core-components/feedback`   | Badge, Progress Bar, Skeleton, Notification, Alert, Avatar, Stat Card, Countdown, Empty State, Feature Tour, Copy Button, `[ngxLoading]` |
| `ngx-core-components/navigation` | App Shell, Breadcrumb, Menu, Command Palette, Context Menu, Back-to-Top, Paginator                                                       |
| `ngx-core-components/dialog`     | Programmatic `DialogService` (`confirm`, `prompt`), `NgxOverlayService`, and `DialogContainerComponent`                                  |
| `ngx-core-components/ai`         | AI Chat, Chat Widget, Prompt Editor, Code Editor, Audio Wave, Model Compare, RAG Inspector, Form Copilot                                 |
| `ngx-core-components/barcodes`   | QR Code and Code 128-B Barcode                                                                                                           |
| `ngx-core-components/i18n`       | Translation provider, built-in locale presets (`es`, `fr`, `de`, `ja`, `ar`), and RTL helpers                                            |
| `ngx-core-components/testing`    | Component test harnesses (`NgxComponentTestHarness`, Grid, Dropdown, DatePicker, Dialog, FormBuilder, Button, TextBox, TabStrip, etc.)   |
| `ngx-core-components/unstyled`   | Headless ARIA behavior directives (Switch, Dropdown, Accordion, Tabs, Dialog)                                                            |

## Documentation

- **[Live Sandbox Demo](https://prajaktadube.github.io/ngx-core-components/)** — Interactive component showcase
- **[Storybook Playground](https://prajaktadube.github.io/ngx-core-components/storybook/)** — Component stories, controls, and a11y checks
- **[Compodoc API Reference](https://prajaktadube.github.io/ngx-core-components/docs/)** — Classes, inputs, outputs, and type definitions
- **[Library Package README](projects/ngx-core-components/README.md)** — Detailed integration guides and API tables
- **[Theming](THEMING.md)** · **[Architecture](ARCHITECTURE.md)** · **[Support Policy](SUPPORT.md)** · **[Changelog](CHANGELOG.md)** · **[Roadmap](FEATURE_ROADMAP.md)** · **[Releasing](RELEASING.md)**

## Contributing & License

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) for workspace setup, build commands, and Karma tests. Issues and pull requests are tracked at [github.com/prajaktadube/ngx-core-components](https://github.com/prajaktadube/ngx-core-components).

Licensed under the [MIT License](LICENSE).
