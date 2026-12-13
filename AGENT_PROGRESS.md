# Agent progress — ngx-core-components handoff

## Completed in this pass

- Replaced the push-to-main npm publishing workflow with a release workflow.
  It supports pushed tags and a **Run workflow** button in GitHub Actions; the
  manual run bumps and commits the requested package version to the selected
  branch, runs all checks, publishes the verified tarball, and creates the
  GitHub Release behind the `npm-release` GitHub environment.
- Configured CI to run on pushes to every branch, as well as pull requests
  targeting `main` or `master`. A local commit triggers CI once pushed.
- Aligned the workspace Node/npm requirements, ESLint major, Angular Forms peer
  dependency, CI build/test scripts, and release documentation. Removed
  `--legacy-peer-deps`; an isolated clean `npm ci` now succeeds.
- Added a packed-consumer smoke test that builds the library, packs it, checks
  all 14 secondary entry points and the theme asset, then type-checks and
  production-builds a consumer without workspace aliases. The consumer also
  checks `TextBoxComponent` with `FormsModule` and `ngModel`.
- Verified the packed consumer locally against Angular 19, 20, and 21. Exact
  resolved Angular / CLI / TypeScript versions and the local Node version are
  recorded in [SUPPORT.md](SUPPORT.md). CI is configured to repeat the matrix
  using the Node version from `.nvmrc`.
- Made `npm test` run both one-shot suites and added separate watch-mode and
  CI-mode scripts. Fixed the data-grid row-reorder destination index.
- Made home journey cards reference the demo navigation catalogue by path,
  added a lookup helper and route/catalogue tests, and removed unverified
  performance numbers from the home page.
- Added explicit support-status documentation and a baseline-aware changed-file
  formatting check so existing formatting debt does not block unrelated edits.

## Verification results

| Command                                          | Result                                                                                       |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `npm run metadata:check`                         | Passed; package metadata and 14 secondary entry points are consistent.                       |
| `npm test`                                       | Passed; library 476/476 and demo 172/172.                                                    |
| `npm run test:consumer`                          | Passed on Angular 19.2.20 / CLI 19.2.23 / TypeScript 5.7.3.                                  |
| `$env:ANGULAR_MAJOR='20'; npm run test:consumer` | Passed on Angular 20.3.36 / CLI 20.3.43 / TypeScript 5.9.3.                                  |
| `$env:ANGULAR_MAJOR='21'; npm run test:consumer` | Passed on Angular 21.2.27 / CLI 21.2.33 / TypeScript 5.9.3.                                  |
| `npm ci` in an isolated temporary directory      | Passed; 1,480 packages installed from the lockfile.                                          |
| `npm run build:demo`                             | Passed; reports existing component-style budget warnings for the grid, Gantt, and scheduler. |
| `npm run build-storybook`                        | Passed. Generated Storybook artifacts were removed/restored after validation.                |
| `npm run size`                                   | Passed all configured entry-point budgets.                                                   |
| `npm run lint`                                   | Exit code 0; 0 errors and 3,891 warnings remain.                                             |
| Changed-source format check                      | Passed; explicitly skipped files that were already unformatted in the baseline.              |
| `npm run format:check`                           | Still fails on broad pre-existing formatting debt across demo and library files.             |

Local validation used Node.js 22.12.0, below the declared `>=22.13.0` floor.
The isolated install and compatibility builds passed with engine warnings; the
GitHub workflows are configured to use Node.js 22.13.0 from `.nvmrc`. CI has
not yet run in this session.

## Deferred handoff work

- Finish consolidating chart taxonomy and all demo discovery metadata into one
  maintained catalogue source.
- Complete the visual/design-reference review of the home page and manually
  verify responsive breakpoints, keyboard navigation, focus, contrast, and
  reduced motion in a browser.
- Apply a consistent live-preview/configuration/code/API pattern to the
  priority component pages (Data Grid, Gantt, Charts, Form Builder, and inputs).
- Expand Storybook with functioning global controls, representative interaction
  tests, and accessibility checks; this pass only verified the static build.
- Add reproducible Data Grid, Gantt, and Charts performance benchmarks and
  document adoption signals; no new performance claims were made.
- Audit the full Compodoc/API-link and adoption documentation path.
- SSR, hydration, zoneless, and library-wide WCAG support remain unassessed and
  are documented as such in [SUPPORT.md](SUPPORT.md).

No npm publication, Git push, tag creation, release, or deployment was performed.
