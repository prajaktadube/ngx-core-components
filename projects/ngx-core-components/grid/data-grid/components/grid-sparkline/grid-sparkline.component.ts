import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import type { GridSparklineConfig } from '../../models';

/**
 * Lightweight zero-dependency inline SVG sparkline cell renderer.
 * Supports 'line', 'area', 'bar', and 'column' modes with hover tooltips.
 */
@Component({
  selector: 'ngx-grid-sparkline',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (points().length > 0) {
      <div class="gsp-wrap" [style.height.px]="chartHeight()" (mouseleave)="hoveredIndex.set(null)">
        <svg [attr.viewBox]="'0 0 ' + width + ' ' + chartHeight()" preserveAspectRatio="none" class="gsp-svg">
          @if (sparkType() === 'area') {
            <path [attr.d]="areaPath()" [attr.fill]="resolvedFill()" />
            <path
              [attr.d]="linePath()"
              fill="none"
              [attr.stroke]="resolvedColor()"
              stroke-width="1.6"
              stroke-linejoin="round"
              stroke-linecap="round"
            />
          } @else if (sparkType() === 'line') {
            <path
              [attr.d]="linePath()"
              fill="none"
              [attr.stroke]="resolvedColor()"
              stroke-width="1.75"
              stroke-linejoin="round"
              stroke-linecap="round"
            />
          } @else if (sparkType() === 'column') {
            @for (b of bars(); track $index) {
              <rect
                [attr.x]="b.x"
                [attr.y]="b.y"
                [attr.width]="b.w"
                [attr.height]="b.h"
                [attr.fill]="hoveredIndex() === $index ? '#4338ca' : resolvedColor()"
                rx="1.5"
                (mouseenter)="hoveredIndex.set($index)"
              />
            }
          } @else {
            @for (b of hBars(); track $index) {
              <rect
                x="0"
                [attr.y]="b.y"
                [attr.width]="b.w"
                [attr.height]="b.h"
                [attr.fill]="hoveredIndex() === $index ? '#4338ca' : resolvedColor()"
                rx="1"
                (mouseenter)="hoveredIndex.set($index)"
              />
            }
          }

          @if (showMarkers() && (sparkType() === 'line' || sparkType() === 'area')) {
            @for (p of coords(); track $index) {
              <circle
                [attr.cx]="p.x"
                [attr.cy]="p.y"
                [attr.r]="hoveredIndex() === $index ? 3.2 : 1.9"
                [attr.fill]="$index === minIdx() ? '#ef4444' : $index === maxIdx() ? '#10b981' : resolvedColor()"
                (mouseenter)="hoveredIndex.set($index)"
              />
            }
          }
        </svg>
        <span class="gsp-val" [attr.title]="summaryTitle()">{{ displayValue() }}</span>
      </div>
    } @else {
      <span class="gsp-empty">—</span>
    }
  `,
  styles: [
    `
      .gsp-wrap {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        width: 100%;
        min-width: 84px;
      }
      .gsp-svg {
        flex: 1 1 auto;
        width: 100%;
        height: 100%;
        overflow: visible;
        cursor: crosshair;
      }
      .gsp-val {
        font-size: 10.5px;
        font-weight: 700;
        color: var(--ngx-grid-text-secondary, #475569);
        font-variant-numeric: tabular-nums;
        min-width: 30px;
        text-align: right;
      }
      .gsp-empty {
        color: var(--ngx-grid-text-secondary, #94a3b8);
      }
    `,
  ],
})
export class GridSparklineComponent {
  values = input<unknown>([]);
  config = input<GridSparklineConfig | undefined>(undefined);

  readonly width = 100;
  readonly hoveredIndex = signal<number | null>(null);

  readonly sparkType = computed(() => this.config()?.type ?? 'line');
  readonly chartHeight = computed(() => this.config()?.height ?? 24);
  readonly resolvedColor = computed(() => this.config()?.color ?? '#4f46e5');
  readonly resolvedFill = computed(() => this.config()?.fillColor ?? 'rgba(79, 70, 229, 0.16)');
  readonly showMarkers = computed(() => this.config()?.showMarkers ?? true);

  readonly points = computed<number[]>(() => {
    const raw = this.values();
    if (!Array.isArray(raw)) return [];
    return raw.map(v => Number(v)).filter(Number.isFinite);
  });

  readonly minVal = computed(() => (this.points().length ? Math.min(...this.points()) : 0));
  readonly maxVal = computed(() => (this.points().length ? Math.max(...this.points()) : 0));
  readonly minIdx = computed(() => this.points().indexOf(this.minVal()));
  readonly maxIdx = computed(() => this.points().indexOf(this.maxVal()));

  readonly coords = computed(() => {
    const pts = this.points();
    if (!pts.length) return [];
    const h = this.chartHeight();
    const pad = 3;
    const min = this.minVal();
    const max = this.maxVal();
    const span = max - min || 1;
    return pts.map((val, i) => ({
      x: pts.length === 1 ? this.width / 2 : (i / (pts.length - 1)) * (this.width - pad * 2) + pad,
      y: h - pad - ((val - min) / span) * (h - pad * 2),
      val,
    }));
  });

  readonly linePath = computed(() => {
    const c = this.coords();
    if (!c.length) return '';
    return c.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  });

  readonly areaPath = computed(() => {
    const c = this.coords();
    if (!c.length) return '';
    const h = this.chartHeight();
    const first = c[0];
    const last = c[c.length - 1];
    return `${this.linePath()} L ${last.x.toFixed(1)} ${h} L ${first.x.toFixed(1)} ${h} Z`;
  });

  readonly bars = computed(() => {
    const pts = this.points();
    if (!pts.length) return [];
    const h = this.chartHeight();
    const gap = 2;
    const bw = Math.max(2, (this.width - gap * (pts.length - 1)) / pts.length);
    const max = Math.max(1, this.maxVal());
    return pts.map((val, i) => {
      const bh = Math.max(2, (Math.max(0, val) / max) * (h - 2));
      return { x: i * (bw + gap), y: h - bh, w: bw, h: bh };
    });
  });

  readonly hBars = computed(() => {
    const pts = this.points();
    if (!pts.length) return [];
    const h = this.chartHeight();
    const gap = 1.5;
    const bh = Math.max(2, (h - gap * (pts.length - 1)) / pts.length);
    const max = Math.max(1, this.maxVal());
    return pts.map((val, i) => ({
      y: i * (bh + gap),
      w: Math.max(2, (Math.max(0, val) / max) * this.width),
      h: bh,
    }));
  });

  readonly displayValue = computed(() => {
    const pts = this.points();
    if (!pts.length) return '';
    const idx = this.hoveredIndex();
    const val = idx !== null && pts[idx] !== undefined ? pts[idx] : pts[pts.length - 1];
    const fmt = this.config()?.formatter;
    return fmt ? fmt(val) : String(Math.round(val * 10) / 10);
  });

  readonly summaryTitle = computed(() => {
    const pts = this.points();
    if (!pts.length) return '';
    return `Min: ${this.minVal()} · Max: ${this.maxVal()} · Last: ${pts[pts.length - 1]}`;
  });
}
