# AGENTS — Repo Guidance for AI Coding Agents

Purpose: quick, actionable instructions so an AI agent can be productive in this workspace.

1. Quick commands

- Start demo app: `npm start` (runs `ng serve` — serves `projects/demo`).
- Run tests: `npm test` (one-shot Karma + Jasmine suites for library and demo).
- Run individual suites: `npm run test:lib` or `npm run test:demo` (watch mode).
- Build library and demo: `npm run build` (`build:lib` builds `ngx-core-components` and regenerates DevEx artifacts; `build:demo` builds the demo app).
- Watch builds: `npm run watch` (incremental dev builds).
- Lint and formatting: `npm run lint` (ESLint) and `npm run format:check` (Prettier).
- Package, SSR, size, and consumer checks: `npm run metadata:check`, `npm run ssr:check`, `npm run size`, `npm run test:consumer`, `npm run build-storybook`.

2. Key locations

- Demo app: `projects/demo` — served by `ng serve` and contains interactive examples.
- Library source: `projects/ngx-core-components/src` — public exports in `projects/ngx-core-components/src/public-api.ts`.
- Workspace config: `angular.json` — build/serve/test targets and architect settings.

3. Conventions & notes for agents

- Use `npm` scripts from the workspace root (package.json). Prefer `ng` targets defined in `angular.json` when needing per-project builds.
- Tests run with Karma; CI may rely on ChromeHeadless. Don't change CI-related configs without checking `karma.conf.js` or existing CI scripts.
- The library is packaged with `ng-packagr` entrypoints under each subpackage (see `ng-package.json` files).
- Keep changes minimal and localized. Follow existing export and public-api patterns when adding new public symbols.

4. Useful links

- Project README: see [README.md](README.md)
- Package manifest: [package.json](package.json)
