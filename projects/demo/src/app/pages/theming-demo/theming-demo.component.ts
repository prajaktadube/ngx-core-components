import { Component, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { DemoAnalyticsService } from '../../core/demo-analytics.service';
import {
  BarChartComponent,
  LineChartComponent,
  PieChartComponent,
  ChartSeries,
  ChartDataPoint,
  TextBoxComponent,
  DropdownComponent,
  DropdownOption,
  DataGridComponent,
  GridColumnDef,
  TreeViewComponent,
  TreeNode,
  TooltipDirective,
  PopoverComponent,
  GanttChartComponent,
  GanttTask,
  GanttDependency,
  GanttConfig,
  ZoomLevel,
  GanttTaskChangeEvent,
  NgxDensityMode,
  NgxThemeService,
} from 'ngx-core-components';
import { getSampleTasks, getSampleDependencies } from '../../data/sample-tasks';

interface CssVar {
  name: string;
  value: string;
  type: 'color' | 'text';
  label: string;
}
interface ThemePreset {
  name: string;
  accent: string;
  vars: Record<string, string>;
}
interface ApiRow {
  name: string;
  type: string;
  default: string;
  description: string;
}
interface ContrastCheck {
  label: string;
  fg: string;
  bg: string;
  ratio: number;
  grade: 'AAA' | 'AA' | 'AA Large' | 'Fail';
}
type ExportFormat = 'css' | 'tailwind' | 'dtcg';

@Component({
  selector: 'app-theming-demo',
  standalone: true,
  imports: [
    BarChartComponent,
    LineChartComponent,
    PieChartComponent,
    TextBoxComponent,
    DropdownComponent,
    DataGridComponent,
    TreeViewComponent,
    TooltipDirective,
    PopoverComponent,
    GanttChartComponent,
  ],
  template: `
    <div class="theming-page">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-header-text">
          <h1>ThemeBuilder</h1>
          <p>
            Every component exposes CSS custom properties (<code>--ngx-*</code>) for full visual control. Pick a preset,
            tune density &amp; radius, check <strong>WCAG AA/AAA</strong> contrast live, and export CSS, Tailwind v4, or
            <strong>W3C DTCG JSON</strong> for Figma Tokens Studio.
          </p>
        </div>
        <div class="header-badges">
          <span class="badge badge-purple">W3C DTCG</span>
          <span class="badge badge-blue">WCAG AA/AAA</span>
        </div>
      </div>

      <!-- Global presets -->
      <div class="preset-bar">
        <span class="preset-label">Global theme preset:</span>
        @for (p of presets; track p.name) {
          <button
            class="preset-btn"
            [class.active]="activePreset() === p.name"
            [style.border-color]="activePreset() === p.name ? p.accent : ''"
            [style.color]="activePreset() === p.name ? p.accent : ''"
            (click)="applyPreset(p)"
          >
            <span class="preset-dot" [style.background]="p.accent"></span>
            {{ p.name }}
          </button>
        }
        <button type="button" class="reset-btn" (click)="resetTheme()">↺ Reset</button>
      </div>

      <!-- Density, Radius & Contrast Checker -->
      <div class="builder-controls-grid">
        <div class="control-card">
          <div class="control-card-title">Layout Density &amp; Corner Radius</div>
          <div class="control-row">
            <span class="control-label">Density</span>
            <div class="density-group" role="group" aria-label="Layout density">
              @for (d of densityModes; track d) {
                <button
                  type="button"
                  class="density-btn"
                  [class.active]="activeDensity() === d"
                  (click)="setDensity(d)"
                >
                  {{ d }}
                </button>
              }
            </div>
          </div>
          <div class="control-row">
            <label class="control-label" for="tb-radius-slider">Radius ({{ radiusPx() }}px)</label>
            <input
              id="tb-radius-slider"
              type="range"
              min="0"
              max="16"
              step="1"
              [value]="radiusPx()"
              (input)="setRadius(+$any($event.target).value)"
            />
          </div>
        </div>

        <div class="control-card">
          <div class="control-card-title">Live WCAG Contrast Check</div>
          <div class="contrast-grid">
            @for (c of contrastChecks(); track c.label) {
              <div class="contrast-item">
                <span class="contrast-swatches" aria-hidden="true">
                  <span class="contrast-dot" [style.background]="c.bg">
                    <span [style.color]="c.fg">Aa</span>
                  </span>
                </span>
                <div class="contrast-meta">
                  <span class="contrast-label">{{ c.label }}</span>
                  <span class="contrast-ratio">{{ c.ratio.toFixed(2) }}:1</span>
                </div>
                <span
                  class="contrast-badge"
                  [class.grade-aaa]="c.grade === 'AAA'"
                  [class.grade-aa]="c.grade === 'AA'"
                  [class.grade-large]="c.grade === 'AA Large'"
                  [class.grade-fail]="c.grade === 'Fail'"
                  >{{ c.grade }}</span
                >
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Tab nav -->
      <div class="tab-nav">
        @for (tab of tabs; track tab.id) {
          <button class="tab-btn" [class.active]="activeTab() === tab.id" (click)="activeTab.set(tab.id)">
            {{ tab.icon }} {{ tab.label }}
          </button>
        }
      </div>

      <!-- ===== CHARTS ===== -->
      @if (activeTab() === 'charts') {
        <div class="tab-content">
          <div class="preview-panel">
            <div class="preview-title">Live Preview</div>
            <div class="preview-area" #chartPreview>
              <div class="preview-grid-2">
                <div class="preview-card">
                  <div class="preview-card-label">Bar Chart</div>
                  <ngx-bar-chart
                    [series]="barSeries"
                    [categories]="months"
                    [showLegend]="true"
                    [showGrid]="true"
                    [height]="180"
                  />
                </div>
                <div class="preview-card">
                  <div class="preview-card-label">Line Chart</div>
                  <ngx-line-chart
                    [series]="lineSeries"
                    [categories]="months"
                    [showArea]="true"
                    [showLegend]="true"
                    [height]="180"
                  />
                </div>
                <div class="preview-card">
                  <div class="preview-card-label">Pie Chart</div>
                  <ngx-pie-chart [data]="pieData" mode="pie" [showLegend]="true" [height]="180" />
                </div>
                <div class="preview-card">
                  <div class="preview-card-label">Donut Chart</div>
                  <ngx-pie-chart
                    [data]="pieData"
                    mode="donut"
                    centerTitle="Revenue"
                    [showLegend]="true"
                    [height]="180"
                  />
                </div>
              </div>
            </div>
          </div>
          <div class="vars-panel">
            <div class="vars-title">CSS Custom Properties</div>
            @for (v of chartVars(); track v.name) {
              <div class="var-row">
                <label class="var-name" [title]="v.name">{{ v.name }}</label>
                @if (v.type === 'color') {
                  <input
                    type="color"
                    class="color-swatch"
                    [value]="v.value"
                    (input)="updateVar('charts', v.name, $any($event.target).value)"
                  />
                } @else {
                  <input
                    type="text"
                    class="text-swatch"
                    [value]="v.value"
                    (change)="updateVar('charts', v.name, $any($event.target).value)"
                  />
                }
                <span class="var-val">{{ v.value }}</span>
              </div>
            }
            <div class="vars-usage">
              <div class="usage-title">Usage</div>
              <pre class="mini-code">
ngx-bar-chart, ngx-line-chart,
ngx-pie-chart, ngx-sparkline &#123;
  --ngx-chart-bg: #ffffff;
  --ngx-chart-axis: #ced4da;
  --ngx-chart-axis-text: #6c757d;
  --ngx-chart-grid: #e9ecef;
  --ngx-chart-tooltip-bg: #1e1e1e;
&#125;</pre>
            </div>
          </div>
        </div>
      }

      <!-- ===== INPUTS ===== -->
      @if (activeTab() === 'inputs') {
        <div class="tab-content">
          <div class="preview-panel">
            <div class="preview-title">Live Preview</div>
            <div class="preview-area">
              <div class="preview-inputs">
                <ngx-textbox value="" label="Full Name" placeholder="Enter your name" hint="Required field" />
                <ngx-textbox
                  value=""
                  label="Email"
                  type="email"
                  placeholder="user@example.com"
                  error="Invalid email format"
                />
                <ngx-textbox value="Read only value" label="Read Only" [readonly]="true" />
                <ngx-textbox value="" label="Disabled" [disabled]="true" placeholder="Disabled" />
                <ngx-dropdown
                  [options]="dropdownOptions"
                  [value]="null"
                  label="Country"
                  placeholder="Select a country..."
                />
                <ngx-dropdown
                  [options]="dropdownOptions"
                  [value]="null"
                  label="Filterable"
                  [filterable]="true"
                  placeholder="Search..."
                />
              </div>
            </div>
          </div>
          <div class="vars-panel">
            <div class="vars-title">CSS Custom Properties</div>
            @for (v of inputVars(); track v.name) {
              <div class="var-row">
                <label class="var-name" [title]="v.name">{{ v.name }}</label>
                @if (v.type === 'color') {
                  <input
                    type="color"
                    class="color-swatch"
                    [value]="v.value"
                    (input)="updateVar('inputs', v.name, $any($event.target).value)"
                  />
                } @else {
                  <input
                    type="text"
                    class="text-swatch"
                    [value]="v.value"
                    (change)="updateVar('inputs', v.name, $any($event.target).value)"
                  />
                }
                <span class="var-val">{{ v.value }}</span>
              </div>
            }
            <div class="vars-usage">
              <div class="usage-title">Usage</div>
              <pre class="mini-code">
ngx-textbox, ngx-dropdown,
ngx-date-picker, ngx-multi-select,
ngx-checkbox, ngx-radio-group,
ngx-autocomplete &#123;
  --ngx-input-bg: #ffffff;
  --ngx-input-border: #ced4da;
  --ngx-input-text: #212529;
  --ngx-input-label: #495057;
  --ngx-input-focus: #1a73e8;
  --ngx-input-error: #e74c3c;
  --ngx-input-radius: 4px;
&#125;</pre>
            </div>
          </div>
        </div>
      }

      <!-- ===== GRID ===== -->
      @if (activeTab() === 'grid') {
        <div class="tab-content">
          <div class="preview-panel">
            <div class="preview-title">Live Preview</div>
            <div class="preview-area">
              <ngx-data-grid
                [data]="gridRows"
                [columns]="gridCols"
                [pageSize]="5"
                [striped]="true"
                [selectable]="true"
              />
            </div>
          </div>
          <div class="vars-panel">
            <div class="vars-title">CSS Custom Properties</div>
            @for (v of gridVars(); track v.name) {
              <div class="var-row">
                <label class="var-name" [title]="v.name">{{ v.name }}</label>
                @if (v.type === 'color') {
                  <input
                    type="color"
                    class="color-swatch"
                    [value]="v.value"
                    (input)="updateVar('grid', v.name, $any($event.target).value)"
                  />
                } @else {
                  <input
                    type="text"
                    class="text-swatch"
                    [value]="v.value"
                    (change)="updateVar('grid', v.name, $any($event.target).value)"
                  />
                }
                <span class="var-val">{{ v.value }}</span>
              </div>
            }
            <div class="vars-usage">
              <div class="usage-title">Usage</div>
              <pre class="mini-code">
ngx-data-grid &#123;
  --ngx-grid-header-bg: #f8f9fa;
  --ngx-grid-border: #dee2e6;
  --ngx-grid-hover-bg: #f1f3f5;
  --ngx-grid-selected-bg: #e8f0fe;
  --ngx-grid-stripe-bg: #f8f9fa;
&#125;</pre>
            </div>
          </div>
        </div>
      }

      <!-- ===== TREE & LIST ===== -->
      @if (activeTab() === 'tree') {
        <div class="tab-content">
          <div class="preview-panel">
            <div class="preview-title">Live Preview</div>
            <div class="preview-area">
              <div
                style="max-height:320px; border:1px solid var(--ngx-tree-border,#e9ecef); border-radius:6px; overflow:hidden;"
              >
                <ngx-tree-view [nodes]="treeNodes" [selectable]="true" />
              </div>
            </div>
          </div>
          <div class="vars-panel">
            <div class="vars-title">CSS Custom Properties</div>
            @for (v of treeVars(); track v.name) {
              <div class="var-row">
                <label class="var-name" [title]="v.name">{{ v.name }}</label>
                @if (v.type === 'color') {
                  <input
                    type="color"
                    class="color-swatch"
                    [value]="v.value"
                    (input)="updateVar('tree', v.name, $any($event.target).value)"
                  />
                } @else {
                  <input
                    type="text"
                    class="text-swatch"
                    [value]="v.value"
                    (change)="updateVar('tree', v.name, $any($event.target).value)"
                  />
                }
                <span class="var-val">{{ v.value }}</span>
              </div>
            }
            <div class="vars-usage">
              <div class="usage-title">Usage</div>
              <pre class="mini-code">
ngx-tree-view &#123;
  --ngx-tree-hover-bg: #f1f3f5;
  --ngx-tree-selected-bg: #e8f0fe;
  --ngx-tree-selected-color: #1a73e8;
  --ngx-tree-border: #e9ecef;
&#125;

ngx-list-view &#123;
  --ngx-list-hover-bg: #f1f3f5;
  --ngx-list-selected-bg: #e8f0fe;
  --ngx-list-border: #e9ecef;
&#125;</pre>
            </div>
          </div>
        </div>
      }

      <!-- ===== TOOLTIP ===== -->
      @if (activeTab() === 'tooltip') {
        <div class="tab-content">
          <div class="preview-panel">
            <div class="preview-title">Live Preview</div>
            <div class="preview-area">
              <div class="tooltip-preview-row">
                <button class="demo-btn" [ngxTooltip]="'Tooltip on top'" tooltipPosition="top">Top</button>
                <button class="demo-btn" [ngxTooltip]="'Tooltip on bottom'" tooltipPosition="bottom">Bottom</button>
                <button class="demo-btn" [ngxTooltip]="'Tooltip on left'" tooltipPosition="left">Left</button>
                <button class="demo-btn" [ngxTooltip]="'Tooltip on right'" tooltipPosition="right">Right</button>
              </div>
              <div style="margin-top:20px;">
                <ngx-popover title="Popover Demo" position="bottom">
                  <button class="demo-btn" popoverTrigger>Open Popover ▾</button>
                  <div popoverBody>
                    <p style="margin:0;font-size:13px;">Popover body content here.</p>
                  </div>
                </ngx-popover>
              </div>
            </div>
          </div>
          <div class="vars-panel">
            <div class="vars-title">CSS Custom Properties</div>
            @for (v of tooltipVars(); track v.name) {
              <div class="var-row">
                <label class="var-name" [title]="v.name">{{ v.name }}</label>
                @if (v.type === 'color') {
                  <input
                    type="color"
                    class="color-swatch"
                    [value]="v.value"
                    (input)="updateVar('tooltip', v.name, $any($event.target).value)"
                  />
                } @else {
                  <input
                    type="text"
                    class="text-swatch"
                    [value]="v.value"
                    (change)="updateVar('tooltip', v.name, $any($event.target).value)"
                  />
                }
                <span class="var-val">{{ v.value }}</span>
              </div>
            }
            <div class="vars-usage">
              <div class="usage-title">Usage</div>
              <pre class="mini-code">
/* Global or per-host */
:root &#123;
  --ngx-tooltip-bg: #1e1e1e;
  --ngx-tooltip-color: #ffffff;
  --ngx-popover-bg: #ffffff;
  --ngx-popover-border: #dee2e6;
  --ngx-popover-header-bg: #f8f9fa;
  --ngx-popover-shadow:
    0 4px 24px rgba(0,0,0,0.12);
&#125;</pre>
            </div>
          </div>
        </div>
      }

      <!-- ===== GANTT ===== -->
      @if (activeTab() === 'gantt') {
        <div class="tab-content gantt-tab">
          <div class="preview-panel gantt-preview">
            <div class="preview-title">Live Preview</div>
            <div class="gantt-area">
              <ngx-gantt-chart
                [tasks]="ganttTasks"
                [dependencies]="ganttDeps"
                [config]="ganttConfig"
                (taskChange)="onTaskChange($event)"
              />
            </div>
          </div>
          <div class="vars-panel">
            <div class="vars-title">CSS Custom Properties</div>
            @for (v of ganttVars(); track v.name) {
              <div class="var-row">
                <label class="var-name" [title]="v.name">{{ v.name }}</label>
                @if (v.type === 'color') {
                  <input
                    type="color"
                    class="color-swatch"
                    [value]="v.value"
                    (input)="updateVar('gantt', v.name, $any($event.target).value)"
                  />
                } @else {
                  <input
                    type="text"
                    class="text-swatch"
                    [value]="v.value"
                    (change)="updateVar('gantt', v.name, $any($event.target).value)"
                  />
                }
                <span class="var-val">{{ v.value }}</span>
              </div>
            }
          </div>
        </div>
      }

      <!-- ===== GENERATED CSS OUTPUT ===== -->
      <div class="css-output-panel">
        <div class="css-output-header">
          <div>
            <div class="css-output-title">How to Use</div>
            <div class="css-output-subtitle">
              1) Pick a preset or tweak variables in tabs, 2) copy the generated CSS, 3) paste it into
              <code>styles.scss</code> (global) or a scoped host selector.
            </div>
          </div>
        </div>
      </div>

      <div class="css-output-panel">
        <div class="css-output-header">
          <div>
            <div class="css-output-title">API Reference</div>
            <div class="css-output-subtitle">
              Theme groups map CSS variable prefixes to the component selectors shown in each tab.
            </div>
          </div>
        </div>
        <div class="api-table-wrap">
          <table class="api-table">
            <thead>
              <tr>
                <th>Theme Group</th>
                <th>Selectors</th>
                <th>Primary Variables</th>
                <th>Description</th>
              </tr>
            </thead>
            <tbody>
              @for (row of themeGroupApi; track row.name) {
                <tr>
                  <td class="api-name">{{ row.name }}</td>
                  <td class="api-type">{{ row.type }}</td>
                  <td class="api-default">{{ row.default }}</td>
                  <td>{{ row.description }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- ===== GENERATED EXPORT OUTPUT ===== -->
      <div class="css-output-panel">
        <div class="css-output-header">
          <div>
            <div class="css-output-title">Export Theme &amp; Design Tokens</div>
            <div class="css-output-subtitle">
              Copy or download <code>theme.css</code>, <code>tailwind-v4.css</code>, or W3C DTCG JSON for
              <strong>Figma Tokens Studio</strong>.
            </div>
          </div>
          <div class="export-actions">
            <div class="export-tabs" role="tablist" aria-label="Export format">
              <button
                type="button"
                role="tab"
                class="export-tab"
                [class.active]="exportFormat() === 'css'"
                [attr.aria-selected]="exportFormat() === 'css'"
                (click)="exportFormat.set('css')"
              >
                theme.css
              </button>
              <button
                type="button"
                role="tab"
                class="export-tab"
                [class.active]="exportFormat() === 'tailwind'"
                [attr.aria-selected]="exportFormat() === 'tailwind'"
                (click)="exportFormat.set('tailwind')"
              >
                tailwind-v4.css
              </button>
              <button
                type="button"
                role="tab"
                class="export-tab"
                [class.active]="exportFormat() === 'dtcg'"
                [attr.aria-selected]="exportFormat() === 'dtcg'"
                (click)="exportFormat.set('dtcg')"
              >
                Figma JSON
              </button>
            </div>
            <button type="button" class="download-btn" (click)="downloadExport()">⬇ Download</button>
            <button type="button" class="copy-btn" [class.copied]="copied()" (click)="copyGeneratedCss()">
              @if (copied()) {
                ✅ Copied!
              } @else {
                📋 Copy
              }
            </button>
          </div>
        </div>
        <pre class="css-output-code">{{ activeExportCode() }}</pre>
        @if (exportFormat() === 'dtcg') {
          <div class="figma-hint">
            <strong>Figma import (Tokens Studio):</strong> 1) Open Tokens Studio (free tier) → 2) Settings → Local JSON
            → Import <code>design-tokens.json</code> → 3) Sync sets to Figma Variables.
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
      }
      .theming-page {
        padding: 24px 28px;
        max-width: 1200px;
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      /* Header */
      .page-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 16px;
        border-bottom: 1px solid #e9ecef;
      }
      .page-header-text h1 {
        margin: 0 0 6px;
        font-size: 24px;
        font-weight: 800;
        color: #1a1a2e;
      }
      .page-header-text p {
        margin: 0;
        font-size: 13px;
        color: #6c757d;
        line-height: 1.6;
        max-width: 600px;
      }
      .page-header-text code {
        background: #f1f3f5;
        padding: 1px 6px;
        border-radius: 3px;
        font-size: 12px;
        font-family: monospace;
        color: #e74c3c;
      }
      .header-badges {
        display: flex;
        gap: 8px;
        flex-shrink: 0;
      }
      .badge {
        font-size: 11px;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 12px;
      }
      .badge-purple {
        background: #f3e8ff;
        color: #7c3aed;
      }
      .badge-blue {
        background: #e8f0fe;
        color: var(--primary-color, #0d9488);
      }

      /* Preset bar */
      .preset-bar {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
        padding: 10px 14px;
        background: #f8f9fa;
        border: 1px solid #e9ecef;
        border-radius: 8px;
      }
      .preset-label {
        font-size: 12px;
        font-weight: 600;
        color: #6c757d;
        flex-shrink: 0;
        margin-right: 2px;
      }
      .preset-btn {
        display: flex;
        align-items: center;
        gap: 5px;
        padding: 5px 10px;
        background: #fff;
        border: 1px solid #dee2e6;
        border-radius: 20px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        color: #495057;
        transition: all 0.12s;
        white-space: nowrap;
      }
      .preset-btn:hover {
        border-color: #adb5bd;
      }
      .preset-btn.active {
        background: #fff;
        font-weight: 700;
      }
      .preset-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .reset-btn {
        margin-left: auto;
        padding: 6px 12px;
        background: #fff;
        border: 1px solid #dee2e6;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        color: #495057;
        cursor: pointer;
        font-family: inherit;
      }
      .reset-btn:hover {
        background: #e9ecef;
      }

      /* ThemeBuilder controls + WCAG checker */
      .builder-controls-grid {
        display: grid;
        grid-template-columns: 320px 1fr;
        gap: 16px;
      }
      .control-card {
        background: #fff;
        border: 1px solid #e9ecef;
        border-radius: 8px;
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .control-card-title {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.7px;
        color: #6c757d;
      }
      .control-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .control-label {
        font-size: 12px;
        font-weight: 600;
        color: #334155;
      }
      .density-group {
        display: inline-flex;
        border: 1px solid #dee2e6;
        border-radius: 6px;
        overflow: hidden;
      }
      .density-btn {
        padding: 4px 10px;
        font-size: 11px;
        font-weight: 600;
        text-transform: capitalize;
        border: none;
        background: #fff;
        color: #495057;
        cursor: pointer;
        font-family: inherit;
      }
      .density-btn + .density-btn {
        border-left: 1px solid #dee2e6;
      }
      .density-btn.active {
        background: #4f46e5;
        color: #fff;
      }
      .contrast-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
      }
      .contrast-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        border: 1px solid #f1f3f5;
        border-radius: 6px;
        background: #fafbfc;
      }
      .contrast-dot {
        width: 28px;
        height: 24px;
        border-radius: 4px;
        border: 1px solid rgba(15, 23, 42, 0.14);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 700;
        flex-shrink: 0;
      }
      .contrast-meta {
        display: flex;
        flex-direction: column;
        min-width: 0;
        flex: 1;
      }
      .contrast-label {
        font-size: 11px;
        font-weight: 600;
        color: #334155;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .contrast-ratio {
        font-size: 11px;
        font-family: monospace;
        color: #64748b;
      }
      .contrast-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 10px;
        flex-shrink: 0;
      }
      .grade-aaa {
        background: #dcfce7;
        color: #166534;
      }
      .grade-aa {
        background: #e0f2fe;
        color: #075985;
      }
      .grade-large {
        background: #fef3c7;
        color: #92400e;
      }
      .grade-fail {
        background: #fee2e2;
        color: #991b1b;
      }
      .export-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .export-tabs {
        display: inline-flex;
        border: 1px solid #dee2e6;
        border-radius: 6px;
        overflow: hidden;
      }
      .export-tab {
        padding: 6px 10px;
        border: none;
        background: #fff;
        color: #495057;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      }
      .export-tab + .export-tab {
        border-left: 1px solid #dee2e6;
      }
      .export-tab.active {
        background: #4f46e5;
        color: #fff;
      }
      .download-btn {
        padding: 7px 12px;
        background: #fff;
        color: #334155;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      }
      .download-btn:hover {
        background: #f1f5f9;
      }
      .figma-hint {
        padding: 10px 16px;
        background: #eef2ff;
        color: #312e81;
        font-size: 12px;
        border-top: 1px solid #c7d2fe;
      }
      .figma-hint code {
        background: rgba(255, 255, 255, 0.7);
        padding: 1px 5px;
        border-radius: 3px;
      }
      @media (max-width: 900px) {
        .builder-controls-grid,
        .contrast-grid,
        .tab-content {
          grid-template-columns: 1fr;
        }
      }

      /* Tabs */
      .tab-nav {
        display: flex;
        gap: 2px;
        border-bottom: 2px solid #e9ecef;
      }
      .tab-btn {
        padding: 8px 16px;
        background: none;
        border: none;
        font-size: 13px;
        font-weight: 500;
        color: #6c757d;
        cursor: pointer;
        border-bottom: 2px solid transparent;
        margin-bottom: -2px;
        font-family: inherit;
        transition: all 0.12s;
      }
      .tab-btn:hover {
        color: #1a1a2e;
      }
      .tab-btn.active {
        color: var(--primary-color, #0d9488);
        border-bottom-color: var(--primary-color, #0d9488);
        font-weight: 600;
      }

      /* Tab content layout */
      .tab-content {
        display: grid;
        grid-template-columns: 1fr 316px;
        gap: 16px;
        align-items: start;
      }
      .tab-content.gantt-tab {
        grid-template-columns: 1fr 316px;
      }

      /* Preview panel */
      .preview-panel {
        background: #fff;
        border: 1px solid #e9ecef;
        border-radius: 8px;
        overflow: hidden;
      }
      .preview-title,
      .vars-title {
        padding: 10px 16px;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.8px;
        color: #adb5bd;
        border-bottom: 1px solid #f1f3f5;
        background: #fafbfc;
      }
      .preview-area {
        padding: 20px;
      }
      .preview-grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }
      .preview-card {
        background: #f8f9fa;
        border: 1px solid #e9ecef;
        border-radius: 6px;
        padding: 12px;
      }
      .preview-card-label {
        font-size: 11px;
        font-weight: 600;
        color: #6c757d;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        margin-bottom: 8px;
      }
      .preview-inputs {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      /* Tooltip preview */
      .tooltip-preview-row {
        display: flex;
        gap: 12px;
        flex-wrap: wrap;
      }
      .demo-btn {
        padding: 8px 16px;
        background: #fff;
        border: 1px solid #ced4da;
        border-radius: 4px;
        font-size: 13px;
        cursor: pointer;
        font-family: inherit;
      }
      .demo-btn:hover {
        background: #f1f3f5;
      }

      /* Gantt */
      .gantt-preview {
        height: 480px;
        display: flex;
        flex-direction: column;
      }
      .gantt-area {
        flex: 1;
        min-height: 0;
        overflow: hidden;
      }
      .gantt-area ngx-gantt-chart {
        height: 100%;
      }

      /* Vars panel */
      .vars-panel {
        background: #fff;
        border: 1px solid #e9ecef;
        border-radius: 8px;
        overflow: hidden;
      }
      .var-row {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 16px;
        border-bottom: 1px solid #f8f9fa;
      }
      .var-row:last-of-type {
        border-bottom: none;
      }
      .var-name {
        font-size: 10px;
        font-family: monospace;
        color: #6c757d;
        flex: 1;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        cursor: help;
      }
      .color-swatch {
        width: 26px;
        height: 20px;
        border: 1px solid #dee2e6;
        border-radius: 3px;
        padding: 0;
        cursor: pointer;
        background: none;
        flex-shrink: 0;
      }
      .text-swatch {
        width: 60px;
        height: 20px;
        border: 1px solid #dee2e6;
        border-radius: 3px;
        padding: 0 4px;
        font-size: 10px;
        font-family: monospace;
        flex-shrink: 0;
        background: #f8f9fa;
        color: #212529;
      }
      .var-val {
        font-size: 11px;
        font-family: monospace;
        color: #212529;
        flex-shrink: 0;
        width: 60px;
        text-align: right;
      }
      .vars-usage {
        padding: 12px 16px;
        border-top: 1px solid #f1f3f5;
        background: #fafbfc;
      }
      .usage-title {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        color: #adb5bd;
        margin-bottom: 8px;
      }
      .mini-code {
        margin: 0;
        background: #1e1e1e;
        color: #d4d4d4;
        padding: 12px;
        border-radius: 6px;
        font-size: 11px;
        font-family: monospace;
        white-space: pre;
        overflow-x: auto;
      }

      /* Generated CSS output panel */
      .css-output-panel {
        background: #fff;
        border: 1px solid #e9ecef;
        border-radius: 8px;
        overflow: hidden;
      }
      .css-output-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 16px;
        border-bottom: 1px solid #f1f3f5;
        background: #fafbfc;
        gap: 12px;
      }
      .css-output-title {
        font-size: 13px;
        font-weight: 700;
        color: #212529;
      }
      .css-output-subtitle {
        font-size: 11px;
        color: #6c757d;
        margin-top: 2px;
      }
      .css-output-subtitle code {
        background: #f1f3f5;
        padding: 1px 5px;
        border-radius: 3px;
        font-size: 11px;
        color: #e74c3c;
      }
      .api-table-wrap {
        overflow-x: auto;
      }
      .api-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .api-table thead tr {
        background: #f8f9fa;
      }
      .api-table th {
        padding: 10px 14px;
        text-align: left;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        color: #6c757d;
        border-bottom: 1px solid #e9ecef;
      }
      .api-table td {
        padding: 10px 14px;
        border-bottom: 1px solid #f1f3f5;
        color: #495057;
        vertical-align: top;
      }
      .api-table tbody tr:last-child td {
        border-bottom: none;
      }
      .api-name {
        color: var(--primary-color, #0d9488);
        font-family: monospace;
        font-weight: 700;
        white-space: nowrap;
      }
      .api-type {
        color: #8e44ad;
        font-family: monospace;
      }
      .api-default {
        color: #ff6358;
        font-family: monospace;
      }
      .copy-btn {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 7px 14px;
        background: var(--primary-color, #0d9488);
        color: #fff;
        border: none;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        transition: background 0.15s;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .copy-btn:hover {
        background: #1557b0;
      }
      .copy-btn.copied {
        background: #27ae60;
      }
      .css-output-code {
        margin: 0;
        background: #1e2330;
        color: #a8d8a8;
        padding: 20px;
        font-size: 11px;
        font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
        white-space: pre;
        overflow-x: auto;
        max-height: 320px;
        overflow-y: auto;
        line-height: 1.7;
      }
    `,
  ],
})
export class ThemingDemoComponent {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly analytics = inject(DemoAnalyticsService);
  private readonly themeService = inject(NgxThemeService, { optional: true });

