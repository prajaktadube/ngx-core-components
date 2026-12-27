import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { GridRangeChartType } from '../../models';

export interface GridChartDatum {
  label: string;
  value: number;
}

export interface GridChartSeries {
  name: string;
  data: GridChartDatum[];
}

const PALETTE = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6', '#f97316'];

/**
 * Integrated zero-dependency SVG chart panel supporting single- and multi-series
 * visualization directly from a selected DataGrid range.
 */
@Component({
  selector: 'ngx-grid-range-chart',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grc-panel" role="dialog" aria-label="Integrated Range Chart">
      <div class="grc-header">
        <div class="grc-title-wrap">
          <span class="grc-title">📈 {{ title() || 'Range Chart' }}</span>
          <span class="grc-sub">{{ primaryData().length }} points · {{ activeSeries().length }} series</span>
        </div>
        <div class="grc-controls">
          @for (t of chartTypes; track t) {
            <button type="button" class="grc-type-btn" [class.active]="activeType() === t" (click)="activeType.set(t)">
              {{ t }}
            </button>
          }
          <button type="button" class="grc-close" aria-label="Close chart" (click)="closed.emit()">×</button>
        </div>
      </div>

      @if (activeSeries().length > 1) {
        <div class="grc-series-legend">
          @for (s of activeSeries(); track s.name; let si = $index) {
            <span class="grc-legend-item">
              <span class="grc-dot" [style.background]="colorAt(si)"></span>
              {{ s.name }}
            </span>
          }
        </div>
      }

      @if (primaryData().length === 0) {
        <div class="grc-empty">Select numeric rows or columns to visualize.</div>
      } @else if (activeType() === 'bar') {
        <svg viewBox="0 0 640 210" class="grc-svg" role="img" [attr.aria-label]="title()">
          @for (bar of barShapes(); track $index) {
            <rect
              [attr.x]="bar.x"
              [attr.y]="bar.y"
              [attr.width]="bar.w"
              [attr.height]="bar.h"
              [attr.fill]="bar.color"
              rx="3"
            >
              <title>{{ bar.seriesName }} · {{ bar.label }}: {{ bar.value }}</title>
            </rect>
            @if (bar.showLabel) {
              <text [attr.x]="bar.labelX" y="198" text-anchor="middle" class="grc-label">{{ bar.shortLabel }}</text>
            }
          }
        </svg>
      } @else if (activeType() === 'line' || activeType() === 'area') {
        <svg viewBox="0 0 640 210" class="grc-svg" role="img" [attr.aria-label]="title()">
          @for (ls of lineSeriesShapes(); track ls.name) {
            @if (activeType() === 'area') {
              <path [attr.d]="ls.areaPath" [attr.fill]="ls.color" fill-opacity="0.14" />
            }
            <path
              [attr.d]="ls.linePath"
              fill="none"
              [attr.stroke]="ls.color"
              stroke-width="2.3"
              stroke-linejoin="round"
            />
            @for (pt of ls.points; track $index) {
              <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="3.6" [attr.fill]="ls.color">
                <title>{{ ls.name }} · {{ pt.label }}: {{ pt.value }}</title>
              </circle>
            }
          }
          @for (lbl of xAxisLabels(); track $index) {
            <text [attr.x]="lbl.x" y="198" text-anchor="middle" class="grc-label">{{ lbl.text }}</text>
          }
        </svg>
      } @else {
        <div class="grc-pie-wrap">
          <svg viewBox="-100 -100 200 200" class="grc-pie-svg" role="img" [attr.aria-label]="title()">
            @for (slice of pieSlices(); track $index) {
              <path [attr.d]="slice.d" [attr.fill]="slice.color" stroke="#ffffff" stroke-width="1.5">
                <title>{{ slice.label }}: {{ slice.value }} ({{ slice.pct }}%)</title>
              </path>
            }
          </svg>
          <div class="grc-legend">
            @for (slice of pieSlices(); track $index) {
              <div class="grc-legend-item">
                <span class="grc-dot" [style.background]="slice.color"></span>
                <span class="grc-leg-lbl">{{ slice.label }}</span>
                <span class="grc-leg-pct">{{ slice.pct }}%</span>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .grc-panel {
        padding: 12px 16px;
        background: var(--ngx-grid-bg, #ffffff);
        border-top: 1px solid var(--ngx-grid-border, #e2e8f0);
        border-bottom: 1px solid var(--ngx-grid-border, #e2e8f0);
      }
      .grc-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 8px;
      }
      .grc-title-wrap {
        display: flex;
        align-items: baseline;
        gap: 8px;
      }
      .grc-title {
        font-size: 13px;
        font-weight: 700;
        color: var(--ngx-grid-text, #0f172a);
      }
      .grc-sub {
        font-size: 11px;
        color: var(--ngx-grid-text-secondary, #64748b);
      }
      .grc-series-legend {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-bottom: 8px;
      }
      .grc-controls {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .grc-type-btn {
        padding: 4px 9px;
        border-radius: 6px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        background: transparent;
        color: var(--ngx-grid-text, #334155);
        font-size: 11px;
        font-weight: 600;
        text-transform: capitalize;
        cursor: pointer;
      }
      .grc-type-btn.active {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #ffffff;
      }
      .grc-close {
        margin-left: 6px;
        border: none;
        background: transparent;
        color: var(--ngx-grid-text-secondary, #64748b);
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
      }
      .grc-svg {
        width: 100%;
        height: 210px;
        display: block;
      }
      .grc-label {
        font-size: 10px;
        fill: var(--ngx-grid-text-secondary, #64748b);
      }
      .grc-empty {
        padding: 20px;
        text-align: center;
        font-size: 12px;
        color: var(--ngx-grid-text-secondary, #64748b);
      }
      .grc-pie-wrap {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 24px;
        flex-wrap: wrap;
      }
      .grc-pie-svg {
        width: 180px;
        height: 180px;
      }
      .grc-legend {
        display: flex;
        flex-direction: column;
        gap: 4px;
        max-height: 180px;
        overflow-y: auto;
      }
      .grc-legend-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 11.5px;
        color: var(--ngx-grid-text, #0f172a);
      }
      .grc-dot {
        width: 10px;
        height: 10px;
        border-radius: 3px;
        flex-shrink: 0;
      }
      .grc-leg-pct {
        margin-left: auto;
        font-weight: 700;
        color: var(--ngx-grid-text-secondary, #64748b);
        padding-left: 8px;
      }
    `,
  ],
})
export class GridRangeChartComponent {
  data = input<GridChartDatum[]>([]);
  series = input<GridChartSeries[]>([]);
  title = input<string>('Range Chart');
  initialType = input<GridRangeChartType>('bar');
  closed = output<void>();

  readonly chartTypes: GridRangeChartType[] = ['bar', 'line', 'area', 'pie'];
  readonly activeType = signal<GridRangeChartType>('bar');

  constructor() {
    setTimeout(() => this.activeType.set(this.initialType()), 0);
  }

  colorAt(idx: number): string {
    return PALETTE[idx % PALETTE.length];
  }

  readonly activeSeries = computed<GridChartSeries[]>(() => {
    const multi = this.series();
    if (multi.length > 0) return multi;
    const single = this.data();
    return single.length > 0 ? [{ name: 'Value', data: single }] : [];
  });

  readonly primaryData = computed<GridChartDatum[]>(() => this.activeSeries()[0]?.data ?? []);

  private trunc(label: string): string {
    return label.length > 10 ? label.slice(0, 9) + '…' : label;
  }

  readonly barShapes = computed(() => {
    const seriesList = this.activeSeries();
    const cats = this.primaryData().slice(0, 14);
    if (!cats.length || !seriesList.length) return [];
    const max = Math.max(1, ...seriesList.flatMap(s => s.data.slice(0, 14).map(d => d.value)));
    const slot = 600 / cats.length;
    const groupW = Math.min(54, slot * 0.74);
    const barW = Math.max(5, groupW / seriesList.length - 1.5);
    const shapes: {
      x: number;
      y: number;
      w: number;
      h: number;
      color: string;
      seriesName: string;
      label: string;
      shortLabel: string;
      value: number;
      showLabel: boolean;
      labelX: number;
    }[] = [];
    cats.forEach((cat, ci) => {
      const groupStart = 20 + ci * slot + (slot - groupW) / 2;
      const labelX = 20 + ci * slot + slot / 2;
      seriesList.forEach((s, si) => {
        const val = s.data[ci]?.value ?? 0;
        const h = Math.max(3, (Math.max(0, val) / max) * 150);
        shapes.push({
          x: groupStart + si * (barW + 1.5),
          y: 178 - h,
          w: barW,
          h,
          color: seriesList.length === 1 ? this.colorAt(ci) : this.colorAt(si),
          seriesName: s.name,
          label: cat.label,
          shortLabel: this.trunc(cat.label),
          value: val,
          showLabel: si === 0,
          labelX,
        });
      });
    });
    return shapes;
  });

  readonly lineSeriesShapes = computed(() => {
    const seriesList = this.activeSeries();
    const allVals = seriesList.flatMap(s => s.data.slice(0, 14).map(d => d.value));
    if (!allVals.length) return [];
    const max = Math.max(...allVals);
    const min = Math.min(...allVals);
    const span = max - min || 1;
    return seriesList.map((s, si) => {
      const rows = s.data.slice(0, 14);
      const points = rows.map((r, i) => ({
        x: rows.length === 1 ? 320 : 28 + (i / (rows.length - 1)) * 584,
        y: 174 - ((r.value - min) / span) * 142,
        label: r.label,
        value: r.value,
      }));
      const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
      const areaPath = points.length
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} 178 L ${points[0].x.toFixed(1)} 178 Z`
        : '';
      return { name: s.name, color: this.colorAt(si), points, linePath, areaPath };
    });
  });

  readonly xAxisLabels = computed(() => {
    const rows = this.primaryData().slice(0, 14);
    return rows.map((r, i) => ({
      x: rows.length === 1 ? 320 : 28 + (i / (rows.length - 1)) * 584,
      text: this.trunc(r.label),
    }));
  });

  readonly pieSlices = computed(() => {
    const rows = this.primaryData()
      .filter(r => r.value > 0)
      .slice(0, 8);
    const total = rows.reduce((s, r) => s + r.value, 0) || 1;
    let angle = -Math.PI / 2;
    return rows.map((r, i) => {
      const frac = r.value / total;
      const sweep = frac * Math.PI * 2;
      const x1 = Math.cos(angle) * 84;
      const y1 = Math.sin(angle) * 84;
      angle += sweep;
      const x2 = Math.cos(angle) * 84;
      const y2 = Math.sin(angle) * 84;
      const large = sweep > Math.PI ? 1 : 0;
      const d =
        rows.length === 1
          ? 'M 0 -84 A 84 84 0 1 1 -0.01 -84 Z'
          : `M 0 0 L ${x1.toFixed(2)} ${y1.toFixed(2)} A 84 84 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
      return {
        d,
        color: this.colorAt(i),
        label: r.label,
        value: r.value,
        pct: Math.round(frac * 100),
      };
    });
  });
}
