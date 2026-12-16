# Support and compatibility

## Angular and Node.js

The package peer range is declared in
[`projects/ngx-core-components/package.json`](projects/ngx-core-components/package.json).
The clean-consumer smoke test builds the library, packs it, installs the tarball
without workspace aliases, imports all 14 secondary entry points, type-checks a
standalone Angular consumer, and runs a production build. It also exercises the
`TextBoxComponent` ControlValueAccessor through `FormsModule` and `ngModel`.

| Angular major | Consumer result | Angular / CLI / TypeScript | Local test Node.js |
| ------------- | --------------- | -------------------------- | ------------------ |
| 19            | Passed          | 19.2.20 / 19.2.23 / 5.7.3  | 22.12.0            |
| 20            | Passed          | 20.3.36 / 20.3.43 / 5.9.3  | 22.12.0            |
| 21            | Passed          | 21.2.27 / 21.2.33 / 5.9.3  | 22.12.0            |

All three local runs included the `ngModel` form-control check. CI repeats the
matrix using the Node.js version pinned in [`.nvmrc`](.nvmrc), currently
22.13.0. The local environment was Node.js 22.12.0, below the declared minimum,
so those runs do not replace CI verification at the supported minimum.

Run the default Angular 19 packed-consumer check with:

```bash
npm run test:consumer
```

The CI compatibility matrix additionally sets `ANGULAR_MAJOR=20` and
`ANGULAR_MAJOR=21`.

## Platform and accessibility status

| Capability                | Status                                                                                   |
| ------------------------- | ---------------------------------------------------------------------------------------- |
| Server-side rendering     | Verified module evaluation and server-side DI (`PLATFORM_ID = 'server'`) across all 15 FESM2022 bundles with zero browser globals (`npm run ssr:check`); full HTML rendering (`renderApplication`) depends on host SSR setup |
| Hydration                 | Not assessed                                                                             |
| Zoneless Angular          | Smoke-tested with `provideExperimentalZonelessChangeDetection()` (`zoneless-smoke.spec.ts`) across representative interactive components, `DialogService`, and `NgxThemeService` |
| Accessibility conformance | Not audited for WCAG conformance                                                         |

Individual components include keyboard, labeling, and assistive-technology
behavior, but support varies by component. Consult each component's demo and
API documentation; do not treat this status table as a replacement for
component-level testing.