  activeTab = signal('charts');
  activePreset = signal('Light');
  activeDensity = signal<NgxDensityMode>('comfortable');
  radiusPx = signal(6);
  exportFormat = signal<ExportFormat>('css');
  copied = signal(false);
  readonly densityModes: NgxDensityMode[] = ['compact', 'comfortable', 'spacious'];

  themeGroupApi: ApiRow[] = [
    {
      name: 'Charts',
      type: 'ngx-bar-chart, ngx-line-chart, ngx-pie-chart, ngx-sparkline',
      default: '--ngx-chart-*',
      description: 'Controls chart background, axes, grid lines, and tooltip colors.',
    },
    {
      name: 'Inputs',
      type: 'ngx-textbox, ngx-dropdown, ngx-date-picker, ngx-multi-select, ngx-checkbox, ngx-radio-group, ngx-autocomplete',
      default: '--ngx-input-*',
      description: 'Controls field surfaces, labels, focus states, hints, and validation colors.',
    },
    {
      name: 'Data Grid',
      type: 'ngx-data-grid',
      default: '--ngx-grid-*',
      description: 'Controls header, borders, hover rows, selected rows, and stripe backgrounds.',
    },
    {
      name: 'Tree & List',
      type: 'ngx-tree-view, ngx-list-view',
      default: '--ngx-tree-* / --ngx-list-*',
      description: 'Controls item hover, selected state, border, and text colors for hierarchical views.',
    },
    {
      name: 'Tooltip & Popover',
      type: '[ngxTooltip], ngx-popover',
      default: '--ngx-tooltip-* / --ngx-popover-*',
      description: 'Controls overlay surfaces, borders, header backgrounds, and text colors.',
    },
    {
      name: 'Gantt Chart',
      type: 'ngx-gantt-chart',
      default: '--ngx-gantt-*',
      description: 'Controls timeline background, bars, progress fill, grid lines, text, and today marker.',
    },
  ];

