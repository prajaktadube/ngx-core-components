import {
  Component,
  ChangeDetectionStrategy,
  input,
  computed,
  signal,
  ElementRef,
  inject,
  DestroyRef,
  viewChild,
} from '@angular/core';
import { ChartExportService } from '../shared/chart-export.service';
import { ChartExportMenuComponent } from '../shared/chart-export-menu.component';
import type { ExportFormat } from '../shared/chart-export-menu.component';
import { fmtNum } from '../shared/chart-utils';
import { fitMapProjection, project, WORLD_MAP_DATA, getSvgPath } from '../shared/map-data';
import type { MapRegion } from '../shared/map-data';
import { ChartAccessibleMarkDirective } from '../shared/chart-accessible-mark.directive';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';

export interface ChoroplethDataPoint {
  regionId: string; // e.g. 'US', 'CA', 'CN', etc.
  value: number;
  label?: string; // Optional custom name/description
}

export interface ChoroplethBoundary extends MapRegion {
  /** Administrative level of this polygon, e.g. country, state, district, or village. */
  level: string;
  /** ID of the containing polygon. Omit for top-level regions. */
  parentId?: string;
  state?: string;
  district?: string;
  village?: string;
}

export interface ChoroplethLocation {
  id: string;
  label: string;
  lat: number;
  lng: number;
  value?: number;
  color?: string;
  boundaryId?: string;
  state?: string;
  district?: string;
  village?: string;
}

