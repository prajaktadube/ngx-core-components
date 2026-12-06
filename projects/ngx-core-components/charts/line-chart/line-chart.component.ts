import {
  Component,
  ChangeDetectionStrategy,
  input,
  computed,
  signal,
  ElementRef,
  viewChild,
  inject,
  DestroyRef,
  TemplateRef,
  output,
  model,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ChartExportService } from '../shared/chart-export.service';
import { ChartExportMenuComponent } from '../shared/chart-export-menu.component';
import { ChartAccessibleMarkDirective } from '../shared/chart-accessible-mark.directive';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';
import type { ExportFormat } from '../shared/chart-export-menu.component';
import {
  CHART_COLORS,
  ChartSeries,
  niceTicks,
  scale,
  smoothPath,
  fmtNum,
  generateUniqueId,
} from '../shared/chart-utils';

@Component({
  selector: 'ngx-line-chart',
  standalone: true,
  imports: [ChartExportMenuComponent, ChartAccessibleMarkDirective, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-line-chart" (mousemove)="onMouseMove($event)" (mouseleave)="onMouseLeave()">
      <!-- Toolbar with Export option -->
      <div class="chart-header" (mousemove)="$event.stopPropagation()" (mouseleave)="onMouseLeave()">
        <div class="chart-title-space"></div>
        @if (showExport()) {
          <ngx-chart-export-menu (exportClicked)="onExport($event)" />
        }
      </div>

      <!-- Legend -->
      @if (showLegend()) {
        <div class="chart-legend">
          @for (s of series(); track s.name; let i = $index) {
            <span class="legend-item">
              <span class="legend-line" [style.background]="seriesColor(i, s)"></span>
              {{ s.name }}
            </span>
          }
        </div>
      }

      <!-- Reset Zoom Floating Button -->
      @if (zoomScale() !== 1 || panOffset().x !== 0 || panOffset().y !== 0) {
        <button class="reset-zoom-btn" (click)="resetZoom()" type="button">Reset Zoom</button>
      }

      <!-- SVG Chart -->
      <svg
        #svgEl
        [attr.width]="'100%'"
        [attr.height]="chartHeight()"
        role="group"
        [attr.aria-label]="chartAccessibilityLabel()"
        class="chart-svg"
        (wheel)="onWheel($event)"
        (mousedown)="onMouseDown($event)"
        (mousemove)="onSvgMouseMove($event)"
        (mouseup)="onMouseUp()"
        (mouseleave)="onMouseLeaveChart()"
        [class.zoom-active]="zoomEnabled() || panEnabled()"
        [class.panning]="isPanning"
      >
        <defs>
          @for (s of series(); track s.name; let i = $index) {
            <linearGradient [attr.id]="instanceId + '-area-grad-' + i" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" [attr.stop-color]="seriesColor(i, s)" stop-opacity="0.3" />
              <stop offset="100%" [attr.stop-color]="seriesColor(i, s)" stop-opacity="0.02" />
            </linearGradient>
          }
        </defs>
        <g
          [attr.transform]="
            'translate(' + (PAD_LEFT + panOffset().x) + ',' + (PAD_TOP + panOffset().y) + ') scale(' + zoomScale() + ')'
          "
        >
          <!-- Y axis ticks and gridlines -->
          @for (tick of yTicks(); track tick) {
            <g [attr.transform]="'translate(0,' + yPos(tick) + ')'">
              @if (showGrid()) {
                <line
                  [attr.x1]="0"
                  [attr.x2]="innerW()"
                  stroke="var(--ngx-chart-grid,#ebedf0)"
                  stroke-dasharray="3,3"
                />
              }
              <text x="-8" dy="4" class="axis-label" text-anchor="end">
                {{ labelFormatter() ? labelFormatter()!(tick) : fmtNum(tick) }}
              </text>
            </g>
          }

          <!-- Reference Lines -->
          @for (ref of referenceLines(); track ref.label) {
            <g [attr.transform]="'translate(0,' + yPos(ref.value) + ')'">
              <line
                [attr.x1]="0"
                [attr.x2]="innerW()"
                [attr.stroke]="ref.color || '#ef4444'"
                [attr.stroke-dasharray]="ref.strokeDasharray || '4,4'"
                stroke-width="1.5"
              />
              <text
                [attr.x]="innerW() - 4"
                y="-6"
                class="reference-line-label"
                text-anchor="end"
                [attr.fill]="ref.color || '#ef4444'"
              >
                {{ ref.label }}: {{ labelFormatter() ? labelFormatter()!(ref.value) : fmtNum(ref.value) }}
              </text>
            </g>
          }

          <!-- X axis category labels -->
          @for (cat of categories(); track cat; let i = $index) {
            <text [attr.x]="xPos(i)" [attr.y]="innerH() + 16" class="axis-label" text-anchor="middle">{{ cat }}</text>
          }

          <!-- Lines and Areas -->
          @for (s of series(); track s.name; let si = $index) {
            @if (showArea()) {
              <path
                [attr.d]="areaPath(s)"
                [attr.fill]="'url(#' + instanceId + '-area-grad-' + si + ')'"
                stroke="none"
                class="area-path"
              />
            }
            <path
              [attr.d]="linePath(s)"
              [attr.stroke]="seriesColor(si, s)"
              fill="none"
              stroke-width="2.5"
              stroke-linejoin="round"
              stroke-linecap="round"
              class="line-path"
            />
            @if (showMarkers() && animateState()) {
              @for (v of s.data; track $index; let ci = $index) {
                <circle
                  [attr.cx]="xPos(ci)"
                  [attr.cy]="yPos(v)"
                  [attr.r]="activeCategoryIndex() === ci || selectedCategory() === categories()[ci] ? 6 : 4"
                  [attr.fill]="seriesColor(si, s)"
                  [attr.stroke]="activeCategoryIndex() === ci ? '#fff' : '#fff'"
                  [attr.stroke-width]="
                    activeCategoryIndex() === ci || selectedCategory() === categories()[ci] ? 2.5 : 2
                  "
                  [attr.filter]="
                    activeCategoryIndex() === ci || selectedCategory() === categories()[ci]
                      ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.25))'
                      : null
                  "
                  class="marker-dot"
                  [ngxChartAccessibleMark]="i18n.chart.linePointDescription(categories()[ci], s.name, fmtNum(v))"
                  [ngxChartAccessibleMarkInteractive]="true"
                  [attr.aria-pressed]="selectedCategory() === categories()[ci]"
                  (activated)="onPointClick(ci, si, v)"
                  (click)="onPointClick(ci, si, v)"
                />
                @if (showLabels() && animateState()) {
                  <text [attr.x]="xPos(ci)" [attr.y]="yPos(v) - 8" class="line-label" text-anchor="middle">
                    {{ labelFormatter() ? labelFormatter()!(v) : fmtNum(v) }}
                  </text>
                }
              }
            }
          }

          <!-- Crosshair -->
          @if (crosshair(); as ch) {
            <line
              [attr.x1]="ch.x"
              [attr.x2]="ch.x"
              y1="0"
              [attr.y2]="innerH()"
              stroke="var(--ngx-chart-axis,#ced4da)"
              stroke-dasharray="4,3"
              class="chart-crosshair"
            />
          }

          <line
            x1="0"
            [attr.x2]="innerW()"
            [attr.y1]="innerH()"
            [attr.y2]="innerH()"
            stroke="var(--ngx-chart-axis,#ced4da)"
          />
          <line x1="0" x2="0" y1="0" [attr.y2]="innerH()" stroke="var(--ngx-chart-axis,#ced4da)" />
        </g>
      </svg>

      <!-- Premium Glassmorphic Tooltip -->
      @if (tooltip(); as t) {
        <div class="chart-tooltip" [style.left.px]="t.x" [style.top.px]="t.y">
          @if (tooltipTemplate()) {
            <ng-container *ngTemplateOutlet="tooltipTemplate()!; context: { $implicit: t }"></ng-container>
          } @else {
            <div class="tt-cat">{{ t.cat }}</div>
            @for (row of t.rows; track row.name) {
              <div class="tt-row">
                <span class="tt-dot" [style.background]="row.color"></span>
                <span class="tt-name">{{ row.name }}</span>
                <span class="tt-val">{{ labelFormatter() ? labelFormatter()!(row.value) : fmtNum(row.value) }}</span>
              </div>
            }
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        position: relative;
      }
      .ngx-line-chart {
        position: relative;
        background: var(--ngx-chart-bg, #fff);
      }
      .reset-zoom-btn {
        position: absolute;
        top: 40px;
        right: 12px;
        background: rgba(255, 255, 255, 0.7);
        backdrop-filter: blur(8px);
        border: 1px solid rgba(0, 0, 0, 0.1);
        padding: 6px 12px;
        border-radius: 20px;
        font-size: 11px;
        font-weight: 600;
        color: #334155;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
        transition: all 0.2s;
        z-index: 10;
      }
      .reset-zoom-btn:hover {
        background: rgba(255, 255, 255, 0.9);
        transform: translateY(-1px);
      }
      .ngx-line-chart.dark-mode .reset-zoom-btn {
        background: rgba(30, 41, 59, 0.7);
        border-color: rgba(255, 255, 255, 0.1);
        color: #f1f5f9;
      }
      .chart-svg.panning {
        cursor: grabbing !important;
      }
      .chart-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        min-height: 24px;
        position: relative;
      }
      .chart-legend {
        display: flex;
        gap: 16px;
        padding: 4px 0 12px;
        flex-wrap: wrap;
      }
      .legend-item {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: var(--ngx-chart-axis-text, #6c757d);
        font-weight: 500;
      }
      .legend-line {
        width: 18px;
        height: 4px;
        border-radius: 2px;
        display: inline-block;
      }
      .chart-svg {
        display: block;
        overflow: visible;
        cursor: crosshair;
      }
      .axis-label {
        font-size: 11px;
        fill: var(--ngx-chart-axis-text, #6c757d);
        user-select: none;
        font-weight: 500;
      }
      .chart-crosshair {
        transition:
          x1 0.12s cubic-bezier(0.16, 1, 0.3, 1),
          x2 0.12s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .reference-line-label {
        font-size: 10px;
        font-weight: 700;
        user-select: none;
      }
      .line-label {
        font-size: 11px;
        fill: var(--ngx-chart-axis-text, #6c757d);
        pointer-events: none;
        font-weight: 600;
      }
      .marker-dot {
        cursor: pointer;
      }
      .marker-dot:focus-visible {
        outline: 3px solid var(--ngx-focus-ring, #2563eb);
        outline-offset: 3px;
      }

      /* Keyframe Line draw transition */
      @keyframes lineDraw {
        from {
          stroke-dashoffset: 1200;
        }
        to {
          stroke-dashoffset: 0;
        }
      }
      .line-path {
        stroke-dasharray: 1200;
        stroke-dashoffset: 1200;
        animation: lineDraw 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      }

      @keyframes areaFadeIn {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }
      .area-path {
        animation: areaFadeIn 1s cubic-bezier(0.16, 1, 0.3, 1) 0.3s both;
      }

      .marker-dot {
        animation: areaFadeIn 0.5s ease 0.8s both;
        transition:
          r 0.15s cubic-bezier(0.16, 1, 0.3, 1),
          stroke-width 0.15s;
      }

      /* Premium Glassmorphic Tooltip */
      .chart-tooltip {
        position: absolute;
        pointer-events: none;
        transform: translate(-50%, -100%) translateY(-8px);
        background: var(--ngx-chart-tooltip-bg, rgba(15, 23, 42, 0.92));
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        color: var(--ngx-chart-tooltip-color, #f8fafc);
        padding: 10px 14px;
        border-radius: 10px;
        font-size: 12px;
        min-width: 150px;
        box-shadow:
          0 10px 25px -5px rgba(0, 0, 0, 0.3),
          0 8px 10px -6px rgba(0, 0, 0, 0.3);
        border: 1px solid rgba(255, 255, 255, 0.1);
        z-index: 100;
        transition:
          left 0.12s cubic-bezier(0.16, 1, 0.3, 1),
          top 0.12s cubic-bezier(0.16, 1, 0.3, 1);
        font-family: inherit;
      }
      .tt-cat {
        font-weight: 700;
        margin-bottom: 8px;
        font-size: 12.5px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.15);
        padding-bottom: 6px;
        color: #38bdf8;
      }
      .tt-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 5px;
      }
      .tt-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .tt-name {
        color: rgba(248, 250, 252, 0.8);
        flex: 1;
      }
      .tt-val {
        font-weight: 700;
        font-family: monospace;
      }

      @media (prefers-reduced-motion: reduce) {
        .line-path {
          animation: none;
          stroke-dashoffset: 0;
        }
        .area-path,
        .marker-dot {
          animation: none;
          opacity: 1;
        }
        .marker-dot,
        .chart-tooltip {
          transition: none;
        }
      }

      /* Export styles removed */
    `,
  ],
})
export class LineChartComponent {
  readonly instanceId = generateUniqueId('chart');
  private readonly exportSvc = inject(ChartExportService);
  readonly i18n = inject(NGX_CORE_I18N);

  readonly PAD_LEFT = 48;
  readonly PAD_TOP = 12;
  readonly PAD_RIGHT = 16;
  readonly PAD_BOTTOM = 32;

  series = input<ChartSeries[]>([]);
  categories = input<string[]>([]);
  height = input<number>(260);
  showGrid = input<boolean>(true);
  showArea = input<boolean>(false);
  showMarkers = input<boolean>(true);
  showLegend = input<boolean>(true);
  colors = input<string[]>(CHART_COLORS);
  showExport = input<boolean>(false);
  showLabels = input<boolean>(false);
  referenceLines = input<{ value: number; label: string; color?: string; strokeDasharray?: string }[]>([]);
  labelFormatter = input<((v: number) => string) | undefined>(undefined);
  tooltipTemplate = input<TemplateRef<any> | null>(null);

  zoomEnabled = input<boolean>(false);
  panEnabled = input<boolean>(false);
  selectedCategory = model<string | null>(null);

  pointClick = output<{ category: string; value: number; seriesName: string }>();

  svgEl = viewChild<ElementRef<SVGElement>>('svgEl');

  animateState = signal(false);
  containerWidth = signal<number>(600);
  zoomScale = signal<number>(1);
  panOffset = signal<{ x: number; y: number }>({ x: 0, y: 0 });

  crosshair = signal<{ x: number } | null>(null);
  activeCategoryIndex = signal<number | null>(null);
  tooltip = signal<{
    x: number;
    y: number;
    cat: string;
    rows: { name: string; value: number; color: string }[];
  } | null>(null);

  chartHeight = computed(() => this.height());
  innerW = computed(() => this.containerWidth() - this.PAD_LEFT - this.PAD_RIGHT);
  innerH = computed(() => this.chartHeight() - this.PAD_TOP - this.PAD_BOTTOM);

  private allValues = computed(() => this.series().flatMap(s => s.data));
  private yMin = computed(() => Math.min(0, ...this.allValues()));
  private yMax = computed(() => Math.max(1, ...this.allValues()));
  yTicks = computed(() => niceTicks(this.yMin(), this.yMax(), 5));

  constructor() {
    const hostEl = inject(ElementRef).nativeElement;
    if (typeof ResizeObserver !== 'undefined') {
      const resizeObserver = new ResizeObserver(entries => {
        if (!entries || entries.length === 0) return;
        const width = entries[0].contentRect.width;
        if (width > 0) {
          this.containerWidth.set(width);
        }
      });
      resizeObserver.observe(hostEl);
      inject(DestroyRef).onDestroy(() => resizeObserver.disconnect());
    }
    setTimeout(() => this.animateState.set(true), 50);
  }

  yPos(v: number): number {
    return scale(v, this.yMin(), this.yMax(), this.innerH(), 0);
  }
  xPos(i: number): number {
    const n = this.categories().length;
    return n <= 1 ? this.innerW() / 2 : scale(i, 0, n - 1, 0, this.innerW());
  }

  seriesColor(i: number, s: ChartSeries): string {
    return s.color || this.colors()[i % this.colors().length];
  }

  linePath(s: ChartSeries): string {
    const pts: [number, number][] = s.data.map((v, i) => [this.xPos(i), this.yPos(v)]);
    return smoothPath(pts);
  }

  areaPath(s: ChartSeries): string {
    const pts: [number, number][] = s.data.map((v, i) => [this.xPos(i), this.yPos(v)]);
    const line = smoothPath(pts);
    const last = pts[pts.length - 1];
    const first = pts[0];
    return line + ` L ${last[0]} ${this.innerH()} L ${first[0]} ${this.innerH()} Z`;
  }

  onMouseMove(event: MouseEvent): void {
    if (this.isPanning) return;
    const el = event.currentTarget as HTMLElement;
    const rect = el.getBoundingClientRect();
    const mx = (event.clientX - rect.left - this.PAD_LEFT - this.panOffset().x) / this.zoomScale();
    const cats = this.categories();
    if (cats.length === 0) return;
    const idx = Math.round(scale(mx, 0, this.innerW(), 0, cats.length - 1));
    const ci = Math.max(0, Math.min(cats.length - 1, idx));
    this.crosshair.set({ x: this.xPos(ci) });
    this.activeCategoryIndex.set(ci);
    const rows = this.series().map((s, si) => ({
      name: s.name,
      value: s.data[ci] ?? 0,
      color: this.seriesColor(si, s),
    }));
    this.tooltip.set({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
      cat: cats[ci],
      rows,
    });
  }

  isPanning = false;
  panStart = { x: 0, y: 0 };

  onWheel(event: WheelEvent): void {
    if (!this.zoomEnabled()) return;
    event.preventDefault();

    const zoomFactor = 1.1;
    let newScale = this.zoomScale();
    if (event.deltaY < 0) {
      newScale = Math.min(5, newScale * zoomFactor);
    } else {
      newScale = Math.max(1, newScale / zoomFactor);
    }

    const rect = this.svgEl()?.nativeElement.getBoundingClientRect();
    if (rect && newScale !== this.zoomScale()) {
      const mouseX = event.clientX - rect.left - this.PAD_LEFT;
      const mouseY = event.clientY - rect.top - this.PAD_TOP;

      const prevScale = this.zoomScale();
      const dx = mouseX - this.panOffset().x;
      const dy = mouseY - this.panOffset().y;

      const newX = mouseX - dx * (newScale / prevScale);
      const newY = mouseY - dy * (newScale / prevScale);

      this.zoomScale.set(newScale);
      this.panOffset.set({ x: newScale === 1 ? 0 : newX, y: newScale === 1 ? 0 : newY });
    }
  }

  onMouseDown(event: MouseEvent): void {
    if (!this.panEnabled() || this.zoomScale() === 1) return;
    this.isPanning = true;
    this.panStart = {
      x: event.clientX - this.panOffset().x,
      y: event.clientY - this.panOffset().y,
    };
  }

  onSvgMouseMove(event: MouseEvent): void {
    if (this.isPanning) {
      const newX = event.clientX - this.panStart.x;
      const newY = event.clientY - this.panStart.y;
      this.panOffset.set({ x: newX, y: newY });
    }
  }

  onMouseUp(): void {
    this.isPanning = false;
  }

  onMouseLeaveChart(): void {
    this.isPanning = false;
  }

  resetZoom(): void {
    this.zoomScale.set(1);
    this.panOffset.set({ x: 0, y: 0 });
  }

  onPointClick(ci: number, si: number, v: number): void {
    const s = this.series()[si];
    const cats = this.categories();
    this.selectedCategory.set(cats[ci] ?? null);
    this.pointClick.emit({
      category: cats[ci] ?? '',
      value: v,
      seriesName: s?.name ?? '',
    });
  }

  onMouseLeave(): void {
    this.crosshair.set(null);
    this.activeCategoryIndex.set(null);
    this.tooltip.set(null);
  }

  chartAccessibilityLabel(): string {
    const seriesNames = this.series()
      .map(series => series.name)
      .join(', ');
    const categoryCount = this.categories().length;
    return seriesNames
      ? this.i18n.chart.lineChartDescription(seriesNames, categoryCount)
      : this.i18n.chart.lineChartNoData;
  }

  onExport(type: ExportFormat): void {
    if (type === 'json') this.exportToJson();
    else if (type === 'csv') this.exportToCsv();
    else if (type === 'svg') this.exportToSvg();
    else if (type === 'pdf') this.exportToPdf();
  }

  exportToCsv(): void {
    const cats = this.categories();
    const sers = this.series();
    if (!cats.length || !sers.length) return;
    const headers = ['Category', ...sers.map(s => s.name)];
    const rows = cats.map((cat, ci) => [cat, ...sers.map(s => s.data[ci] ?? '')] as (string | number)[]);
    this.exportSvc.downloadCsv(headers, rows, 'line-chart-data.csv');
  }

  exportToJson(): void {
    const cats = this.categories();
    const sers = this.series();
    if (!cats.length || !sers.length) return;
    const data = cats.map((cat, ci) => {
      const entry: Record<string, string | number> = { category: cat };
      sers.forEach(s => {
        if (s.data[ci] !== undefined && s.data[ci] !== null) entry[s.name] = s.data[ci];
      });
      return entry;
    });
    this.exportSvc.downloadJson(data, 'line-chart-data.json');
  }

  exportToSvg(): void {
    this.exportSvc.downloadSvg(this.svgEl()?.nativeElement, 'line-chart.svg');
  }

  exportToPdf(): void {
    this.exportSvc.downloadPdf(this.svgEl()?.nativeElement, 'Line Chart', 'line-chart.pdf');
  }

  readonly fmtNum = fmtNum;
}