  tabs = [
    { id: 'charts', label: 'Charts', icon: '📊' },
    { id: 'inputs', label: 'Inputs', icon: '✏️' },
    { id: 'grid', label: 'Data Grid', icon: '🗂️' },
    { id: 'tree', label: 'Tree & List', icon: '🌳' },
    { id: 'tooltip', label: 'Tooltip', icon: '💬' },
    { id: 'gantt', label: 'Gantt Chart', icon: '📅' },
  ];

  // ===== PRESETS =====
  presets: ThemePreset[] = [
    {
      name: 'Light',
      accent: '#2563eb',
      vars: {
        '--ngx-chart-bg': '#ffffff',
        '--ngx-chart-grid': '#e9ecef',
        '--ngx-chart-axis': '#ced4da',
        '--ngx-chart-axis-text': '#6c757d',
        '--ngx-chart-tooltip-bg': '#1e1e1e',
        '--ngx-input-border': '#ced4da',
        '--ngx-input-focus': '#2563eb',
        '--ngx-input-error': '#dc2626',
        '--ngx-input-bg': '#ffffff',
        '--ngx-input-text': '#0f172a',
        '--ngx-input-label': '#334155',
        '--ngx-input-hint': '#64748b',
        '--ngx-grid-bg': '#ffffff',
        '--ngx-grid-text': '#0f172a',
        '--ngx-grid-text-secondary': '#64748b',
        '--ngx-grid-header-bg': '#f8f9fa',
        '--ngx-grid-border': '#dee2e6',
        '--ngx-grid-hover-bg': '#f1f3f5',
        '--ngx-grid-selected-bg': '#e8f0fe',
        '--ngx-grid-stripe-bg': '#f8f9fa',
        '--ngx-tree-bg': '#ffffff',
        '--ngx-tree-text': '#0f172a',
        '--ngx-tree-hover-bg': '#f1f3f5',
        '--ngx-tree-selected-bg': '#e8f0fe',
        '--ngx-tree-selected-color': '#2563eb',
        '--ngx-tree-border': '#e9ecef',
        '--ngx-tooltip-bg': '#1e1e1e',
        '--ngx-tooltip-color': '#ffffff',
        '--ngx-popover-bg': '#ffffff',
        '--ngx-popover-border': '#dee2e6',
        '--ngx-popover-header-bg': '#f8f9fa',
        '--ngx-gantt-bg': '#ffffff',
        '--ngx-gantt-border': '#dee2e6',
        '--ngx-gantt-bar-bg': '#2563eb',
        '--ngx-gantt-bar-progress-bg': '#1d4ed8',
        '--ngx-gantt-header-bg': '#f1f3f5',
        '--ngx-gantt-today-color': '#dc2626',
        '--ngx-gantt-text': '#0f172a',
      },
    },
    {
      name: 'Crimson Coral',
      accent: '#dc2626',
      vars: {
        '--ngx-chart-bg': '#ffffff',
        '--ngx-chart-grid': '#e4e7eb',
        '--ngx-chart-axis': '#cbd5e1',
        '--ngx-chart-axis-text': '#656565',
        '--ngx-chart-tooltip-bg': '#2b2b2b',
        '--ngx-input-border': '#e4e7eb',
        '--ngx-input-focus': '#dc2626',
        '--ngx-input-error': '#b91c1c',
        '--ngx-input-bg': '#ffffff',
        '--ngx-input-text': '#1f2937',
        '--ngx-input-label': '#424242',
        '--ngx-input-hint': '#656565',
        '--ngx-grid-bg': '#ffffff',
        '--ngx-grid-text': '#1f2937',
        '--ngx-grid-text-secondary': '#656565',
        '--ngx-grid-header-bg': '#f4f5f7',
        '--ngx-grid-border': '#e4e7eb',
        '--ngx-grid-hover-bg': '#ebebeb',
        '--ngx-grid-selected-bg': '#ffeae8',
        '--ngx-grid-stripe-bg': '#fafafa',
        '--ngx-tree-bg': '#ffffff',
        '--ngx-tree-text': '#1f2937',
        '--ngx-tree-hover-bg': '#ebebeb',
        '--ngx-tree-selected-bg': '#ffeae8',
        '--ngx-tree-selected-color': '#dc2626',
        '--ngx-tree-border': '#e4e7eb',
        '--ngx-tooltip-bg': '#2b2b2b',
        '--ngx-tooltip-color': '#ffffff',
        '--ngx-popover-bg': '#ffffff',
        '--ngx-popover-border': '#e4e7eb',
        '--ngx-popover-header-bg': '#f4f5f7',
        '--ngx-gantt-bg': '#ffffff',
        '--ngx-gantt-border': '#e4e7eb',
        '--ngx-gantt-bar-bg': '#dc2626',
        '--ngx-gantt-bar-progress-bg': '#b91c1c',
        '--ngx-gantt-header-bg': '#f4f5f7',
        '--ngx-gantt-today-color': '#dc2626',
        '--ngx-gantt-text': '#424242',
      },
    },
    {
      name: 'Bootstrap Blue',
      accent: '#0369a1',
      vars: {
        '--ngx-chart-bg': '#ffffff',
        '--ngx-chart-grid': '#eceeef',
        '--ngx-chart-axis': '#cccccc',
        '--ngx-chart-axis-text': '#55595c',
        '--ngx-chart-tooltip-bg': '#373a3c',
        '--ngx-input-border': '#cccccc',
        '--ngx-input-focus': '#0369a1',
        '--ngx-input-error': '#b91c1c',
        '--ngx-input-bg': '#ffffff',
        '--ngx-input-text': '#212529',
        '--ngx-input-label': '#373a3c',
        '--ngx-input-hint': '#55595c',
        '--ngx-grid-bg': '#ffffff',
        '--ngx-grid-text': '#212529',
        '--ngx-grid-text-secondary': '#55595c',
        '--ngx-grid-header-bg': '#eceeef',
        '--ngx-grid-border': '#eceeef',
        '--ngx-grid-hover-bg': '#f7f7f9',
        '--ngx-grid-selected-bg': '#e6f2fc',
        '--ngx-grid-stripe-bg': '#f7f7f9',
        '--ngx-tree-bg': '#ffffff',
        '--ngx-tree-text': '#212529',
        '--ngx-tree-hover-bg': '#f7f7f9',
        '--ngx-tree-selected-bg': '#e6f2fc',
        '--ngx-tree-selected-color': '#0369a1',
        '--ngx-tree-border': '#cccccc',
        '--ngx-tooltip-bg': '#373a3c',
        '--ngx-tooltip-color': '#ffffff',
        '--ngx-popover-bg': '#ffffff',
        '--ngx-popover-border': '#eceeef',
        '--ngx-popover-header-bg': '#eceeef',
        '--ngx-gantt-bg': '#ffffff',
        '--ngx-gantt-border': '#eceeef',
        '--ngx-gantt-bar-bg': '#0369a1',
        '--ngx-gantt-bar-progress-bg': '#075985',
        '--ngx-gantt-header-bg': '#eceeef',
        '--ngx-gantt-today-color': '#0369a1',
        '--ngx-gantt-text': '#373a3c',
      },
    },
    {
      name: 'Material Indigo',
      accent: '#3f51b5',
      vars: {
        '--ngx-chart-bg': '#ffffff',
        '--ngx-chart-grid': '#e0e0e0',
        '--ngx-chart-axis': '#bdbdbd',
        '--ngx-chart-axis-text': '#616161',
        '--ngx-chart-tooltip-bg': '#212121',
        '--ngx-input-border': '#e0e0e0',
        '--ngx-input-focus': '#3f51b5',
        '--ngx-input-error': '#dc2626',
        '--ngx-input-bg': '#ffffff',
        '--ngx-input-text': '#212121',
        '--ngx-input-label': '#212121',
        '--ngx-input-hint': '#616161',
        '--ngx-grid-bg': '#ffffff',
        '--ngx-grid-text': '#212121',
        '--ngx-grid-text-secondary': '#616161',
        '--ngx-grid-header-bg': '#fafafa',
        '--ngx-grid-border': '#e0e0e0',
        '--ngx-grid-hover-bg': '#f5f5f5',
        '--ngx-grid-selected-bg': '#e8eaf6',
        '--ngx-grid-stripe-bg': '#fafafa',
        '--ngx-tree-bg': '#ffffff',
        '--ngx-tree-text': '#212121',
        '--ngx-tree-hover-bg': '#f5f5f5',
        '--ngx-tree-selected-bg': '#e8eaf6',
        '--ngx-tree-selected-color': '#3f51b5',
        '--ngx-tree-border': '#e0e0e0',
        '--ngx-tooltip-bg': '#212121',
        '--ngx-tooltip-color': '#ffffff',
        '--ngx-popover-bg': '#ffffff',
        '--ngx-popover-border': '#e0e0e0',
        '--ngx-popover-header-bg': '#fafafa',
        '--ngx-gantt-bg': '#ffffff',
        '--ngx-gantt-border': '#e0e0e0',
        '--ngx-gantt-bar-bg': '#3f51b5',
        '--ngx-gantt-bar-progress-bg': '#283593',
        '--ngx-gantt-header-bg': '#fafafa',
        '--ngx-gantt-today-color': '#3f51b5',
        '--ngx-gantt-text': '#212121',
      },
    },
    {
      name: 'Dark',
      accent: '#2563eb',
      vars: {
        '--ngx-chart-bg': '#1e2330',
        '--ngx-chart-grid': '#2a3547',
        '--ngx-chart-axis': '#475569',
        '--ngx-chart-axis-text': '#94a3b8',
        '--ngx-chart-tooltip-bg': '#0f1520',
        '--ngx-input-border': '#334155',
        '--ngx-input-focus': '#60a5fa',
        '--ngx-input-error': '#f87171',
        '--ngx-input-bg': '#0f172a',
        '--ngx-input-text': '#f8fafc',
        '--ngx-input-label': '#cbd5e1',
        '--ngx-input-hint': '#94a3b8',
        '--ngx-grid-bg': '#16213e',
        '--ngx-grid-text': '#f1f5f9',
        '--ngx-grid-text-secondary': '#94a3b8',
        '--ngx-grid-header-bg': '#0f3460',
        '--ngx-grid-border': '#2a3a5c',
        '--ngx-grid-hover-bg': '#1f3460',
        '--ngx-grid-selected-bg': '#253d6e',
        '--ngx-grid-stripe-bg': '#1a2744',
        '--ngx-tree-bg': '#16213e',
        '--ngx-tree-text': '#f1f5f9',
        '--ngx-tree-hover-bg': '#1f3460',
        '--ngx-tree-selected-bg': '#253d6e',
        '--ngx-tree-selected-color': '#60a5fa',
        '--ngx-tree-border': '#2a3a5c',
        '--ngx-tooltip-bg': '#0f1520',
        '--ngx-tooltip-color': '#f8fafc',
        '--ngx-popover-bg': '#16213e',
        '--ngx-popover-border': '#2a3a5c',
        '--ngx-popover-header-bg': '#0f3460',
        '--ngx-gantt-bg': '#16213e',
        '--ngx-gantt-border': '#2a3a5c',
        '--ngx-gantt-bar-bg': '#2563eb',
        '--ngx-gantt-bar-progress-bg': '#1d4ed8',
        '--ngx-gantt-header-bg': '#0f3460',
        '--ngx-gantt-today-color': '#f87171',
        '--ngx-gantt-text': '#f1f5f9',
      },
    },
    {
      name: 'Ocean',
      accent: '#0369a1',
      vars: {
        '--ngx-chart-bg': '#f0f7ff',
        '--ngx-chart-grid': '#b3d4f0',
        '--ngx-chart-axis': '#93c5fd',
        '--ngx-chart-axis-text': '#1a3a5c',
        '--ngx-chart-tooltip-bg': '#003d7a',
        '--ngx-input-border': '#b3d4f0',
        '--ngx-input-focus': '#0369a1',
        '--ngx-input-error': '#c2410c',
        '--ngx-input-bg': '#f0f7ff',
        '--ngx-input-text': '#0f2942',
        '--ngx-input-label': '#1a3a5c',
        '--ngx-input-hint': '#3b6a94',
        '--ngx-grid-bg': '#f0f7ff',
        '--ngx-grid-text': '#0f2942',
        '--ngx-grid-text-secondary': '#3b6a94',
        '--ngx-grid-header-bg': '#d6eaf8',
        '--ngx-grid-border': '#b3d4f0',
        '--ngx-grid-hover-bg': '#e6f0fa',
        '--ngx-grid-selected-bg': '#cce5ff',
        '--ngx-grid-stripe-bg': '#e6f0fa',
        '--ngx-tree-bg': '#f0f7ff',
        '--ngx-tree-text': '#0f2942',
        '--ngx-tree-hover-bg': '#e6f0fa',
        '--ngx-tree-selected-bg': '#cce5ff',
        '--ngx-tree-selected-color': '#0369a1',
        '--ngx-tree-border': '#b3d4f0',
        '--ngx-tooltip-bg': '#003d7a',
        '--ngx-tooltip-color': '#ffffff',
        '--ngx-popover-bg': '#f0f7ff',
        '--ngx-popover-border': '#b3d4f0',
        '--ngx-popover-header-bg': '#d6eaf8',
        '--ngx-gantt-bg': '#f0f7ff',
        '--ngx-gantt-border': '#b3d4f0',
        '--ngx-gantt-bar-bg': '#0369a1',
        '--ngx-gantt-bar-progress-bg': '#075985',
        '--ngx-gantt-header-bg': '#d6eaf8',
        '--ngx-gantt-today-color': '#0369a1',
        '--ngx-gantt-text': '#1a3a5c',
      },
    },
    {
      name: 'Forest',
      accent: '#15803d',
      vars: {
        '--ngx-chart-bg': '#f0f7f0',
        '--ngx-chart-grid': '#b3d4b3',
        '--ngx-chart-axis': '#86efac',
        '--ngx-chart-axis-text': '#1a3c2a',
        '--ngx-chart-tooltip-bg': '#1a3c2a',
        '--ngx-input-border': '#b3d4b3',
        '--ngx-input-focus': '#15803d',
        '--ngx-input-error': '#b91c1c',
        '--ngx-input-bg': '#f0f7f0',
        '--ngx-input-text': '#143322',
        '--ngx-input-label': '#1a3c2a',
        '--ngx-input-hint': '#3f6b50',
        '--ngx-grid-bg': '#f0f7f0',
        '--ngx-grid-text': '#143322',
        '--ngx-grid-text-secondary': '#3f6b50',
        '--ngx-grid-header-bg': '#d4efdf',
        '--ngx-grid-border': '#b3d4b3',
        '--ngx-grid-hover-bg': '#e6f0e6',
        '--ngx-grid-selected-bg': '#c3e6cb',
        '--ngx-grid-stripe-bg': '#e6f0e6',
        '--ngx-tree-bg': '#f0f7f0',
        '--ngx-tree-text': '#143322',
        '--ngx-tree-hover-bg': '#e6f0e6',
        '--ngx-tree-selected-bg': '#c3e6cb',
        '--ngx-tree-selected-color': '#15803d',
        '--ngx-tree-border': '#b3d4b3',
        '--ngx-tooltip-bg': '#1a3c2a',
        '--ngx-tooltip-color': '#ffffff',
        '--ngx-popover-bg': '#f0f7f0',
        '--ngx-popover-border': '#b3d4b3',
        '--ngx-popover-header-bg': '#d4efdf',
        '--ngx-gantt-bg': '#f0f7f0',
        '--ngx-gantt-border': '#b3d4b3',
        '--ngx-gantt-bar-bg': '#15803d',
        '--ngx-gantt-bar-progress-bg': '#166534',
        '--ngx-gantt-header-bg': '#d4efdf',
        '--ngx-gantt-today-color': '#15803d',
        '--ngx-gantt-text': '#1a3c2a',
      },
    },
    {
      name: 'Coral',
      accent: '#dc2626',
      vars: {
        '--ngx-chart-bg': '#fff5f5',
        '--ngx-chart-grid': '#f5c6cb',
        '--ngx-chart-axis': '#fca5a5',
        '--ngx-chart-axis-text': '#6c1020',
        '--ngx-chart-tooltip-bg': '#6c1020',
        '--ngx-input-border': '#f5c6cb',
        '--ngx-input-focus': '#dc2626',
        '--ngx-input-error': '#b91c1c',
        '--ngx-input-bg': '#fff5f5',
        '--ngx-input-text': '#4c0d19',
        '--ngx-input-label': '#6c1020',
        '--ngx-input-hint': '#9a3040',
        '--ngx-grid-bg': '#fff5f5',
        '--ngx-grid-text': '#4c0d19',
        '--ngx-grid-text-secondary': '#9a3040',
        '--ngx-grid-header-bg': '#fde8e8',
        '--ngx-grid-border': '#f5c6cb',
        '--ngx-grid-hover-bg': '#fff0f0',
        '--ngx-grid-selected-bg': '#ffd5d5',
        '--ngx-grid-stripe-bg': '#fff5f5',
        '--ngx-tree-bg': '#fff5f5',
        '--ngx-tree-text': '#4c0d19',
        '--ngx-tree-hover-bg': '#fff0f0',
        '--ngx-tree-selected-bg': '#ffd5d5',
        '--ngx-tree-selected-color': '#dc2626',
        '--ngx-tree-border': '#f5c6cb',
        '--ngx-tooltip-bg': '#6c1020',
        '--ngx-tooltip-color': '#ffffff',
        '--ngx-popover-bg': '#fff5f5',
        '--ngx-popover-border': '#f5c6cb',
        '--ngx-popover-header-bg': '#fde8e8',
        '--ngx-gantt-bg': '#fff5f5',
        '--ngx-gantt-border': '#f5c6cb',
        '--ngx-gantt-bar-bg': '#dc2626',
        '--ngx-gantt-bar-progress-bg': '#b91c1c',
        '--ngx-gantt-header-bg': '#fde8e8',
        '--ngx-gantt-today-color': '#dc2626',
        '--ngx-gantt-text': '#6c1020',
      },
    },
    {
      name: 'Violet',
      accent: '#7c3aed',
      vars: {
        '--ngx-chart-bg': '#faf5ff',
        '--ngx-chart-grid': '#ddd6fe',
        '--ngx-chart-axis': '#c4b5fd',
        '--ngx-chart-axis-text': '#4c1d95',
        '--ngx-chart-tooltip-bg': '#4c1d95',
        '--ngx-input-border': '#ddd6fe',
        '--ngx-input-focus': '#7c3aed',
        '--ngx-input-error': '#dc2626',
        '--ngx-input-bg': '#faf5ff',
        '--ngx-input-text': '#2e1065',
        '--ngx-input-label': '#4c1d95',
        '--ngx-input-hint': '#6d28d9',
        '--ngx-grid-bg': '#faf5ff',
        '--ngx-grid-text': '#2e1065',
        '--ngx-grid-text-secondary': '#6d28d9',
        '--ngx-grid-header-bg': '#ede9fe',
        '--ngx-grid-border': '#ddd6fe',
        '--ngx-grid-hover-bg': '#f5f3ff',
        '--ngx-grid-selected-bg': '#ede9fe',
        '--ngx-grid-stripe-bg': '#faf5ff',
        '--ngx-tree-bg': '#faf5ff',
        '--ngx-tree-text': '#2e1065',
        '--ngx-tree-hover-bg': '#f5f3ff',
        '--ngx-tree-selected-bg': '#ede9fe',
        '--ngx-tree-selected-color': '#7c3aed',
        '--ngx-tree-border': '#ddd6fe',
        '--ngx-tooltip-bg': '#4c1d95',
        '--ngx-tooltip-color': '#ffffff',
        '--ngx-popover-bg': '#faf5ff',
        '--ngx-popover-border': '#ddd6fe',
        '--ngx-popover-header-bg': '#ede9fe',
        '--ngx-gantt-bg': '#faf5ff',
        '--ngx-gantt-border': '#ddd6fe',
        '--ngx-gantt-bar-bg': '#7c3aed',
        '--ngx-gantt-bar-progress-bg': '#5b21b6',
        '--ngx-gantt-header-bg': '#ede9fe',
        '--ngx-gantt-today-color': '#7c3aed',
        '--ngx-gantt-text': '#4c1d95',
      },
    },
    {
      name: 'Slate',
      accent: '#475569',
      vars: {
        '--ngx-chart-bg': '#f8fafc',
        '--ngx-chart-grid': '#cbd5e1',
        '--ngx-chart-axis': '#94a3b8',
        '--ngx-chart-axis-text': '#475569',
        '--ngx-chart-tooltip-bg': '#1e293b',
        '--ngx-input-border': '#cbd5e1',
        '--ngx-input-focus': '#475569',
        '--ngx-input-error': '#dc2626',
        '--ngx-input-bg': '#f8fafc',
        '--ngx-input-text': '#0f172a',
        '--ngx-input-label': '#334155',
        '--ngx-input-hint': '#475569',
        '--ngx-grid-bg': '#f8fafc',
        '--ngx-grid-text': '#0f172a',
        '--ngx-grid-text-secondary': '#475569',
        '--ngx-grid-header-bg': '#e2e8f0',
        '--ngx-grid-border': '#cbd5e1',
        '--ngx-grid-hover-bg': '#f1f5f9',
        '--ngx-grid-selected-bg': '#dbeafe',
        '--ngx-grid-stripe-bg': '#f8fafc',
        '--ngx-tree-bg': '#f8fafc',
        '--ngx-tree-text': '#0f172a',
        '--ngx-tree-hover-bg': '#f1f5f9',
        '--ngx-tree-selected-bg': '#dbeafe',
        '--ngx-tree-selected-color': '#1d4ed8',
        '--ngx-tree-border': '#cbd5e1',
        '--ngx-tooltip-bg': '#1e293b',
        '--ngx-tooltip-color': '#f8fafc',
        '--ngx-popover-bg': '#f8fafc',
        '--ngx-popover-border': '#cbd5e1',
        '--ngx-popover-header-bg': '#e2e8f0',
        '--ngx-gantt-bg': '#f8fafc',
        '--ngx-gantt-border': '#cbd5e1',
        '--ngx-gantt-bar-bg': '#475569',
        '--ngx-gantt-bar-progress-bg': '#334155',
        '--ngx-gantt-header-bg': '#e2e8f0',
        '--ngx-gantt-today-color': '#2563eb',
        '--ngx-gantt-text': '#1e293b',
      },
    },
  ];

