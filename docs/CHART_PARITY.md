# Chart Interaction & Accessibility Parity Audit

Generated from static analysis of `projects/ngx-core-components/charts/` (**80** chart component directories, excluding `shared/`). This document tracks real coverage without claiming blanket conformance.

## Measured Coverage Matrix

| Capability | Covered | Percentage | Notes |
| --- | ---: | ---: | --- |
| `ChartAccessibleMarkDirective` / `buildMarkAriaLabel` | 62 / 80 | 77.5% | Reusable mark-level labels and keyboard focus helper |
| `ChartExportMenuComponent` (CSV/SVG/PNG/Print) | 57 / 80 | 71.3% | Localized export menu |
| Explicit `aria-label` in chart source | 29 / 80 | 36.3% | Remaining 51 directories rely on mark directive or need container `aria-label` |
| SVG `<title>` / `<desc>` | 26 / 80 | 32.5% | Screen-reader summary elements |
| Direct `keydown` handlers | 5 / 80 | 6.3% | Focused keyboard interaction still expanding across chart families |
| Explicit `role="img"` | 1 / 80 | 1.3% | Target for container semantics standardization in future `v0.5.x` releases |
| `ChartTooltipService` built-in usage | 0 / 80 | 0% | Exported as composable shared service in `charts/shared/` |
| `ChartBrushZoomComponent` built-in usage | 0 / 80 | 0% | Exported as composable wrapper in `charts/shared/` |
| `ChartSyncGroupDirective` built-in usage | 0 / 80 | 0% | Exported as composable directive in `charts/shared/` |

## Recommended Chart Parity Checklist

1. **Container semantics:** Ensure every chart root SVG/container sets `role="img"` (or `role="group"` when interactive) and a meaningful `aria-label` or `<title>`.
2. **Keyboard & focus:** Wire `ChartAccessibleMarkDirective` (`tabindex="0"`, Enter/Space/Arrow navigation) on the remaining 18 chart directories.
3. **Tooltip & selection parity:** Standardize hover + focus tooltip triggers through `ChartTooltipService` and expose selected data via signals.
4. **Accessible data alternative:** Pair data-dense visualizations with CSV export (`ChartExportMenuComponent`) or an accompanying summary/table toggle in consumer apps.
5. **Color-vision & high contrast:** Avoid encoding series meaning solely by red/green hue; pair strokes, dashes, markers, or pattern fills and verify under `highContrast: true` theme mode.

## Directories Without Explicit `aria-label` (Audit Baseline)

51 directories flagged for follow-up container `aria-label` standardization:

`adjacency-matrix`, `arc-diagram`, `area-chart`, `area-range-chart`, `area-spline-range-chart`, `bubble-chart`, `bullet-chart`, `calendar-heatmap`, `candlestick-chart`, `chord-diagram`, `column-pyramid-chart`, `column-range-chart`, `combo-chart`, `dependency-wheel`, `geo-heatmap`, `heatmap-chart`, `heikin-ashi-chart`, `histogram`, `hlc-chart`, `hollow-candlestick-chart`, `kagi-chart`, `lollipop-chart`, `map-bubble`, `map-line-point`, `marimekko-chart`, `nested-donut-chart`, `network-graph`, `ohlc-chart`, `org-chart`, `packed-bubble-chart`, `parallel-coordinates`, `pareto-chart`, `pictorial-chart`, `pie-chart`, `point-figure-chart`, `polar-area-chart`, `pyramid-chart`, `radar-chart`, `radial-bar-chart`, `range-bar-chart`, `renko-chart`, `ridgeline-chart`, `sankey-chart`, `slope-chart`, `step-line-chart`, `sunburst-chart`, `timeline-chart`, `treemap-chart`, `waterfall-chart`, `wind-rose`, `word-cloud`.
