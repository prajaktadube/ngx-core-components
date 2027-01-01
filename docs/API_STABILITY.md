# Public API Inventory & Stability Matrix (`v0.5.x`)

Inventory generated from `public-api.ts` files across the root entry point and all **14 secondary entry points** (`211` declared component/directive selectors).

## Entry Point Inventory

| Entry Point | Export Statements | Stability | Notes |
| --- | ---: | --- | --- |
| `ngx-core-components` | 215 | Stable (re-exports) | Aggregate root barrel; prefer secondary entry points for minimal bundles |
| `ngx-core-components/charts` | 166 | Stable (core) / Expanding (shared interactions) | 80 chart directories + shared export/accessibility helpers |
| `ngx-core-components/inputs` | 63 | Stable | Form controls with `ControlValueAccessor`; `QueryBuilderComponent` introduced in v0.5.2 |
| `ngx-core-components/grid` | 40 | Stable | `DataGrid`, `PivotGrid`, `TreeList`, `Spreadsheet`, `GridRemoteDataController` |
| `ngx-core-components/views` | 35 | Stable / Preview (new) | `Kanban`, `Scheduler`, `Calendar`, `PdfViewer`; `FlowEditor` (v0.5.2) & `DiffViewer` (v0.5.3) |
| `ngx-core-components/ai` | 26 | Preview | Prompt/Chat/Code/RAG components + `NgxAiStreamService` + `NgxWebLlmService` |
| `ngx-core-components/feedback` | 23 | Stable | Toast/Notification, Tour, Progress, Alert, Skeleton |
| `ngx-core-components/layout` | 13 | Stable | Dashboard Layout, Split Pane, Accordion, Drawer |
| `ngx-core-components/navigation` | 13 | Stable | Tabs, Breadcrumb, Menu, Stepper, Paginator |
| `ngx-core-components/buttons` | 11 | Stable | Button, SplitButton, Chips, SegmentedControl |
| `ngx-core-components/dialog` | 7 | Stable | `DialogService`, `NgxOverlayService` |
| `ngx-core-components/unstyled` | 5 | Preview | Headless primitives & theme-agnostic hooks |
| `ngx-core-components/i18n` | 4 | Stable | `NGX_CORE_I18N`, `NgxCoreI18nService`, `provideNgxI18n` (presets in `/i18n/locales`) |
| `ngx-core-components/barcodes` | 3 | Stable | Code 128-B SVG barcodes (ZXing-verified) |
| `ngx-core-components/testing` | 2 | Preview | Public testing harnesses |

## Key Providers

- `provideNgxTheme({ theme, density, highContrast })` (`ngx-core-components`)
- `provideNgxI18n(overrides)` (`ngx-core-components/i18n`)
- `provideNgxLocale(locale)` (`ngx-core-components/i18n/locales`)

## Persisted JSON Formats (Backward-Compatibility Policy)

| Format | Owner | Schema / Safety |
| --- | --- | --- |
| `FlowGraph` | `ngx-flow-editor` | JSON `{ nodes, edges }` parsed via `parseFlowGraph()`; rejects malformed payloads |
| `QueryGroup` | `ngx-query-builder` | Recursive `{ id, kind: 'group' \| 'rule', combinator, not?, items }`; escaped SQL/Mongo/OData/JSON-Logic exporters |
| Saved Grid Views | `ngx-data-grid` | Validated by `grid-saved-state.util.ts` schema checks |
| W3C DTCG Design Tokens | `themes/design-tokens.json` | Compatible with Tokens Studio for Figma (`https://tr.designtokens.org/format/`) |

## Experimental / Preview APIs (Subject to Refinement)

- **`FlowEditorComponent` collaborative transport adapter (`NgxFlowCollabAdapter`):** `BroadcastChannelCollabAdapter` ships as reference implementation; WebSocket/CRDT transport remains app-owned.
- **`FlowEditorComponent` directives (`flow-editor.directives.ts`):** Low-level composable directive API pending wider production feedback.
- **`NgxWebLlmService` (`ngx-core-components/ai`):** Browser capability-dependent (WebGPU required at runtime).
- **`ngx-core-components/unstyled` & `ngx-core-components/testing`:** Expanding surface area across `v0.5.x` releases.