  // Per-section reactive CSS var state
  private varsState = signal<Record<string, Record<string, string>>>(this.buildInitialVars(this.presets[0].vars));

  chartVars = computed(() =>
    this.getVarGroup([
      '--ngx-chart-bg',
      '--ngx-chart-grid',
      '--ngx-chart-axis',
      '--ngx-chart-axis-text',
      '--ngx-chart-tooltip-bg',
    ])
  );
  inputVars = computed(() =>
    this.getVarGroup([
      '--ngx-input-bg',
      '--ngx-input-border',
      '--ngx-input-text',
      '--ngx-input-label',
      '--ngx-input-hint',
      '--ngx-input-focus',
      '--ngx-input-error',
      '--ngx-input-radius',
    ])
  );
  gridVars = computed(() =>
    this.getVarGroup([
      '--ngx-grid-bg',
      '--ngx-grid-text',
      '--ngx-grid-text-secondary',
      '--ngx-grid-header-bg',
      '--ngx-grid-border',
      '--ngx-grid-hover-bg',
      '--ngx-grid-selected-bg',
      '--ngx-grid-stripe-bg',
    ])
  );
  treeVars = computed(() =>
    this.getVarGroup([
      '--ngx-tree-bg',
      '--ngx-tree-hover-bg',
      '--ngx-tree-selected-bg',
      '--ngx-tree-selected-color',
      '--ngx-tree-border',
      '--ngx-tree-text',
    ])
  );
  tooltipVars = computed(() =>
    this.getVarGroup([
      '--ngx-tooltip-bg',
      '--ngx-tooltip-color',
      '--ngx-popover-bg',
      '--ngx-popover-border',
      '--ngx-popover-header-bg',
      '--ngx-popover-radius',
    ])
  );
  ganttVars = computed(() =>
    this.getVarGroup([
      '--ngx-gantt-bg',
      '--ngx-gantt-border',
      '--ngx-gantt-text',
      '--ngx-gantt-bar-bg',
      '--ngx-gantt-bar-progress-bg',
      '--ngx-gantt-header-bg',
      '--ngx-gantt-grid-line',
      '--ngx-gantt-today-color',
    ])
  );

