# Contributing to ngx-core-components

Thank you for your interest in contributing to `ngx-core-components`! We want to make contributing to this project as easy and transparent as possible.

---

## 🛠️ Local Environment Setup

### 1. Prerequisites

Use **Node.js 22.13.0** and **npm 10.9+**. This is the workspace toolchain used by CI
and satisfies the Angular/ESLint tool requirements. The library's Angular peer
range is validated separately from this workspace requirement.

### 2. Clone and Install

Clone the repository and install the Node package dependencies:

```bash
git clone https://github.com/prajaktadube/ngx-core-components.git
cd ngx-core-components
npm ci
```

---

## 💻 Running the Project

### Start Live Demo Server

To serve the interactive demo app locally for testing your changes:

```bash
npm start
```

This runs `ng serve` and makes the application available at `http://localhost:4200/`.

### Watch Build Loop

To compile the library in watch mode so that the demo automatically updates as you make changes to library source code:

```bash
npm run watch
```

---

## 🧪 Testing and Verification

### Run Jasmine Unit Tests

We use **Karma** and **Jasmine** for unit testing. `npm test` is retained as an
alias for both suites; it runs the library and demo tests once in headless mode:

```bash
npm test
```

For watch mode, run one suite at a time:

```bash
npm run test:lib
npm run test:demo
```

### Production Package Compilation

To build the library and demo separately:

```bash
npm run build:lib
npm run build:demo
```

### CI Quality, Formatting, SSR, and Size Checks

Run the same verification gates enforced by `.github/workflows/ci.yml`:

```bash
npm run metadata:check
npm run lint
npm run format:check
npm run ssr:check
npm run size
npm run build-storybook
```

Karma coverage floors in `karma.conf.js` currently enforce at least **50% statements**, **30% branches**, **28% functions**, and **55% lines** globally.

To verify that the packed npm artifact resolves outside workspace TypeScript
aliases, install it in a temporary Angular consumer and run a production build:

```bash
npm run test:consumer
```

CI also runs this packed-consumer check for Angular 20 and 21 using the
`ANGULAR_MAJOR` environment variable. See [SUPPORT.md](SUPPORT.md) for the
validated versions and platform-status notes.

---

## 📐 Component Design & Architecture Conventions

When adding or modifying components, please adhere to our strict design standards:

1. **Signals-First**: Use the signals API for reactive programming. Use `input()` instead of `@Input()`, `output()` instead of `@Output()`, and `model()` for two-way bindings.
2. **OnPush Change Detection & Zoneless Compatibility**: Use `changeDetection: ChangeDetectionStrategy.OnPush` in component decorators and update reactive state via signals so components remain compatible with `provideExperimentalZonelessChangeDetection()`.
3. **No Direct DOM Access**: Do not reference `document` or `window` globally. Wrap browser-specific code in `afterNextRender()` or inject `PLATFORM_ID` to support Server-Side Rendering (SSR).
4. **Style with CSS Custom Properties**: Scope your component styling with CSS custom properties using the `--ngx-` prefix to allow theme customization. Add fallbacks, e.g. `color: var(--ngx-color-text, #0f172a)`.
5. **Implement Accessibility (a11y)**: Include keyboard navigation and ARIA attributes (`role`, `aria-expanded`, etc.) on all interactive components.
6. **Runtime Dependencies**: Avoid adding third-party runtime dependencies. Angular packages used by library code must be declared as peers.

---

## 📬 Pull Request Guidelines

1. **Branch Naming**: Use descriptive branch names like `feat/chart-hover` or `fix/tabs-focus`.
2. **Commit Messages**: Follow standard conventional commits format (e.g. `feat: add radial bar gradients`, `fix: correct gauge dial rotation`).
3. **Checklist**:
   - Verify that `npm run build`, `npm run metadata:check`, `npm run lint`, `npm run format:check`, and `npm run ssr:check` succeed cleanly.
   - Verify that `npm test` runs with 100% success and satisfies `karma.conf.js` coverage thresholds.
   - Verify `npm run size` and `npm run test:consumer`.
   - Check styling compatibility with light/dark theme CSS tokens.
   - Verify keyboard focus accessibility visual rings.
