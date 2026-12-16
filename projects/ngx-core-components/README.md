# ngx-core-components

> Angular 19–21 standalone UI component library built with Signals and `OnPush` change detection — including Data Grid, Gantt Chart, native SVG charts, workflow views, AI components, and form controls.

[![npm version](https://img.shields.io/npm/v/ngx-core-components.svg)](https://www.npmjs.com/package/ngx-core-components)
[![npm downloads](https://img.shields.io/npm/dm/ngx-core-components.svg)](https://www.npmjs.com/package/ngx-core-components)
[![npm provenance](https://img.shields.io/badge/provenance-SLSA-brightgreen?logo=npm)](https://www.npmjs.com/package/ngx-core-components)
[![Snyk Package Health](https://snyk.io/advisor/npm-package/ngx-core-components/badge.svg)](https://snyk.io/advisor/npm-package/ngx-core-components)
[![Known Vulnerabilities](https://img.shields.io/snyk/vulnerabilities/npm/ngx-core-components)](https://security.snyk.io/package/npm/ngx-core-components)
[![CI](https://github.com/prajaktadube/ngx-core-components/actions/workflows/ci.yml/badge.svg)](https://github.com/prajaktadube/ngx-core-components/actions/workflows/ci.yml)
[![Bundle Size](https://img.shields.io/bundlephobia/minzip/ngx-core-components)](https://bundlephobia.com/package/ngx-core-components)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/prajaktadube/ngx-core-components/blob/main/LICENSE)
[![StackBlitz](https://img.shields.io/badge/StackBlitz-Try_It_Live-blue?logo=stackblitz)](https://stackblitz.com/github/prajaktadube/ngx-core-components?file=projects%2Fdemo%2Fsrc%2Fapp%2Fapp.component.ts)

## Overview

- **Standalone & Signals-first** — Built with `input()`, `output()`, `signal()`, `computed()`, and `OnPush` change detection (no `NgModule`s)
- **Tree-shakable** — 14 secondary entry points so your bundle includes only what you import
- **Native SVG charts** — Zero D3 or Chart.js runtime dependencies
- **Explicit runtime contract** — Angular packages (`@angular/common`, `@angular/core`, `@angular/forms`) are peers (`^19.0.0 || ^20.0.0 || ^21.0.0`) with `tslib` as the only runtime dependency
- **Themeable & localizable** — CSS custom properties (`ngx-core-components/themes/theme.css`) and built-in i18n presets (`ngx-core-components/i18n`)

## Installation

```bash
npm install ngx-core-components
```

## Entry Points

Import from focused secondary entry points for optimal tree-shaking:

```typescript
import { BarChartComponent, GanttChartComponent } from 'ngx-core-components/charts';
import { TextBoxComponent, DropdownComponent } from 'ngx-core-components/inputs';
import { DataGridComponent } from 'ngx-core-components/grid';
import { TreeViewComponent, KanbanComponent } from 'ngx-core-components/views';
import { CardComponent, SplitterComponent } from 'ngx-core-components/layout';
import { ButtonComponent } from 'ngx-core-components/buttons';
import { BadgeComponent, NotificationService } from 'ngx-core-components/feedback';
import { BreadcrumbComponent, MenuComponent } from 'ngx-core-components/navigation';
import { DialogService } from 'ngx-core-components/dialog';
import { AIChatComponent } from 'ngx-core-components/ai';
import { QrCodeComponent, BarcodeComponent } from 'ngx-core-components/barcodes';
import { provideNgxI18n } from 'ngx-core-components/i18n';
import { NgxComponentTestHarness } from 'ngx-core-components/testing';
import { NgxHeadlessSwitchDirective } from 'ngx-core-components/unstyled';
```

The root [README](../../README.md) is the source of truth for the complete component list across all entry points (plus primary-entry `TooltipDirective`, `PopoverComponent`, `NgxThemeService`, and `provideNgxTheme`).

## Quick Start (Reactive Forms)

Inputs implementing `ControlValueAccessor` work directly with Angular Reactive Forms and `ngModel`:

```typescript
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TextBoxComponent } from 'ngx-core-components/inputs';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, TextBoxComponent],
  template: `
    <form [formGroup]="form">
      <ngx-textbox formControlName="email" label="Email" type="email" />
    </form>
  `,
})
export class ProfileFormComponent {
  readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true }),
  });
}
```

## Integration Notes

- **Theming**: Import the default token sheet (`ngx-core-components/themes/theme.css`), optional Tailwind v4 bridge (`ngx-core-components/themes/tailwind-v4.css`), or configure runtime light/dark/density/high-contrast modes with `NgxThemeService` / `provideNgxTheme`. See the [Theming Guide](https://github.com/prajaktadube/ngx-core-components/blob/main/THEMING.md).
- **Internationalization (`ngx-core-components/i18n`)**: Use `provideNgxI18n(partialOverrides)` or `provideNgxLocale('es' | 'fr' | 'de' | 'ja' | 'ar')` to customize component labels and RTL support.
- **Overlays & Dialogs (`ngx-core-components/dialog`)**: Use `DialogService` (`open`, `confirm`, `prompt`) and `NgxOverlayService` for focus-managed modal and overlay stacking.
- **Testing (`ngx-core-components/testing`)**: Use `NgxComponentTestHarness` and typed harnesses (`NgxDataGridHarness`, `NgxDropdownHarness`, `NgxDatePickerHarness`, `NgxDialogHarness`, `NgxFormBuilderHarness`, `NgxButtonHarness`, `NgxTextBoxHarness`, `NgxMultiSelectHarness`, `NgxTabStripHarness`, `NgxPaginatorHarness`, `NgxStepperHarness`, `NgxDrawerHarness`, `NgxNotificationHarness`) in consumer specs.
- **SSR & Zoneless**: All 15 FESM2022 bundles pass module evaluation and server-side DI checks (`PLATFORM_ID = 'server'`) via `npm run ssr:check`, and core interactive components are smoke-tested with `provideExperimentalZonelessChangeDetection()`. Guard browser-only consumer code (clipboard, storage, direct DOM access) with Angular's `isPlatformBrowser(inject(PLATFORM_ID))`. See [Support Status](https://github.com/prajaktadube/ngx-core-components/blob/main/SUPPORT.md).

## Documentation & Playground

- **[Live Sandbox Demo](https://prajaktadube.github.io/ngx-core-components/)** — Explore and test components interactively
- **[Storybook Playground](https://prajaktadube.github.io/ngx-core-components/storybook/)** — Browse stories, controls, and accessibility checks
- **[Compodoc API Reference](https://prajaktadube.github.io/ngx-core-components/docs/)** — Complete inputs, outputs, methods, and type definitions

## License

MIT