  generatedCss = computed(() => {
    const vars = this.flatVars();
    const selector = this.activePreset() === 'Dark' ? '[data-ngx-theme="dark"]' : ':root';
    const lines = [
      `${selector} {`,
      ...Object.entries(vars)
        .filter(([, v]) => v)
        .map(([k, v]) => `  ${k}: ${v};`),
      `  --ngx-radius-lg: ${this.radiusPx()}px;`,
      `  --ngx-btn-radius: ${this.radiusPx()}px;`,
      '}',
    ];
    return lines.join('\n');
  });

  generatedTailwind = computed(() => {
    const vars = this.flatVars();
    const lines = [
      '@theme {',
      ...Object.entries(vars)
        .filter(([, v]) => v)
        .map(([k, v]) => {
          const twKey = k.replace(/^--ngx-/, '');
          const prefix = this.isColorValue(v) ? '--color-ngx-' : '--radius-ngx-';
          return `  ${prefix}${twKey}: ${v};`;
        }),
      `  --radius-ngx-control: ${this.radiusPx()}px;`,
      '}',
    ];
    return lines.join('\n');
  });

  generatedDtcg = computed(() => {
    const vars = this.flatVars();
    const tokens: Record<string, Record<string, { $type: string; $value: string; $description: string }>> = {};
    for (const [k, v] of Object.entries(vars)) {
      if (!v) continue;
      const parts = k.replace(/^--ngx-/, '').split('-');
      const group = parts[0] || 'misc';
      const tokenName = parts.slice(1).join('-') || group;
      tokens[group] ??= {};
      tokens[group][tokenName] = {
        $type: this.isColorValue(v) ? 'color' : 'dimension',
        $value: v,
        $description: `CSS variable ${k}`,
      };
    }
    return JSON.stringify(
      {
        $schema: 'https://tr.designtokens.org/format/',
        ngx: {
          ...tokens,
          meta: {
            preset: { $type: 'string', $value: this.activePreset(), $description: 'Active ThemeBuilder preset' },
            density: { $type: 'string', $value: this.activeDensity(), $description: 'Active layout density' },
            radius: { $type: 'dimension', $value: `${this.radiusPx()}px`, $description: 'Base control border radius' },
          },
        },
      },
      null,
      2
    );
  });

