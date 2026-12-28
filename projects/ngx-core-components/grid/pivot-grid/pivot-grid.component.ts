import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { DEFAULT_EN_I18N, NgxCoreI18nService } from 'ngx-core-components/i18n';
import {
  PivotAggregateFn,
  PivotDisplayMode,
  PivotDrillDownEvent,
  PivotSortMode,
  PivotValueDef,
  computeHeatmapColor,
  computePivotAggregate,
  formatPivotCell,
  pivotMatrixToCsv,
  roundPivot,
  transformDisplayValue,
} from './pivot-grid.util';

export type { PivotAggregateFn, PivotDisplayMode, PivotDrillDownEvent, PivotSortMode, PivotValueDef };

interface PivotColumn {
  key: string;
  label: string;
  isTotal?: boolean;
}

interface PivotRow {
  key: string;
  label: string;
  groupPrefix: string;
  isTotal?: boolean;
  isSubtotal?: boolean;
  depth: number;
}

@Component({
  selector: 'ngx-pivot-grid',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-pivot-grid-wrapper" [class.dark]="theme() === 'dark'">
      <!-- Toolbar -->
      <div class="pivot-toolbar">
        <div class="toolbar-title">
          <span class="pivot-icon">📊</span>
          <span class="title-text">{{ i18n().title }}</span>
          <span class="record-pill">{{ filteredData().length }} {{ i18n().rows }}</span>
        </div>

        <div class="toolbar-controls">
          <input
            type="text"
            class="pv-search"
            [placeholder]="i18n().searchPlaceholder"
            [value]="searchText()"
            (input)="searchText.set($any($event.target).value)"
            [attr.aria-label]="i18n().searchPlaceholder"
          />

          <select
            class="pv-select"
            aria-label="Display mode"
            [value]="activeDisplayMode()"
            (change)="activeDisplayMode.set($any($event.target).value)"
          >
            <option value="value">Raw Value</option>
            <option value="pct-row">% of Row</option>
            <option value="pct-col">% of Column</option>
            <option value="pct-total">% of Grand Total</option>
            <option value="running-total">Running Total</option>
            <option value="diff-prev">Diff vs Prev Col</option>
          </select>

          <select
            class="pv-select"
            aria-label="Sort rows"
            [value]="sortMode()"
            (change)="sortMode.set($any($event.target).value)"
          >
            <option value="none">Default Order</option>
            <option value="label-asc">Label A → Z</option>
            <option value="label-desc">Label Z → A</option>
            <option value="total-desc">Total High → Low</option>
            <option value="total-asc">Total Low → High</option>
          </select>

          <button
            type="button"
            class="pv-btn"
            [class.active]="activeHeatmap()"
            (click)="activeHeatmap.set(!activeHeatmap())"
          >
            Heatmap
          </button>

          @if (activeRows().length > 1) {
            <button
              type="button"
              class="pv-btn"
              [class.active]="activeSubtotals()"
              (click)="activeSubtotals.set(!activeSubtotals())"
            >
              Subtotals
            </button>
          }

          <button type="button" class="pv-btn" (click)="exportCsv()">CSV</button>
          <button type="button" class="pv-btn" (click)="exportJson()">JSON</button>

          @if (showFieldChooser()) {
            <button type="button" class="pv-btn primary" (click)="isChooserOpen.set(!isChooserOpen())">⚙ Fields</button>
          }
        </div>
      </div>

      <!-- Collapsible Drag-and-Drop Field Chooser Drawer -->
      @if (showFieldChooser() && isChooserOpen()) {
        <div class="field-chooser-drawer">
          <div class="chooser-pool">
            <span class="section-label">Available Fields (drag or click to add)</span>
            <div class="field-chips-list">
              @for (field of availableFields(); track field) {
                <div class="field-chip avail-chip" draggable="true" (dragstart)="onFieldDragStart($event, field)">
                  <span>⋮ {{ field }}</span>
                  <div class="chip-quick-adds">
                    <button type="button" title="Add to Rows" (click)="addRowField(field)">R</button>
                    <button type="button" title="Add to Columns" (click)="addColField(field)">C</button>
                    <button type="button" title="Add to Values" (click)="addValueField(field)">V</button>
                    <button type="button" title="Add to Filters" (click)="addFilterField(field)">F</button>
                  </div>
                </div>
              }
            </div>
          </div>

          <div class="chooser-grid">
            <div class="chooser-section" (dragover)="$event.preventDefault()" (drop)="onZoneDrop($event, 'rows')">
              <span class="section-label">Row Dimensions</span>
              <div class="field-chips-list">
                @for (field of activeRows(); track field) {
                  <span class="field-chip row-chip">
                    {{ field }}
                    <button type="button" class="remove-chip" (click)="removeRowField(field)">✕</button>
                  </span>
                }
                @if (activeRows().length === 0) {
                  <span class="drop-hint">Drop row fields here</span>
                }
              </div>
            </div>

            <div class="chooser-section" (dragover)="$event.preventDefault()" (drop)="onZoneDrop($event, 'cols')">
              <span class="section-label">Column Dimensions</span>
              <div class="field-chips-list">
                @for (field of activeCols(); track field) {
                  <span class="field-chip col-chip">
                    {{ field }}
                    <button type="button" class="remove-chip" (click)="removeColField(field)">✕</button>
                  </span>
                }
                @if (activeCols().length === 0) {
                  <span class="drop-hint">Drop column fields here</span>
                }
              </div>
            </div>

            <div class="chooser-section" (dragover)="$event.preventDefault()" (drop)="onZoneDrop($event, 'values')">
              <span class="section-label">Value Measures</span>
              <div class="field-chips-list">
                @for (v of activeValues(); track v.field + '-' + $index; let idx = $index) {
                  <span class="field-chip val-chip">
                    {{ v.label || v.field }}
                    <select
                      class="agg-select"
                      [value]="v.aggregate || 'sum'"
                      (change)="changeValueAggregate(idx, $any($event.target).value)"
                      aria-label="Aggregation function"
                    >
                      @for (fn of aggOptions; track fn) {
                        <option [value]="fn">{{ fn }}</option>
                      }
                    </select>
                    @if (activeValues().length > 1) {
                      <button type="button" class="remove-chip" (click)="removeValueField(idx)">✕</button>
                    }
                  </span>
                }
              </div>
            </div>

            <div class="chooser-section" (dragover)="$event.preventDefault()" (drop)="onZoneDrop($event, 'filters')">
              <span class="section-label">Filters</span>
              <div class="field-chips-list">
                @for (field of activeFilterFields(); track field) {
                  <div class="filter-chip-box">
                    <div class="filter-chip-head">
                      <strong>{{ field }}</strong>
                      <button type="button" class="remove-chip" (click)="removeFilterField(field)">✕</button>
                    </div>
                    <div class="filter-values-row">
                      @for (val of distinctValuesFor(field); track val) {
                        <label class="fv-pill" [class.checked]="isFilterValueSelected(field, val)">
                          <input
                            type="checkbox"
                            hidden
                            [checked]="isFilterValueSelected(field, val)"
                            (change)="toggleFilterValue(field, val)"
                          />
                          {{ val }}
                        </label>
                      }
                    </div>
                  </div>
                }
                @if (activeFilterFields().length === 0) {
                  <span class="drop-hint">Drop filter fields here</span>
                }
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Pivot Data Table -->
      @if (truncatedNotice(); as notice) {
        <div class="pv-notice" role="status">{{ notice }}</div>
      }
      <div class="ngx-pivot-grid">
        <table>
          <thead>
            <tr>
              <th class="row-header">{{ rowHeaderLabel() }}</th>
              @for (column of pivotColumns(); track column.key) {
                @for (value of activeValues(); track value.field + '-' + $index) {
                  <th [class.total-col-header]="column.isTotal">
                    {{ column.label }}
                    @if (activeValues().length > 1) {
                      <span class="sub-val-lbl"> / {{ value.label || value.field }}</span>
                    }
                  </th>
                }
              }
            </tr>
          </thead>

          <tbody>
            @for (row of pivotRows(); track row.key + '-' + (row.isSubtotal ? 'sub' : 'r')) {
              <tr [class.grand-total-row]="row.isTotal" [class.subtotal-row]="row.isSubtotal">
                <th
                  class="row-label"
                  [class.grand-total-header]="row.isTotal"
                  [class.subtotal-header]="row.isSubtotal"
                  [style.padding-left.px]="14 + row.depth * 14"
                >
                  {{ row.label }}
                </th>

                @for (column of pivotColumns(); track column.key; let cIdx = $index) {
                  @for (value of activeValues(); track value.field + '-' + $index; let vIdx = $index) {
                    <td
                      class="pivot-cell"
                      [class.grand-total-cell]="column.isTotal || row.isTotal"
                      [class.subtotal-cell]="row.isSubtotal"
                      [style.background]="getCellHeatmapBg(row, column, value, cIdx)"
                      title="Click to drill down into source records"
                      (click)="openDrillDown(row, column, value)"
                    >
                      {{ formatDisplayCell(row, column, value, cIdx) }}
                    </td>
                  }
                }
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Drill-Down Raw Records Modal -->
      @if (drillDown(); as dd) {
        <div
          class="pv-modal-backdrop"
          tabindex="-1"
          (click)="drillDown.set(null)"
          (keydown.escape)="drillDown.set(null)"
        >
          <div
            class="pv-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Pivot drill-down records"
            (click)="$event.stopPropagation()"
            (keydown)="$event.stopPropagation()"
          >
            <div class="pv-modal-head">
              <div>
                <h3>🔍 Drill-Down: {{ dd.rowLabel }} × {{ dd.columnLabel }}</h3>
                <small
                  >{{ dd.records.length }} contributing record(s) · {{ dd.valueDef.label || dd.valueDef.field }}</small
                >
              </div>
              <div class="pv-modal-actions">
                <button type="button" class="pv-btn" (click)="exportDrillDownCsv(dd)">{{ i18n().exportCsv }}</button>
                <button type="button" class="pv-close" (click)="drillDown.set(null)" aria-label="Close drill-down">
                  ×
                </button>
              </div>
            </div>
            <div class="pv-modal-body">
              <table class="drill-table">
                <thead>
                  <tr>
                    @for (col of drillDownColumns(dd.records); track col) {
                      <th>{{ col }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (rec of dd.records.slice(0, 100); track $index) {
                    <tr>
                      @for (col of drillDownColumns(dd.records); track col) {
                        <td>{{ rec[col] }}</td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .ngx-pivot-grid-wrapper {
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 14px;
        background: var(--bg-secondary, #ffffff);
        color: var(--text-primary, #0f172a);
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
        overflow: hidden;
        font-family: inherit;
      }
      .ngx-pivot-grid-wrapper.dark {
        background: #0f172a;
        color: #f1f5f9;
        border-color: #334155;
      }
      .pivot-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding: 12px 16px;
        background: var(--border-light, #f8fafc);
        border-bottom: 1px solid var(--border-color, #e2e8f0);
      }
      .dark .pivot-toolbar {
        background: #1e293b;
        border-bottom-color: #334155;
      }
      .toolbar-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-weight: 700;
        font-size: 13.5px;
      }
      .record-pill {
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 99px;
        background: rgba(79, 70, 229, 0.1);
        color: #4f46e5;
      }
      .pv-notice {
        padding: 6px 14px;
        font-size: 11.5px;
        font-weight: 600;
        background: rgba(245, 158, 11, 0.14);
        color: #b45309;
        border-bottom: 1px solid rgba(245, 158, 11, 0.25);
      }
      .toolbar-controls {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
      .pv-search,
      .pv-select {
        height: 30px;
        padding: 0 9px;
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 7px;
        font-size: 12px;
        background: var(--bg-primary, #ffffff);
        color: inherit;
      }
      .pv-search {
        width: 140px;
      }
      .dark :is(.pv-search, .pv-select, .pv-btn:not(.primary):not(.active)) {
        background: #0f172a;
        border-color: #475569;
      }
      .pv-btn {
        height: 30px;
        padding: 0 10px;
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 7px;
        background: var(--bg-primary, #ffffff);
        color: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .pv-btn.active {
        background: rgba(79, 70, 229, 0.12);
        border-color: #4f46e5;
        color: #4f46e5;
      }
      .pv-btn.primary {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #ffffff;
      }
      .field-chooser-drawer {
        padding: 12px 16px;
        background: var(--bg-primary, #f8fafc);
        border-bottom: 1px solid var(--border-color, #e2e8f0);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .dark .field-chooser-drawer {
        background: #131d31;
        border-bottom-color: #334155;
      }
      .chooser-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
        gap: 10px;
      }
      .chooser-section {
        border: 1px dashed var(--border-color, #cbd5e1);
        border-radius: 9px;
        padding: 8px 10px;
        min-height: 60px;
      }
      .section-label {
        display: block;
        font-size: 10px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #64748b;
        margin-bottom: 6px;
      }
      .field-chips-list {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .field-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 8px;
        border-radius: 7px;
        font-size: 11.5px;
        font-weight: 600;
      }
      .avail-chip {
        background: var(--bg-secondary, #fff);
        border: 1px solid var(--border-color, #cbd5e1);
        cursor: grab;
      }
      .dark .avail-chip {
        background: #1e293b;
        border-color: #475569;
      }
      .chip-quick-adds {
        display: inline-flex;
        gap: 2px;
      }
      .chip-quick-adds button {
        border: 1px solid var(--border-color, #cbd5e1);
        background: transparent;
        color: inherit;
        font-size: 9.5px;
        font-weight: 800;
        border-radius: 4px;
        padding: 1px 4px;
        cursor: pointer;
      }
      .chip-quick-adds button:hover {
        background: #4f46e5;
        color: #fff;
        border-color: #4f46e5;
      }
      .row-chip {
        background: rgba(79, 70, 229, 0.12);
        color: #4f46e5;
      }
      .col-chip {
        background: rgba(14, 165, 233, 0.14);
        color: #0284c7;
      }
      .val-chip {
        background: rgba(16, 185, 129, 0.14);
        color: #047857;
      }
      .agg-select {
        border: none;
        background: rgba(255, 255, 255, 0.7);
        border-radius: 4px;
        font-size: 10.5px;
        font-weight: 700;
        padding: 1px 4px;
      }
      .remove-chip {
        border: none;
        background: transparent;
        color: inherit;
        font-size: 11px;
        cursor: pointer;
        padding: 0;
      }
      .drop-hint {
        font-size: 11px;
        color: #94a3b8;
        font-style: italic;
      }
      .filter-chip-box {
        width: 100%;
        padding: 6px;
        border-radius: 7px;
        background: rgba(148, 163, 184, 0.1);
      }
      .filter-chip-head {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        margin-bottom: 4px;
      }
      .filter-values-row {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .fv-pill {
        font-size: 10.5px;
        padding: 2px 7px;
        border-radius: 99px;
        border: 1px solid var(--border-color, #cbd5e1);
        cursor: pointer;
      }
      .fv-pill.checked {
        background: #4f46e5;
        color: #fff;
        border-color: #4f46e5;
      }
      .ngx-pivot-grid {
        overflow: auto;
        max-height: 520px;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12.5px;
      }
      th,
      td {
        padding: 9px 14px;
        border-bottom: 1px solid var(--border-color, #e2e8f0);
        border-right: 1px solid var(--border-color, #e2e8f0);
        text-align: right;
        white-space: nowrap;
      }
      .dark :is(th, td) {
        border-color: #334155;
      }
      thead th {
        position: sticky;
        top: 0;
        z-index: 2;
        background: var(--border-light, #f8fafc);
        color: #475569;
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.04em;
      }
      .dark thead th {
        background: #1e293b;
        color: #cbd5e1;
      }
      .row-header,
      .row-label {
        position: sticky;
        left: 0;
        z-index: 1;
        text-align: left;
        background: var(--bg-secondary, #ffffff);
      }
      .dark .row-label {
        background: #0f172a;
      }
      thead .row-header {
        z-index: 3;
      }
      .pivot-cell {
        cursor: pointer;
        font-variant-numeric: tabular-nums;
      }
      .pivot-cell:hover {
        box-shadow: inset 0 0 0 1.5px #4f46e5;
      }
      .subtotal-row td,
      .subtotal-header {
        font-weight: 700;
        background: rgba(79, 70, 229, 0.04);
      }
      .grand-total-row td,
      .grand-total-header {
        background: rgba(79, 70, 229, 0.09) !important;
        font-weight: 800;
      }
      .grand-total-cell {
        font-weight: 700;
        background: rgba(79, 70, 229, 0.05);
      }
      .total-col-header {
        background: #e2e8f0 !important;
        color: #1e293b !important;
      }
      .dark .total-col-header {
        background: #334155 !important;
        color: #f8fafc !important;
      }
      .pv-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 3000;
        padding: 16px;
      }
      .pv-modal {
        width: 100%;
        max-width: 780px;
        max-height: 82vh;
        display: flex;
        flex-direction: column;
        background: var(--bg-secondary, #fff);
        border-radius: 14px;
        border: 1px solid var(--border-color, #cbd5e1);
        overflow: hidden;
      }
      .dark .pv-modal {
        background: #0f172a;
        border-color: #334155;
      }
      .pv-modal-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        padding: 14px 18px;
        border-bottom: 1px solid var(--border-color, #e2e8f0);
      }
      .pv-modal-head h3 {
        margin: 0;
        font-size: 14px;
      }
      .pv-modal-head small {
        color: #64748b;
      }
      .pv-modal-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .pv-close {
        border: none;
        background: transparent;
        font-size: 20px;
        cursor: pointer;
        color: #64748b;
      }
      .pv-modal-body {
        overflow: auto;
        padding: 12px 18px;
      }
      .drill-table th,
      .drill-table td {
        text-align: left;
        font-size: 12px;
        padding: 7px 10px;
      }
    `,
  ],
})
export class PivotGridComponent {
  private readonly i18nService = inject(NgxCoreI18nService);
  protected readonly i18n = computed(() => this.i18nService.translations().pivotGrid ?? DEFAULT_EN_I18N.pivotGrid!);
  data = input<Record<string, unknown>[]>([]);
  rows = input<string[] | null>([]);
  columns = input<string[] | null>([]);
  values = input<PivotValueDef[] | null>([{ field: 'value', aggregate: 'sum' }]);
  emptyValue = input('-');
  showGrandTotals = input<boolean>(true);
  showFieldChooser = input<boolean>(true);
  showHeatmap = input<boolean>(false);
  showSubtotals = input<boolean>(true);
  displayMode = input<PivotDisplayMode>('value');
  theme = input<'light' | 'dark'>('light');
  /** Safety cap on rendered pivot rows to keep high-cardinality fields responsive. */
  maxRows = input<number>(100);
  /** Safety cap on rendered pivot columns to keep high-cardinality fields responsive. */
  maxColumns = input<number>(40);

  drillDownChange = output<PivotDrillDownEvent>();

  readonly aggOptions: PivotAggregateFn[] = ['sum', 'avg', 'count', 'min', 'max', 'median', 'distinct'];
  readonly isChooserOpen = signal(false);
  readonly activeRows = signal<string[]>([]);
  readonly activeCols = signal<string[]>([]);
  readonly activeValues = signal<PivotValueDef[]>([]);
  readonly activeFilterFields = signal<string[]>([]);
  readonly filterSelections = signal<Record<string, Set<string>>>({});
  readonly searchText = signal('');
  readonly activeDisplayMode = signal<PivotDisplayMode>('value');
  readonly activeHeatmap = signal<boolean>(false);
  readonly activeSubtotals = signal<boolean>(true);
  readonly sortMode = signal<PivotSortMode>('none');
  readonly drillDown = signal<PivotDrillDownEvent | null>(null);
  private draggedField = '';

  constructor() {
    effect(() => {
      this.activeRows.set([...(this.rows() ?? [])]);
      this.activeCols.set([...(this.columns() ?? [])]);
      const vals = this.values() ?? [{ field: 'value', aggregate: 'sum' }];
      this.activeValues.set([...vals]);
      this.activeHeatmap.set(this.showHeatmap());
      this.activeSubtotals.set(this.showSubtotals());
      this.activeDisplayMode.set(this.displayMode());
    });
  }

  readonly allFields = computed<string[]>(() => {
    const set = new Set<string>();
    for (const row of this.data().slice(0, 50)) {
      for (const k of Object.keys(row)) set.add(k);
    }
    return Array.from(set);
  });

  readonly availableFields = computed(() => {
    const used = new Set([...this.activeRows(), ...this.activeCols(), ...this.activeFilterFields()]);
    return this.allFields().filter(f => !used.has(f));
  });

  readonly filteredData = computed<Record<string, unknown>[]>(() => {
    let rows = this.data();
    const filters = this.filterSelections();
    for (const field of this.activeFilterFields()) {
      const selected = filters[field];
      if (selected && selected.size > 0) {
        rows = rows.filter(r => selected.has(r[field] == null || r[field] === '' ? '(Blank)' : String(r[field])));
      }
    }
    const q = this.searchText().trim().toLowerCase();
    if (q && this.activeRows().length) {
      rows = rows.filter(r => this.labelFor(r, this.activeRows()).toLowerCase().includes(q));
    }
    return rows;
  });

  /** Single-pass O(N) index so cell aggregation and drill-down lookups are O(1). */
  private readonly pivotIndex = computed(() => {
    const data = this.filteredData();
    const rowFields = this.activeRows();
    const colFields = this.activeCols();
    const firstRowField = rowFields[0];

    const byCell = new Map<string, Record<string, unknown>[]>();
    const byRow = new Map<string, Record<string, unknown>[]>();
    const byCol = new Map<string, Record<string, unknown>[]>();
    const bySubtotal = new Map<string, Record<string, unknown>[]>();
    const bySubtotalRow = new Map<string, Record<string, unknown>[]>();
    const rowMeta = new Map<string, PivotRow>();
    const colMeta = new Map<string, string>();

    const push = (map: Map<string, Record<string, unknown>[]>, k: string, item: Record<string, unknown>) => {
      const arr = map.get(k);
      if (arr) arr.push(item);
      else map.set(k, [item]);
    };

    for (const item of data) {
      const rk = this.keyFor(item, rowFields);
      const ck = this.keyFor(item, colFields);
      const prefix = firstRowField ? String(item[firstRowField] ?? '(Blank)') : '__total__';
      if (!rowMeta.has(rk)) {
        rowMeta.set(rk, {
          key: rk,
          label: this.labelFor(item, rowFields),
          groupPrefix: prefix,
          depth: rowFields.length > 1 ? 1 : 0,
        });
      }
      if (!colMeta.has(ck)) {
        colMeta.set(ck, this.labelFor(item, colFields));
      }
      push(byCell, `${rk}\0${ck}`, item);
      push(byRow, rk, item);
      push(byCol, ck, item);
      if (rowFields.length > 1) {
        push(bySubtotal, `${prefix}\0${ck}`, item);
        push(bySubtotalRow, prefix, item);
      }
    }

    return { data, byCell, byRow, byCol, bySubtotal, bySubtotalRow, rowMeta, colMeta };
  });

  readonly truncatedNotice = computed<string | null>(() => {
    const idx = this.pivotIndex();
    const rTotal = idx.rowMeta.size;
    const cTotal = idx.colMeta.size;
    const parts: string[] = [];
    if (rTotal > this.maxRows()) parts.push(`first ${this.maxRows()} of ${rTotal} rows`);
    if (cTotal > this.maxColumns()) parts.push(`first ${this.maxColumns()} of ${cTotal} columns`);
    return parts.length
      ? `Showing ${parts.join(' and ')} for performance. Pick lower-cardinality fields or filter rows.`
      : null;
  });

  readonly pivotColumns = computed<PivotColumn[]>(() => {
    const entries = Array.from(this.pivotIndex().colMeta.entries()).slice(0, Math.max(1, this.maxColumns()));
    const list: PivotColumn[] = entries.map(([key, label]) => ({ key, label }));
    if (this.showGrandTotals()) {
      list.push({ key: '__GRAND_TOTAL__', label: 'Grand Total', isTotal: true });
    }
    return list;
  });

  private readonly baseRows = computed<PivotRow[]>(() => {
    const list = Array.from(this.pivotIndex().rowMeta.values());
    const sort = this.sortMode();
    if (sort === 'label-asc') list.sort((a, b) => a.label.localeCompare(b.label));
    else if (sort === 'label-desc') list.sort((a, b) => b.label.localeCompare(a.label));
    else if (sort === 'total-asc' || sort === 'total-desc') {
      const primary = this.activeValues()[0];
      if (primary) {
        const totals = new Map(
          list.map(r => [
            r.key,
            this.computeRawNumeric(r, { key: '__GRAND_TOTAL__', label: '', isTotal: true }, primary) ?? 0,
          ])
        );
        list.sort((a, b) => (sort === 'total-asc' ? 1 : -1) * ((totals.get(a.key) ?? 0) - (totals.get(b.key) ?? 0)));
      }
    }
    return list.slice(0, Math.max(1, this.maxRows()));
  });

  readonly pivotRows = computed<PivotRow[]>(() => {
    const rows = this.baseRows();
    const result: PivotRow[] = [];
    if (this.activeRows().length > 1 && this.activeSubtotals() && rows.length > 0) {
      const grouped = new Map<string, PivotRow[]>();
      for (const r of rows) {
        const bucket = grouped.get(r.groupPrefix) ?? [];
        bucket.push(r);
        grouped.set(r.groupPrefix, bucket);
      }
      for (const [prefix, items] of grouped.entries()) {
        result.push(...items);
        result.push({
          key: `__SUBTOTAL__::${prefix}`,
          label: `${prefix} Subtotal`,
          groupPrefix: prefix,
          isSubtotal: true,
          depth: 0,
        });
      }
    } else {
      result.push(...rows);
    }
    if (this.showGrandTotals()) {
      result.push({
        key: '__GRAND_TOTAL__',
        label: 'Grand Total',
        groupPrefix: '__total__',
        isTotal: true,
        depth: 0,
      });
    }
    return result;
  });

  private readonly valueRange = computed(() => {
    const vals: number[] = [];
    const primary = this.activeValues()[0];
    if (!primary) return { min: 0, max: 0 };
    for (const r of this.baseRows()) {
      for (const c of this.pivotColumns()) {
        if (c.isTotal) continue;
        const n = this.computeRawNumeric(r, c, primary);
        if (n !== null) vals.push(n);
      }
    }
    return vals.length ? { min: Math.min(...vals), max: Math.max(...vals) } : { min: 0, max: 0 };
  });

  rowHeaderLabel(): string {
    return this.activeRows().join(' / ') || 'Rows';
  }

  onFieldDragStart(event: DragEvent, field: string): void {
    this.draggedField = field;
    event.dataTransfer?.setData('text/plain', field);
  }

  onZoneDrop(event: DragEvent, zone: 'rows' | 'cols' | 'values' | 'filters'): void {
    event.preventDefault();
    const field = this.draggedField || event.dataTransfer?.getData('text/plain') || '';
    this.draggedField = '';
    if (!field) return;
    if (zone === 'rows') this.addRowField(field);
    else if (zone === 'cols') this.addColField(field);
    else if (zone === 'values') this.addValueField(field);
    else this.addFilterField(field);
  }

  addRowField(field: string): void {
    if (!this.activeRows().includes(field)) this.activeRows.update(r => [...r, field]);
  }
  removeRowField(field: string): void {
    this.activeRows.update(r => r.filter(f => f !== field));
  }
  addColField(field: string): void {
    if (!this.activeCols().includes(field)) this.activeCols.update(c => [...c, field]);
  }
  removeColField(field: string): void {
    this.activeCols.update(c => c.filter(f => f !== field));
  }
  addValueField(field: string): void {
    if (!this.activeValues().some(v => v.field === field)) {
      this.activeValues.update(v => [...v, { field, aggregate: 'sum' }]);
    }
  }
  removeValueField(index: number): void {
    if (this.activeValues().length <= 1) return;
    this.activeValues.update(v => v.filter((_, i) => i !== index));
  }
  changeValueAggregate(index: number, fn: PivotAggregateFn): void {
    this.activeValues.update(v => v.map((item, i) => (i === index ? { ...item, aggregate: fn } : item)));
  }
  addFilterField(field: string): void {
    if (!this.activeFilterFields().includes(field)) this.activeFilterFields.update(f => [...f, field]);
  }
  removeFilterField(field: string): void {
    this.activeFilterFields.update(f => f.filter(x => x !== field));
    this.filterSelections.update(m => {
      const next = { ...m };
      delete next[field];
      return next;
    });
  }

  distinctValuesFor(field: string): string[] {
    const set = new Set<string>();
    for (const r of this.data()) {
      set.add(r[field] == null || r[field] === '' ? '(Blank)' : String(r[field]));
    }
    return Array.from(set).sort();
  }

  isFilterValueSelected(field: string, value: string): boolean {
    return this.filterSelections()[field]?.has(value) ?? false;
  }

  toggleFilterValue(field: string, value: string): void {
    this.filterSelections.update(map => {
      const next = new Set(map[field] ?? []);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return { ...map, [field]: next };
    });
  }

  private matchingRecords(row: PivotRow, column: PivotColumn): Record<string, unknown>[] {
    const idx = this.pivotIndex();
    if (row.isTotal && column.isTotal) return idx.data;
    if (row.isTotal) return idx.byCol.get(column.key) ?? [];
    if (row.isSubtotal) {
      return column.isTotal
        ? (idx.bySubtotalRow.get(row.groupPrefix) ?? [])
        : (idx.bySubtotal.get(`${row.groupPrefix}\0${column.key}`) ?? []);
    }
    if (column.isTotal) return idx.byRow.get(row.key) ?? [];
    return idx.byCell.get(`${row.key}\0${column.key}`) ?? [];
  }

  private computeRawNumeric(row: PivotRow, column: PivotColumn, value: PivotValueDef): number | null {
    const res = computePivotAggregate(this.matchingRecords(row, column), value);
    return typeof res === 'number' ? res : null;
  }

  aggregateCell(row: PivotRow, column: PivotColumn, value: PivotValueDef): string | number {
    const res = computePivotAggregate(this.matchingRecords(row, column), value);
    if (res === null) return this.emptyValue();
    if (value.formatter && typeof res === 'number') return value.formatter(res);
    return res;
  }

  formatDisplayCell(row: PivotRow, column: PivotColumn, value: PivotValueDef, colIdx: number): string {
    const raw = computePivotAggregate(this.matchingRecords(row, column), value);
    const mode = this.activeDisplayMode();
    if (typeof raw === 'string' || mode === 'value' || column.isTotal) {
      return formatPivotCell(raw, 'value', value, this.emptyValue());
    }
    const totalCol: PivotColumn = { key: '__GRAND_TOTAL__', label: 'Grand Total', isTotal: true };
    const totalRow: PivotRow = {
      key: '__GRAND_TOTAL__',
      label: 'Grand Total',
      groupPrefix: '__total__',
      isTotal: true,
      depth: 0,
    };
    const dataCols = this.pivotColumns().filter(c => !c.isTotal);

    const rowTotal = this.computeRawNumeric(row, totalCol, value) ?? 0;
    const colTotal = this.computeRawNumeric(totalRow, column, value) ?? 0;
    const grandTotal = this.computeRawNumeric(totalRow, totalCol, value) ?? 0;
    let runningTotal = 0;
    for (let i = 0; i <= colIdx && i < dataCols.length; i++) {
      runningTotal += this.computeRawNumeric(row, dataCols[i], value) ?? 0;
    }
    const prevValue =
      colIdx > 0 && dataCols[colIdx - 1] ? this.computeRawNumeric(row, dataCols[colIdx - 1], value) : null;
    const transformed = transformDisplayValue(raw, mode, {
      rowTotal: roundPivot(rowTotal),
      colTotal: roundPivot(colTotal),
      grandTotal: roundPivot(grandTotal),
      runningTotal: roundPivot(runningTotal),
      prevValue,
    });
    return formatPivotCell(transformed, mode, value, this.emptyValue());
  }

  getCellHeatmapBg(row: PivotRow, column: PivotColumn, value: PivotValueDef, _colIdx: number): string | null {
    if (!this.activeHeatmap() || row.isTotal || row.isSubtotal || column.isTotal) return null;
    const raw = this.computeRawNumeric(row, column, value);
    const { min, max } = this.valueRange();
    return computeHeatmapColor(raw, min, max, this.theme() === 'dark');
  }

  openDrillDown(row: PivotRow, column: PivotColumn, value: PivotValueDef): void {
    const records = this.matchingRecords(row, column);
    const evt: PivotDrillDownEvent = {
      rowKey: row.key,
      rowLabel: row.label,
      columnKey: column.key,
      columnLabel: column.label,
      valueDef: value,
      records,
    };
    this.drillDown.set(evt);
    this.drillDownChange.emit(evt);
  }

  drillDownColumns(records: Record<string, unknown>[]): string[] {
    return records.length ? Object.keys(records[0]) : [];
  }

  exportCsv(): void {
    const cols = this.pivotColumns();
    const vals = this.activeValues();
    const headers = [
      this.rowHeaderLabel(),
      ...cols.flatMap(c => vals.map(v => (vals.length > 1 ? `${c.label} / ${v.label || v.field}` : c.label))),
    ];
    const rows = this.pivotRows().map(r => [
      r.label,
      ...cols.flatMap((c, cIdx) => vals.map(v => this.formatDisplayCell(r, c, v, cIdx))),
    ]);
    this.downloadBlob(pivotMatrixToCsv(headers, rows), 'pivot-export.csv', 'text/csv;charset=utf-8;');
  }

  exportJson(): void {
    const payload = {
      rows: this.pivotRows().map(r => ({
        label: r.label,
        isSubtotal: !!r.isSubtotal,
        isTotal: !!r.isTotal,
        cells: Object.fromEntries(
          this.pivotColumns().flatMap((c, cIdx) =>
            this.activeValues().map(v => [`${c.label}::${v.label || v.field}`, this.formatDisplayCell(r, c, v, cIdx)])
          )
        ),
      })),
    };
    this.downloadBlob(JSON.stringify(payload, null, 2), 'pivot-export.json', 'application/json');
  }

  exportDrillDownCsv(dd: PivotDrillDownEvent): void {
    const cols = this.drillDownColumns(dd.records);
    const csv = pivotMatrixToCsv(
      cols,
      dd.records.map(r => cols.map(c => (r[c] == null ? '' : String(r[c]))))
    );
    this.downloadBlob(csv, 'pivot-drilldown.csv', 'text/csv;charset=utf-8;');
  }

  private downloadBlob(content: string, filename: string, type: string): void {
    if (typeof document === 'undefined' || typeof URL === 'undefined') return;
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private keyFor(item: Record<string, unknown>, fields: string[]): string {
    return fields.map(f => String(item[f] ?? '')).join('||') || '__total__';
  }

  private labelFor(item: Record<string, unknown>, fields: string[]): string {
    return (
      fields
        .map(f => String(item[f] ?? ''))
        .filter(Boolean)
        .join(' / ') || 'Total'
    );
  }
}