@Component({
  selector: 'ngx-map-choropleth',
  standalone: true,
  imports: [ChartExportMenuComponent, ChartAccessibleMarkDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-map-choropleth" [class.dark]="theme() === 'dark'" (mouseleave)="onMouseLeave()">
      <div class="chart-header" (mousemove)="$event.stopPropagation()" (mouseleave)="onMouseLeave()">
        <div class="chart-title">
          <h4>{{ title() }}</h4>
        </div>
        @if (showExport()) {
          <ngx-chart-export-menu (exportClicked)="onExport($event)" />
        }
      </div>

      @if (boundaries().length > 0) {
        <nav class="map-breadcrumbs" aria-label="Map drill-down">
          <button type="button" [disabled]="drillPath().length === 0" (click)="drillTo(-1)">All regions</button>
          @for (region of drillPath(); track region.id; let i = $index) {
            <span aria-hidden="true">/</span>
            <button
              type="button"
              [attr.aria-current]="i === drillPath().length - 1 ? 'location' : null"
              (click)="drillTo(i)"
            >
              {{ region.name }}
            </button>
          }
          @if (drillPath().length > 0) {
            <span class="map-level">{{ activeBoundaryLevel() }}</span>
          }
        </nav>
      }

      <!-- Color scale legend -->
      @if (showLegend() && data().length > 0) {
        <div class="chart-legend" (mousemove)="$event.stopPropagation()">
          <span class="legend-label">{{ fmtNum(minVal()) }}</span>
          <div class="legend-bar" [style.background]="legendGradient()"></div>
          <span class="legend-label">{{ fmtNum(maxVal()) }}</span>
        </div>
      }

      <div class="chart-svg-container" #container>
        <div class="map-controls" role="group" aria-label="Map controls">
          <button type="button" aria-label="Zoom out" [disabled]="zoom() <= minZoom" (click)="zoomOut()">−</button>
          <span class="map-zoom-level" aria-live="polite">{{ zoomPercent() }}%</span>
          <button type="button" aria-label="Zoom in" [disabled]="zoom() >= maxZoom" (click)="zoomIn()">+</button>
          <button type="button" aria-label="Reset map view" [disabled]="isDefaultView()" (click)="resetView()">
            Reset
          </button>
        </div>
        <svg
          #svgEl
          class="map-svg"
          title="Scroll to zoom; drag to pan."
          [class.is-panning]="isPanning()"
          [attr.width]="'100%'"
          [attr.height]="height()"
          (wheel)="onMapWheel($event)"
          (pointerdown)="onMapPointerDown($event)"
          (pointermove)="onMapPointerMove($event)"
          (pointerup)="onMapPointerUp($event)"
          (pointercancel)="onMapPointerUp($event)"
        >
          <g [attr.transform]="mapTransform()">
            <!-- Map Geometries -->
            @for (region of computedRegions(); track region.id) {
              <path
                [attr.d]="region.path"
                [attr.fill]="region.fillColor"
                [attr.stroke]="theme() === 'dark' ? '#1e293b' : '#ffffff'"
                [attr.stroke-width]="hoveredRegionId() === region.id ? 1.5 : 0.65"
                vector-effect="non-scaling-stroke"
                class="map-region"
                [attr.fill-rule]="'evenodd'"
                [class.highlighted]="hoveredRegionId() === region.id"
                [ngxChartAccessibleMark]="accessibleRegionLabel(region)"
                (mouseenter)="onRegionHover(region)"
                (mousemove)="onRegionMouseMove($event)"
                (focus)="onRegionFocus(region, $event)"
                (click)="onRegionClick(region)"
                (keydown.enter)="drillIntoRegion(region)"
                (blur)="onMouseLeave()"
              />
            }
          </g>
          @if (locations().length > 0) {
            <g class="map-locations" [attr.transform]="mapTransform()">
              @for (location of computedLocations(); track location.raw.id) {
                <circle
                  [attr.cx]="location.x"
                  [attr.cy]="location.y"
                  [attr.r]="(hoveredLocationId() === location.raw.id ? 6 : 4.5) / zoom()"
                  [attr.fill]="location.raw.color || '#f97316'"
                  [attr.stroke]="theme() === 'dark' ? '#0f172a' : '#ffffff'"
                  stroke-width="1.5"
                  vector-effect="non-scaling-stroke"
                  class="map-location"
                  [ngxChartAccessibleMark]="accessibleLocationLabel(location.raw)"
                  (mouseenter)="onLocationHover(location.raw)"
                  (mousemove)="onRegionMouseMove($event)"
                  (focus)="onLocationFocus(location.raw, $event)"
                  (blur)="onMouseLeave()"
                />
              }
            </g>
          }
        </svg>

        <!-- Glassmorphic Tooltip -->
        @if (tooltip(); as t) {
          <div class="chart-tooltip" [style.left.px]="tooltipX()" [style.top.px]="tooltipY()">
            <div class="tt-cat">{{ t.name }}</div>
            <div class="tt-row">
              <span class="tt-dot" [style.background]="t.color"></span>
              @if (t.value !== undefined) {
                <span class="tt-name">Value</span>
                <span class="tt-val">{{ fmtNum(t.value) }}</span>
              }
            </div>
            @if (t.label) {
              <div class="tt-row label-row">
                <span class="tt-name">{{ t.label }}</span>
              </div>
            }
            @if (t.level) {
              <div class="tt-row">
                <span class="tt-name">Level</span><span class="tt-val">{{ t.level }}</span>
              </div>
            }
            @if (t.state) {
              <div class="tt-row">
                <span class="tt-name">State</span><span class="tt-val">{{ t.state }}</span>
              </div>
            }
            @if (t.district) {
              <div class="tt-row">
                <span class="tt-name">District</span><span class="tt-val">{{ t.district }}</span>
              </div>
            }
            @if (t.village) {
              <div class="tt-row">
                <span class="tt-name">Village</span><span class="tt-val">{{ t.village }}</span>
              </div>
            }
            @if (t.lat !== undefined && t.lng !== undefined) {
              <div class="tt-row">
                <span class="tt-name">Latitude</span><span class="tt-val">{{ t.lat.toFixed(5) }}°</span>
              </div>
              <div class="tt-row">
                <span class="tt-name">Longitude</span><span class="tt-val">{{ t.lng.toFixed(5) }}°</span>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .ngx-map-choropleth {
        background: var(--ngx-chart-bg, #ffffff);
        border-radius: 16px;
        padding: 16px;
        box-sizing: border-box;
        font-family: var(--ngx-font-family, system-ui, sans-serif);
        position: relative;
        width: 100%;
        transition: background-color 0.3s;
      }
      .ngx-map-choropleth.dark {
        background: #0f172a;
        border: 1px solid rgba(255, 255, 255, 0.05);
        --ngx-chart-bg: #0f172a;
        --ngx-chart-tooltip-bg: rgba(15, 23, 42, 0.95);
        --ngx-chart-tooltip-color: #f8fafc;
      }
      .chart-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 12px;
        position: relative;
      }
      .map-breadcrumbs {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 7px;
        margin: 0 0 12px;
        color: #94a3b8;
        font-size: 11px;
      }
      .map-breadcrumbs button {
        padding: 3px 0;
        border: 0;
        background: transparent;
        color: #4f46e5;
        font: inherit;
        cursor: pointer;
      }
      .map-breadcrumbs button:disabled {
        color: #64748b;
        cursor: default;
      }
      .dark .map-breadcrumbs button {
        color: #a5b4fc;
      }
      .dark .map-breadcrumbs button:disabled {
        color: #94a3b8;
      }
      .map-level {
        margin-left: auto;
        color: #64748b;
        font-size: 10px;
        text-transform: capitalize;
      }
      .chart-title h4 {
        margin: 0;
        font-size: 15px;
        font-weight: 600;
        color: var(--ngx-chart-title-color, #1e293b);
      }
      .dark .chart-title h4 {
        color: #f8fafc;
      }
      .map-svg {
        display: block;
        overflow: visible;
        touch-action: none;
        cursor: grab;
      }
      .map-svg.is-panning {
        cursor: grabbing;
      }
      .map-controls {
        position: absolute;
        z-index: 2;
        top: 12px;
        right: 12px;
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 4px;
        border: 1px solid rgba(148, 163, 184, 0.35);
        border-radius: 8px;
        background: var(--ngx-chart-bg, #ffffff);
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.12);
      }
      .map-controls button {
        min-width: 28px;
        min-height: 28px;
        padding: 3px 7px;
        border: 0;
        border-radius: 5px;
        background: transparent;
        color: var(--ngx-chart-title-color, #1e293b);
        font: inherit;
        cursor: pointer;
      }
      .map-controls button:hover:not(:disabled) {
        background: rgba(148, 163, 184, 0.18);
      }
      .map-controls button:focus-visible {
        outline: 2px solid var(--primary-color, #4f46e5);
        outline-offset: 1px;
      }
      .map-controls button:disabled {
        color: #94a3b8;
        cursor: default;
      }
      .dark .map-controls button {
        color: #f8fafc;
      }
      .map-zoom-level {
        min-width: 38px;
        color: #64748b;
        font-size: 10px;
        text-align: center;
      }
      .dark .map-zoom-level {
        color: #94a3b8;
      }
      .map-region {
        cursor: pointer;
        transition:
          fill 0.2s,
          stroke-width 0.15s,
          filter 0.15s;
      }
      .map-region.highlighted {
        filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.25));
      }
      .map-region:focus-visible {
        stroke: var(--primary-color, #4f46e5);
        stroke-width: 3px;
        outline: none;
      }
      .map-location {
        cursor: pointer;
        transition: r 0.15s ease;
      }
      .map-location:focus-visible {
        stroke: var(--primary-color, #4f46e5);
        stroke-width: 3px;
        outline: none;
      }

      /* Legend Gradient */
      .chart-legend {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 16px;
        justify-content: flex-end;
      }
      .legend-label {
        font-size: 11px;
        color: #64748b;
        font-weight: 600;
      }
      .dark .legend-label {
        color: #94a3b8;
      }
      .legend-bar {
        width: 120px;
        height: 10px;
        border-radius: 4px;
      }

      /* Glassmorphic Tooltip */
      .chart-tooltip {
        position: absolute;
        pointer-events: none;
        transform: translate(-50%, -100%) translateY(-10px);
        background: var(--ngx-chart-tooltip-bg, rgba(15, 23, 42, 0.92));
        backdrop-filter: blur(12px);
        -webkit-backdrop-filter: blur(12px);
        color: var(--ngx-chart-tooltip-color, #f8fafc);
        padding: 10px 14px;
        border-radius: 10px;
        font-size: 12px;
        min-width: 140px;
        box-shadow:
          0 10px 25px -5px rgba(0, 0, 0, 0.3),
          0 8px 10px -6px rgba(0, 0, 0, 0.3);
        border: 1px solid rgba(255, 255, 255, 0.1);
        z-index: 100;
        transition:
          left 0.1s cubic-bezier(0.16, 1, 0.3, 1),
          top 0.1s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .tt-cat {
        font-weight: 700;
        margin-bottom: 6px;
        font-size: 12.5px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.15);
        padding-bottom: 4px;
        color: #38bdf8;
      }
      .tt-row {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 4px;
      }
      .label-row {
        font-style: italic;
        color: rgba(255, 255, 255, 0.7);
        font-size: 11px;
        margin-top: 6px;
        border-top: 1px dashed rgba(255, 255, 255, 0.1);
        padding-top: 4px;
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

      /* Export styles removed */
      .chart-svg-container {
        position: relative;
        width: 100%;
      }
    `,
  ],
})
export class MapChoroplethComponent {
  private readonly exportSvc = inject(ChartExportService);
  private readonly i18n = inject(NGX_CORE_I18N);

  title = input<string>('Region Distribution');
  data = input<ChoroplethDataPoint[]>([]);
  boundaries = input<ChoroplethBoundary[]>([]);
  locations = input<ChoroplethLocation[]>([]);
  height = input<number>(400);
  colors = input<string[]>(['#e0f2fe', '#0284c7']); // minColor, maxColor
  noDataColor = input<string>('#e2e8f0');
  showLegend = input<boolean>(true);
  showExport = input<boolean>(false);
  theme = input<'light' | 'dark'>('light');

  containerWidth = signal<number>(600);
  hoveredRegionId = signal<string | null>(null);
  hoveredLocationId = signal<string | null>(null);
  drillPath = signal<ChoroplethBoundary[]>([]);
  readonly minZoom = 1;
  readonly maxZoom = 8;
  zoom = signal(this.minZoom);
  pan = signal({ x: 0, y: 0 });
  isPanning = signal(false);
  tooltip = signal<any | null>(null);
  tooltipX = signal<number>(0);
  tooltipY = signal<number>(0);
  zoomPercent = computed(() => Math.round(this.zoom() * 100));
  isDefaultView = computed(() => this.zoom() === this.minZoom && this.pan().x === 0 && this.pan().y === 0);
  mapTransform = computed(() => {
    const centerX = this.containerWidth() / 2;
    const centerY = this.height() / 2;
    const { x, y } = this.pan();
    return `translate(${centerX + x} ${centerY + y}) scale(${this.zoom()}) translate(${-centerX} ${-centerY})`;
  });

  svgEl = viewChild<ElementRef<SVGElement>>('svgEl');
  private container = viewChild<ElementRef>('container');

  activeBoundaryLevel = computed(() => this.visibleBoundaries()[0]?.level ?? this.drillPath().at(-1)?.level ?? '');
  visibleBoundaries = computed(() => {
    const parentId = this.drillPath().at(-1)?.id;
    return this.boundaries().filter(region => (region.parentId ?? undefined) === parentId);
  });
  private projector = computed(() => {
    const width = this.containerWidth();
    const height = this.height();
    const padding = { top: 16, right: 16, bottom: 16, left: 16 };
    if (this.boundaries().length === 0) {
      return (lng: number, lat: number) => project(lng, lat, width, height, padding);
    }
    return fitMapProjection(
      this.visibleBoundaries().map(region => region.polygons),
      width,
      height,
      padding
    );
  });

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
  }

  minVal = computed(() => {
    const raw = this.data();
    if (raw.length === 0) return 0;
    return Math.min(...raw.map(d => d.value));
  });

  maxVal = computed(() => {
    const raw = this.data();
    if (raw.length === 0) return 100;
    return Math.max(...raw.map(d => d.value));
  });

  legendGradient = computed(() => {
    const cols = this.colors();
    const c1 = cols[0] || '#e0f2fe';
    const c2 = cols[1] || '#0284c7';
    return `linear-gradient(to right, ${c1}, ${c2})`;
  });

  computedRegions = computed(() => {
    const w = this.containerWidth();
    const h = this.height();
    const rawData = this.data();
    const min = this.minVal();
    const max = this.maxVal();
    const minColor = this.colors()[0] || '#e0f2fe';
    const maxColor = this.colors()[1] || '#0284c7';
    const emptyColor = this.theme() === 'dark' ? '#1e293b' : this.noDataColor();

    const regions = this.boundaries().length > 0 ? this.visibleBoundaries() : WORLD_MAP_DATA;
    const projector = this.projector();
    return regions.map(region => {
      const boundary = this.boundaries().length > 0 ? (region as ChoroplethBoundary) : undefined;
      const path = getSvgPath(region.polygons, w, h, undefined, projector);
      const dataRegionId = region.dataRegionId ?? region.id;
      const dataPoint = rawData.find(d => d.regionId.toUpperCase() === dataRegionId.toUpperCase());

      let fillColor = emptyColor;
      let value = 0;
      let hasData = false;
      let label = '';

      if (dataPoint) {
        hasData = true;
        value = dataPoint.value;
        label = dataPoint.label || '';
        const range = max - min || 1;
        const factor = Math.max(0, Math.min(1, (value - min) / range));
        fillColor = this.interpolateColor(minColor, maxColor, factor);
      }

      return {
        id: region.id,
        name: region.name,
        level: boundary?.level,
        state: boundary?.state,
        district: boundary?.district,
        village: boundary?.village,
        path,
        value,
        hasData,
        label,
        fillColor,
      };
    });
  });

  computedLocations = computed(() => {
    const path = this.drillPath();
    const selected = this.locations().filter(location =>
      path.every((region, index) => {
        const key = region.level;
        if (key !== 'state' && key !== 'district' && key !== 'village') return true;
        const locationValue = location[key];
        if (locationValue) {
          return [region.name, region.id].some(value => value.toLowerCase() === locationValue.toLowerCase());
        }
        if (location.boundaryId && index === path.length - 1) {
          const locationBoundary = this.boundaries().find(boundary => boundary.id === location.boundaryId);
          let current = locationBoundary;
          while (current) {
            if (current.id === region.id) return true;
            current = this.boundaries().find(boundary => boundary.id === current?.parentId);
          }
          return false;
        }
        return true;
      })
    );
    const projector = this.projector();
    return selected
      .filter(location => Number.isFinite(location.lat) && Number.isFinite(location.lng))
      .map(raw => ({ raw, ...projector(raw.lng, raw.lat) }));
  });

  accessibleRegionLabel(region: {
    name: string;
    value: number;
    hasData: boolean;
    label: string;
    level?: string;
    state?: string;
    district?: string;
    village?: string;
  }): string {
    const value = region.hasData ? fmtNum(region.value) : 'no data';
    const hierarchy = [region.state, region.district, region.village].filter(Boolean).join(', ');
    return (
      this.i18n.chart.choroplethRegionDescription?.(region.name, value, region.label) ??
      `${region.level ? `${region.level}: ` : ''}${region.name}: ${value}${hierarchy ? `; ${hierarchy}` : ''}${region.label ? `; ${region.label}` : ''}`
    );
  }

  onRegionHover(region: any) {
    this.hoveredLocationId.set(null);
    this.hoveredRegionId.set(region.id);
    this.tooltip.set({
      name: region.name,
      value: region.hasData ? region.value : undefined,
      label: region.hasData ? region.label : 'No Data',
      color: region.fillColor,
      level: region.level,
      state: region.state ?? (region.level === 'state' ? region.name : undefined),
      district: region.district ?? (region.level === 'district' ? region.name : undefined),
      village: region.village ?? (region.level === 'village' ? region.name : undefined),
    });
  }

  onRegionFocus(region: any, event: FocusEvent): void {
    this.onRegionHover(region);
    const mark = event.currentTarget as SVGElement;
    const containerEl = this.container()?.nativeElement as HTMLElement | undefined;
    if (!containerEl) return;
    const containerRect = containerEl.getBoundingClientRect();
    const markRect = mark.getBoundingClientRect();
    this.tooltipX.set(markRect.left + markRect.width / 2 - containerRect.left);
    this.tooltipY.set(markRect.top + markRect.height / 2 - containerRect.top);
  }

  drillIntoRegion(region: { id: string }): void {
    const childExists = this.boundaries().some(boundary => boundary.parentId === region.id);
    if (!childExists) return;
    const selected = this.visibleBoundaries().find(boundary => boundary.id === region.id);
    if (!selected) return;
    this.drillPath.update(path => [...path, selected]);
    this.resetView();
    this.hoveredRegionId.set(null);
    this.tooltip.set(null);
  }

  drillTo(index: number): void {
    this.drillPath.update(path => path.slice(0, index + 1));
    this.resetView();
    this.hoveredRegionId.set(null);
    this.tooltip.set(null);
  }

  zoomIn(): void {
    this.zoomAt(1.25, this.containerWidth() / 2, this.height() / 2);
  }

  zoomOut(): void {
    this.zoomAt(1 / 1.25, this.containerWidth() / 2, this.height() / 2);
  }

  resetView(): void {
    this.zoom.set(this.minZoom);
    this.pan.set({ x: 0, y: 0 });
  }

  onMapWheel(event: WheelEvent): void {
    event.preventDefault();
    const bounds = (event.currentTarget as SVGSVGElement).getBoundingClientRect();
    const factor = event.deltaY < 0 ? 1.15 : 1 / 1.15;
    this.zoomAt(factor, event.clientX - bounds.left, event.clientY - bounds.top);
  }

  onMapPointerDown(event: PointerEvent): void {
    const svg = this.svgEl()?.nativeElement;
    if (event.button !== 0 || !svg?.contains(event.target as Node)) return;
    const { x, y } = this.pan();
    const target = event.target as Element;
    this.panStart = {
      clientX: event.clientX,
      clientY: event.clientY,
      x,
      y,
      startedOnRegion: target.classList?.contains('map-region') ?? false,
    };
  }

  onMapPointerMove(event: PointerEvent): void {
    if (!this.panStart) return;
    const deltaX = event.clientX - this.panStart.clientX;
    const deltaY = event.clientY - this.panStart.clientY;
    if (!this.isPanning() && Math.hypot(deltaX, deltaY) < 4) return;
    if (!this.isPanning()) {
      this.isPanning.set(true);
      this.svgEl()?.nativeElement.setPointerCapture(event.pointerId);
    }
    this.pan.set({
      x: this.panStart.x + deltaX,
      y: this.panStart.y + deltaY,
    });
    event.preventDefault();
  }

  onMapPointerUp(event: PointerEvent): void {
    if (!this.panStart) return;
    const startedOnRegion = this.panStart.startedOnRegion;
    const wasPanning = this.isPanning();
    this.panStart = null;
    this.isPanning.set(false);
    const svg = this.svgEl()?.nativeElement;
    if (wasPanning && svg?.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
    if (wasPanning && startedOnRegion) {
      this.suppressRegionClick = true;
      setTimeout(() => (this.suppressRegionClick = false), 0);
    }
  }

  onRegionClick(region: { id: string }): void {
    if (this.suppressRegionClick) {
      this.suppressRegionClick = false;
      return;
    }
    this.drillIntoRegion(region);
  }

  private panStart: { clientX: number; clientY: number; x: number; y: number; startedOnRegion: boolean } | null = null;
  private suppressRegionClick = false;

  private zoomAt(factor: number, x: number, y: number): void {
    const currentZoom = this.zoom();
    const nextZoom = Math.max(this.minZoom, Math.min(this.maxZoom, currentZoom * factor));
    if (nextZoom === currentZoom) return;
    if (nextZoom === this.minZoom) {
      this.resetView();
      return;
    }

    const ratio = nextZoom / currentZoom;
    const centerX = this.containerWidth() / 2;
    const centerY = this.height() / 2;
    const currentPan = this.pan();
    this.pan.set({
      x: x - centerX - ratio * (x - centerX - currentPan.x),
      y: y - centerY - ratio * (y - centerY - currentPan.y),
    });
    this.zoom.set(nextZoom);
  }

  accessibleLocationLabel(location: ChoroplethLocation): string {
    const hierarchy = [location.state, location.district, location.village].filter(Boolean).join(', ');
    return `${location.label}; latitude ${location.lat}, longitude ${location.lng}${hierarchy ? `; ${hierarchy}` : ''}`;
  }

  onLocationHover(location: ChoroplethLocation): void {
    this.hoveredRegionId.set(null);
    this.hoveredLocationId.set(location.id);
    this.tooltip.set({
      name: location.label,
      value: location.value,
      label: location.value === undefined ? undefined : 'Value',
      color: location.color || '#f97316',
      lat: location.lat,
      lng: location.lng,
      state: location.state,
      district: location.district,
      village: location.village,
    });
  }

  onLocationFocus(location: ChoroplethLocation, event: FocusEvent): void {
    this.onLocationHover(location);
    const mark = event.currentTarget as SVGElement;
    const containerEl = this.container()?.nativeElement as HTMLElement | undefined;
    if (!containerEl) return;
    const containerRect = containerEl.getBoundingClientRect();
    const markRect = mark.getBoundingClientRect();
    this.tooltipX.set(markRect.left + markRect.width / 2 - containerRect.left);
    this.tooltipY.set(markRect.top + markRect.height / 2 - containerRect.top);
  }

  onRegionMouseMove(event: MouseEvent) {
    const containerEl = this.container()?.nativeElement;
    if (containerEl) {
      const rect = containerEl.getBoundingClientRect();
      this.tooltipX.set(event.clientX - rect.left);
      this.tooltipY.set(event.clientY - rect.top);
    }
  }

  onMouseLeave() {
    this.hoveredRegionId.set(null);
    this.hoveredLocationId.set(null);
    this.tooltip.set(null);
  }

  onExport(type: ExportFormat): void {
    if (type === 'json') this.exportToJson();
    else if (type === 'csv') this.exportToCsv();
    else if (type === 'svg') this.exportToSvg();
    else if (type === 'pdf') this.exportToPdf();
  }

  exportToJson(): void {
    const data = this.data();
    if (!data.length) return;
    this.exportSvc.downloadJson(data, 'choropleth-data.json');
  }

  exportToCsv(): void {
    const data = this.data();
    if (!data.length) return;
    const headers = ['RegionId', 'Value', 'Label'];
    const rows = data.map(d => [d.regionId, d.value, d.label || '']);
    this.exportSvc.downloadCsv(headers, rows, 'choropleth-data.csv');
  }

  exportToSvg(): void {
    this.exportSvc.downloadSvg(this.svgEl()?.nativeElement, 'choropleth-map.svg');
  }

  exportToPdf(): void {
    this.exportSvc.downloadPdf(this.svgEl()?.nativeElement, 'Choropleth Map', 'choropleth-map.pdf');
  }

  private interpolateColor(color1: string, color2: string, factor: number): string {
    const c1 = this.parseHex(color1);
    const c2 = this.parseHex(color2);
    const r = Math.round(c1.r + factor * (c2.r - c1.r));
    const g = Math.round(c1.g + factor * (c2.g - c1.g));
    const b = Math.round(c1.b + factor * (c2.b - c1.b));
    return `rgb(${r}, ${g}, ${b})`;
  }

  private parseHex(hex: string) {
    let clean = hex.replace('#', '');
    if (clean.length === 3) {
      clean = clean
        .split('')
        .map(c => c + c)
        .join('');
    }
    const num = parseInt(clean, 16);
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255,
    };
  }

  readonly fmtNum = fmtNum;
}