  activeExportCode = computed(() => {
    const fmt = this.exportFormat();
    if (fmt === 'tailwind') return this.generatedTailwind();
    if (fmt === 'dtcg') return this.generatedDtcg();
    return this.generatedCss();
  });

  contrastChecks = computed<ContrastCheck[]>(() => {
    const vars = this.flatVars();
    const pairs: [string, string, string][] = [
      ['Gantt Bar', '#ffffff', vars['--ngx-gantt-bar-bg'] || '#4a90d9'],
      ['Input Text', vars['--ngx-input-text'] || '#212529', vars['--ngx-input-bg'] || '#ffffff'],
      ['Input Label', vars['--ngx-input-label'] || '#495057', vars['--ngx-input-bg'] || '#ffffff'],
      ['Tooltip Text', vars['--ngx-tooltip-color'] || '#ffffff', vars['--ngx-tooltip-bg'] || '#1e1e1e'],
    ];
    return pairs.map(([label, fg, bg]) => {
      const ratio = this.computeContrastRatio(fg, bg);
      const grade: ContrastCheck['grade'] = ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : ratio >= 3 ? 'AA Large' : 'Fail';
      return { label, fg, bg, ratio, grade };
    });
  });

  // ===== DEMO DATA =====
  months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  barSeries: ChartSeries[] = [
    { name: 'Revenue', data: [42, 58, 51, 73, 82, 76] },
    { name: 'Expenses', data: [31, 44, 38, 52, 61, 55] },
  ];
  lineSeries: ChartSeries[] = [
    { name: 'Users', data: [120, 180, 155, 220, 310, 280] },
    { name: 'Sessions', data: [200, 260, 230, 340, 420, 390] },
  ];
  pieData: ChartDataPoint[] = [
    { label: 'Product A', value: 38 },
    { label: 'Product B', value: 27 },
    { label: 'Product C', value: 19 },
    { label: 'Other', value: 16 },
  ];

