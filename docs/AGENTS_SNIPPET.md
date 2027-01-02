# AI Coding Agent Rules Snippet (`AGENTS.md` / `.cursor/rules`)

Copy this snippet into your application's `AGENTS.md` or `.cursor/rules` so AI assistants generate accurate `ngx-core-components` code on the first try.

```markdown
## ngx-core-components Conventions
- Import from secondary entry points (`ngx-core-components/grid`, `/inputs`, `/views`, `/charts`, `/dialog`, `/feedback`, `/layout`, `/navigation`, `/buttons`, `/ai`, `/i18n`, `/testing`), not the root barrel when optimizing bundle size.
- Components are standalone, Signals-first, and `OnPush` (Angular 19–21). Do not add NgModules.
- Bootstrap globals with `provideNgxCore({ theme, i18n, cspNonce })` from `ngx-core-components`.
- `QueryBuilder`: use `queryToSqlParameterized(ast, { dialect })` for backend SQL execution; validate with `validateQueryAst()`.
- `FlowEditor`: exports, drafts, and collab broadcasts scrub secrets via `redactFlowSecrets()`; pass ID-only `secretRef` fields.
- `DataGrid` remote mode: pair `(dataStateChange)` with `GridRemoteDataController<T>` (supports cancellation, LRU/TTL cache, `refresh()`, `retry()`, and `invalidateCache()`).
- SSR: guard `localStorage`, `window.open`, PDF blob URLs, and canvas pan/zoom behind browser platform checks.
- Machine-readable references shipped in the package: `llms.txt`, `llms-full.txt`, `web-types.json`, `vscode-html-custom-data.json`.
```
