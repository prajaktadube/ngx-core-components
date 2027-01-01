# Performance Benchmark Baseline

Reproducible production-build timings captured against the built demo app (`dist/demo`) served locally via `e2e/serve-demo.mjs` — **not** synthetic claims.

## Reproduce Locally

```bash
npm run build:demo
node scripts/bench-flagship.mjs
```

## Recorded Baseline (`2027-01-01T05:32:00.264Z`)

| Field | Value |
| --- | --- |
| OS | `win32 x64` |
| CPU | `13th Gen Intel(R) Core(TM) i7-1360P` (16 cores) |
| RAM | `16 GB` |
| Node.js | `v22.12.0` |
| Browser | `Chromium 161.0.8219.4` (headless Playwright) |
| Viewport | `1440×900` |

| Route | Action Measured | Initial Nav + Idle (ms) | Action (ms) | DOM Nodes | JS Heap (MB) |
| --- | --- | ---: | ---: | ---: | ---: |
| `/grid` | Demo initial load | 1173 | — | 1015 | 23.4 |
| `/flow-editor` | Switch to `Scale (120 Nodes)` tab | 709 | 126 | 1234 | 23.4 |
| `/diff-viewer` | Switch layout to `unified` | 696 | 15 | 551 | 23.4 |
| `/query-builder` | Demo initial load | 661 | — | 448 | 23.4 |

## Notes & Limitations

- Single-machine baseline; absolute numbers vary across CPU, GPU, and browser engines.
- `jsHeapMb` reflects `performance.memory.usedJSHeapSize` within the same headless browser context (treat as indicative rather than isolated peak memory).
- Track relative regressions between releases rather than comparing against unrelated machines.
- Future expansion: add isolated synthetic `10k` / `50k` row `DataGrid` and `PivotGrid` scroll/filter FPS benchmarks in CI.