  dropdownOptions: DropdownOption[] = [
    { label: 'United States', value: 'us' },
    { label: 'Germany', value: 'de' },
    { label: 'Japan', value: 'jp' },
    { label: 'France', value: 'fr' },
  ];

  gridCols: GridColumnDef[] = [
    { field: 'id', title: '#', width: 50 },
    { field: 'name', title: 'Name', sortable: true, filterable: true },
    { field: 'dept', title: 'Department', sortable: true },
    { field: 'status', title: 'Status', sortable: true },
  ];
  gridRows = [
    { id: 1, name: 'Alice Johnson', dept: 'Engineering', status: 'Active' },
    { id: 2, name: 'Bob Martinez', dept: 'Product', status: 'Active' },
    { id: 3, name: 'Carol Williams', dept: 'Design', status: 'Active' },
    { id: 4, name: 'David Kim', dept: 'Engineering', status: 'On Leave' },
    { id: 5, name: 'Emma Davis', dept: 'Analytics', status: 'Active' },
    { id: 6, name: 'Frank Brown', dept: 'Engineering', status: 'Inactive' },
    { id: 7, name: 'Grace Lee', dept: 'QA', status: 'Active' },
  ];

  treeNodes: TreeNode[] = [
    {
      id: '1',
      label: 'Engineering',
      icon: '🖥',
      children: [
        {
          id: '1.1',
          label: 'Frontend',
          icon: '🎨',
          children: [
            { id: '1.1.1', label: 'Angular Team', icon: '🔺' },
            { id: '1.1.2', label: 'React Team', icon: '⚛' },
          ],
        },
        { id: '1.2', label: 'Backend', icon: '⚙', children: [{ id: '1.2.1', label: 'API Team', icon: '🔌' }] },
      ],
    },
    {
      id: '2',
      label: 'Product',
      icon: '📦',
      children: [
        { id: '2.1', label: 'Design', icon: '✏' },
        { id: '2.2', label: 'Research', icon: '🔬' },
      ],
    },
    { id: '3', label: 'Marketing', icon: '📣' },
  ];

