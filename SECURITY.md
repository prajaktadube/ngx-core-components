# Security Policy

## Supported Versions

We actively support and patch security issues in the following versions of `ngx-core-components`:

| Version | Supported |
| ------- | --------- |
| 0.5.x   | ✅ Yes    |
| < 0.5.x | ❌ No     |

Please upgrade to the latest patch release of the `0.5.x` branch to receive all security fixes.

## Reporting a Vulnerability

We take the security of `ngx-core-components` seriously. If you find a security vulnerability, please do **NOT** open a public issue. Instead, report it privately via **GitHub Security Advisories** ("Security" → "Report a vulnerability" on https://github.com/prajaktadube/ngx-core-components).

### What to Include in a Report

- A clear description of the vulnerability and its potential impact.
- Step-by-step instructions to reproduce the behavior (ideally with a minimal StackBlitz or reproduction repository).
- Details of the environment (Angular version, browser, OS) where it was tested.

## Vulnerability Disclosure Process

1. We aim to acknowledge receipt of your report within 48 hours.
2. We investigate the issue and coordinate a fix privately.
3. We aim to release a patched version within 14 days of confirmation.
4. A public security advisory is published once the fix ships, crediting the reporter unless anonymity is requested.

## Enterprise Security Posture & CSP Notes

- **Zero runtime UI dependencies:** `projects/ngx-core-components/package.json` depends only on `tslib` plus Angular peer packages (`@angular/common`, `@angular/core`, `@angular/forms`).
- **Safe rendering & URL guards:**
  - `PdfViewerComponent` validates URLs through `sanitizePdfResourceUrl()` (`https:` / `http:` / `blob:` / `data:application/pdf` allowlist).
  - `ChartExportService` escapes HTML via `escapeChartHtml()` and clears `window.opener = null` on print windows.
  - `TiledWebMapComponent` clears `opener = null` and revokes generated blob URLs.
  - `RichTextEditor` / `MarkdownEditor` sanitize HTML via AST/allowlist logic without `eval()`.
- **Parameterized queries & secret redaction:**
  - `QueryBuilder` exports parameterized SQL via `queryToSqlParameterized()` (`$1`, `?`, `@p1`) so user values never interpolate into SQL text.
  - `FlowEditor` provides `redactFlowSecrets()` and `redactErrorMessage()` to keep raw secrets out of exports, drafts, and logs.
- **CSV / formula-injection protection:** `ChartDataTableComponent`, `DataGrid`, `Spreadsheet`, and `Gantt` CSV exporters quote/escape values cleanly; consumers should still verify downstream spreadsheet import policies.
- **Strict CSP:** Avoid `'unsafe-eval'`; Angular runtime styles can use `CSP_NONCE` where configured in host applications.
- **SBOM:** Generate a CycloneDX 1.5 SBOM anytime with `node scripts/generate-sbom.mjs`.
