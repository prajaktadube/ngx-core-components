# Accessibility Conformance Report (VPAT Baseline Template)

> **Important:** This document is a **baseline working template**, **NOT** a completed WCAG 2.2 AA certification. Complete manual screen-reader (NVDA / VoiceOver / JAWS) and `@axe-core/playwright` audits per component before submitting to enterprise procurement.

- **Product:** `ngx-core-components` (`v0.5.4`)
- **Evaluation Status:** Baseline automated E2E checks (`e2e/accessibility.spec.ts`) + token contrast gate (`scripts/check-token-contrast.mjs`). Full manual WCAG audit pending.
- **Last Automated Check:** `2027-01-02`

## Verified Automated Checks
| Check | Scope | Result |
| --- | --- | --- |
| `<main>` landmark, visible `<h1>`, named visible buttons, image `alt`, horizontal overflow (`≤16px`) | 7 flagship demo routes (`1440×900` desktop & `390×844` mobile Chromium) | Passed (`e2e/accessibility.spec.ts`) |
| Keyboard `Ctrl+K` open / `Escape` close Quick-Jump palette | Demo shell (desktop) | Passed (`e2e/accessibility.spec.ts`) |
| Semantic Light & Dark design token contrast (`≥4.5:1`) | `themes/design-tokens.json` (7 core pairs) | Passed (`scripts/check-token-contrast.mjs`) |
| `prefers-reduced-motion` & `forced-colors` media queries | `themes/theme.css` | Present |
| Chart container `aria-label` / `role="img"` audit | 80 chart directories | Partial — see [`CHART_PARITY.md`](CHART_PARITY.md) |