  ganttTasks: GanttTask[] = getSampleTasks().slice(0, 8);
  ganttDeps: GanttDependency[] = getSampleDependencies().slice(0, 4);
  ganttConfig: Partial<GanttConfig> = {
    zoomLevel: ZoomLevel.Day,
    rowHeight: 36,
    columnWidth: 36,
    headerHeight: 56,
    sidebarWidth: 260,
    showTodayMarker: true,
    showGrid: true,
    snapTo: 'day',
    collapsible: true,
  };

  onTaskChange(e: GanttTaskChangeEvent): void {
    this.ganttTasks = this.ganttTasks.map(t =>
      t.id === e.task.id ? { ...t, start: e.task.start, end: e.task.end } : t
    );
  }

  copyGeneratedCss(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    this.analytics.track('theme_export', { format: this.exportFormat(), action: 'copy' });
    navigator.clipboard.writeText(this.activeExportCode()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    });
  }

  downloadExport(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const fmt = this.exportFormat();
    this.analytics.track('theme_export', { format: fmt, action: 'download' });
    const filename = fmt === 'tailwind' ? 'tailwind-v4.css' : fmt === 'dtcg' ? 'design-tokens.json' : 'theme.css';
    const mime = fmt === 'dtcg' ? 'application/json' : 'text/css';
    const blob = new Blob([this.activeExportCode()], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  setDensity(density: NgxDensityMode): void {
    this.activeDensity.set(density);
    this.themeService?.setDensity(density);
  }

  setRadius(px: number): void {
    this.radiusPx.set(px);
    const value = `${px}px`;
    this.updateVar('inputs', '--ngx-input-radius', value);
    this.updateVar('tooltip', '--ngx-popover-radius', value);
    if (isPlatformBrowser(this.platformId)) {
      document.documentElement.style.setProperty('--ngx-radius-lg', value);
      document.documentElement.style.setProperty('--ngx-btn-radius', value);
    }
  }

  resetTheme(): void {
    const defaultPreset = this.presets[0];
    this.activePreset.set(defaultPreset.name);
    this.activeDensity.set('comfortable');
    this.radiusPx.set(6);
    this.themeService?.setTheme('light');
    this.themeService?.setDensity('comfortable');
    if (isPlatformBrowser(this.platformId)) {
      const flat = this.flatVars();
      for (const k of Object.keys(flat)) {
        document.documentElement.style.removeProperty(k);
      }
      document.documentElement.style.removeProperty('--ngx-radius-lg');
      document.documentElement.style.removeProperty('--ngx-btn-radius');
    }
    this.varsState.set(this.buildInitialVars(defaultPreset.vars));
  }

  applyPreset(preset: ThemePreset): void {
    this.activePreset.set(preset.name);
    this.themeService?.setTheme(preset.name === 'Dark' ? 'dark' : 'light');
    this.varsState.set(this.buildInitialVars(preset.vars));
    this.applyAllVars(preset.vars);
  }

  updateVar(_section: string, name: string, value: string): void {
    const current = this.varsState();
    const flat: Record<string, string> = {};
    for (const group of Object.values(current)) {
      Object.assign(flat, group);
    }
    flat[name] = value;
    this.varsState.set(this.buildInitialVars(flat));
    if (isPlatformBrowser(this.platformId)) {
      document.documentElement.style.setProperty(name, value);
    }
  }

  private getVarGroup(names: string[]): CssVar[] {
    const flat = this.flatVars();
    return names.map(name => ({
      name,
      value: flat[name] ?? '#ffffff',
      type: this.isColor(flat[name] ?? '') ? 'color' : 'text',
      label: this.prettyLabel(name),
    }));
  }

  private flatVars = computed(() => {
    const result: Record<string, string> = {};
    for (const group of Object.values(this.varsState())) {
      Object.assign(result, group);
    }
    return result;
  });

  private buildInitialVars(vars: Record<string, string>): Record<string, Record<string, string>> {
    const chartKeys = ['--ngx-chart-bg', '--ngx-chart-grid', '--ngx-chart-axis-text', '--ngx-chart-tooltip-bg'];
    const inputKeys = [
      '--ngx-input-border',
      '--ngx-input-focus',
      '--ngx-input-error',
      '--ngx-input-bg',
      '--ngx-input-label',
      '--ngx-input-hint',
    ];
    const gridKeys = [
      '--ngx-grid-bg',
      '--ngx-grid-text',
      '--ngx-grid-text-secondary',
      '--ngx-grid-header-bg',
      '--ngx-grid-border',
      '--ngx-grid-hover-bg',
      '--ngx-grid-selected-bg',
      '--ngx-grid-stripe-bg',
    ];
    const treeKeys = [
      '--ngx-tree-hover-bg',
      '--ngx-tree-selected-bg',
      '--ngx-tree-selected-color',
      '--ngx-tree-border',
    ];
    const ttKeys = [
      '--ngx-tooltip-bg',
      '--ngx-tooltip-color',
      '--ngx-popover-bg',
      '--ngx-popover-border',
      '--ngx-popover-header-bg',
    ];
    const ganttKeys = [
      '--ngx-gantt-bg',
      '--ngx-gantt-border',
      '--ngx-gantt-bar-bg',
      '--ngx-gantt-bar-progress-bg',
      '--ngx-gantt-header-bg',
      '--ngx-gantt-today-color',
      '--ngx-gantt-text',
    ];
    const defaults: Record<string, string> = {
      '--ngx-chart-axis': vars['--ngx-chart-axis'] ?? '#ced4da',
      '--ngx-input-text': vars['--ngx-input-text'] ?? '#212529',
      '--ngx-input-radius': vars['--ngx-input-radius'] ?? '4px',
      '--ngx-grid-bg': vars['--ngx-grid-bg'] ?? vars['--ngx-chart-bg'] ?? '#ffffff',
      '--ngx-grid-text': vars['--ngx-grid-text'] ?? '#0f172a',
      '--ngx-grid-text-secondary': vars['--ngx-grid-text-secondary'] ?? '#64748b',
      '--ngx-tree-bg': vars['--ngx-tree-bg'] ?? vars['--ngx-chart-bg'] ?? '#ffffff',
      '--ngx-tree-text': vars['--ngx-tree-text'] ?? '#212529',
      '--ngx-popover-radius': vars['--ngx-popover-radius'] ?? '6px',
      '--ngx-gantt-grid-line': vars['--ngx-gantt-grid-line'] ?? '#ebedf0',
    };
    const merged = { ...defaults, ...vars };
    const pick = (keys: string[]) => Object.fromEntries(keys.map(k => [k, merged[k] ?? '']));
    return {
      charts: pick([...chartKeys, '--ngx-chart-axis']),
      inputs: pick([...inputKeys, '--ngx-input-text', '--ngx-input-radius']),
      grid: pick(gridKeys),
      tree: pick([...treeKeys, '--ngx-tree-bg', '--ngx-tree-text']),
      tooltip: pick([...ttKeys, '--ngx-popover-radius']),
      gantt: pick([...ganttKeys, '--ngx-gantt-grid-line']),
    };
  }

  private applyAllVars(vars: Record<string, string>): void {
    if (!isPlatformBrowser(this.platformId)) return;
    for (const [k, v] of Object.entries(vars)) {
      if (v) document.documentElement.style.setProperty(k, v);
    }
  }

  private computeContrastRatio(fg: string, bg: string): number {
    const l1 = this.relativeLuminance(fg);
    const l2 = this.relativeLuminance(bg);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  private relativeLuminance(color: string): number {
    const rgb = this.parseHexColor(color);
    if (!rgb) return 1;
    const channel = (c: number) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(rgb[0]) + 0.7152 * channel(rgb[1]) + 0.0722 * channel(rgb[2]);
  }

  private parseHexColor(color: string): [number, number, number] | null {
    const trimmed = color.trim();
    if (!trimmed.startsWith('#')) return null;
    const hex = trimmed.slice(1);
    if (hex.length === 3) {
      return [parseInt(hex[0] + hex[0], 16), parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16)];
    }
    if (hex.length >= 6) {
      return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
    }
    return null;
  }

  private isColor(val: string): boolean {
    return /^#[0-9a-fA-F]{6}$/.test(val.trim());
  }

  private isColorValue(val: string): boolean {
    const trimmed = val.trim();
    return trimmed.startsWith('#') || trimmed.startsWith('rgb') || trimmed.startsWith('hsl');
  }

  private prettyLabel(name: string): string {
    return name.replace(/^--ngx-[a-z]+-/, '').replace(/-/g, ' ');
  }
}
