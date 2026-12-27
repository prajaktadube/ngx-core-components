import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import type { GridColumnDef, GridFilterState } from '../../models';

/**
 * Collapsible AG-Grid-style right Tool Panel / Side Bar.
 * Houses Columns visibility/pinning/auto-size, Filters summary, and Pivot/Layout tools.
 */
@Component({
  selector: 'ngx-grid-side-bar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="gsb-wrap" [class.open]="activeTab() !== null" aria-label="Grid Tool Panel">
      @if (activeTab(); as tab) {
        <div class="gsb-panel">
          <div class="gsb-head">
            <span class="gsb-title">
              {{ tab === 'columns' ? 'Columns' : tab === 'filters' ? 'Filters' : 'Studio Tools' }}
            </span>
            <button type="button" class="gsb-close" aria-label="Close panel" (click)="activeTab.set(null)">×</button>
          </div>

          <div class="gsb-body">
            @if (tab === 'columns') {
              <div class="gsb-quick-actions">
                <button type="button" class="gsb-btn" (click)="autoSizeAll.emit()">↔ Auto-Size</button>
                <button type="button" class="gsb-btn" (click)="fitColumns.emit()">⤢ Fit Width</button>
                <button type="button" class="gsb-btn" (click)="resetLayout.emit()">↺ Reset</button>
              </div>
              <div class="gsb-list">
                @for (col of columns(); track col.field) {
                  <div class="gsb-col-row">
                    <label class="gsb-check">
                      <input
                        type="checkbox"
                        [checked]="!hiddenFields().has(col.field)"
                        (change)="toggleColumn.emit(col.field)"
                      />
                      <span>{{ col.title }}</span>
                    </label>
                    <button
                      type="button"
                      class="gsb-pin"
                      [class.pinned]="!!col.pinned"
                      [title]="col.pinned ? 'Unpin' : 'Pin left'"
                      (click)="togglePin.emit(col.field)"
                    >
                      {{ col.pinned === 'left' ? 'L' : col.pinned === 'right' ? 'R' : '📌' }}
                    </button>
                  </div>
                }
              </div>
            } @else if (tab === 'filters') {
              <div class="gsb-section">
                <p class="gsb-hint">Active column filters ({{ filters().length }})</p>
                @if (filters().length === 0) {
                  <div class="gsb-empty">No column filters applied.</div>
                } @else {
                  @for (f of filters(); track f.field) {
                    <div class="gsb-filter-item">
                      <strong>{{ f.field }}</strong>
                      <span>{{ f.operator === 'in' ? (f.selectedValues?.length || 0) + ' values' : f.value }}</span>
                      <button type="button" class="gsb-x" (click)="clearFieldFilter.emit(f.field)">×</button>
                    </div>
                  }
                  <button type="button" class="gsb-btn danger" (click)="clearAllFilters.emit()">
                    Clear All Filters
                  </button>
                }
              </div>
            } @else {
              <div class="gsb-section">
                <label class="gsb-switch-row">
                  <span>In-Grid Pivot Mode</span>
                  <input
                    type="checkbox"
                    [checked]="pivotMode()"
                    (change)="pivotModeChange.emit($any($event.target).checked)"
                  />
                </label>
                <div class="gsb-tool-stack">
                  <button type="button" class="gsb-btn" (click)="openChart.emit()">📈 Chart Visible Data</button>
                  <button type="button" class="gsb-btn" (click)="openFind.emit()">🔎 Find & Replace (Ctrl+F)</button>
                  <button type="button" class="gsb-btn" (click)="openImport.emit()">⬆ Import CSV / TSV</button>
                  <button type="button" class="gsb-btn" (click)="printGrid.emit()">🖨 Print-Friendly View</button>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <div class="gsb-rail" role="tablist" aria-orientation="vertical">
        <button
          type="button"
          class="gsb-tab"
          role="tab"
          [class.active]="activeTab() === 'columns'"
          (click)="toggleTab('columns')"
        >
          <span>Columns</span>
        </button>
        <button
          type="button"
          class="gsb-tab"
          role="tab"
          [class.active]="activeTab() === 'filters'"
          (click)="toggleTab('filters')"
        >
          <span>Filters{{ filters().length ? ' (' + filters().length + ')' : '' }}</span>
        </button>
        <button
          type="button"
          class="gsb-tab"
          role="tab"
          [class.active]="activeTab() === 'tools'"
          (click)="toggleTab('tools')"
        >
          <span>Tools</span>
        </button>
      </div>
    </aside>
  `,
  styles: [
    `
      .gsb-wrap {
        display: flex;
        flex-shrink: 0;
        border-left: 1px solid var(--ngx-grid-border, #e2e8f0);
        background: var(--ngx-grid-header-bg, #f8fafc);
      }
      .gsb-rail {
        display: flex;
        flex-direction: column;
        width: 34px;
        gap: 4px;
        padding: 8px 3px;
        border-left: 1px solid var(--ngx-grid-border, #e2e8f0);
      }
      .gsb-tab {
        writing-mode: vertical-rl;
        transform: rotate(180deg);
        padding: 10px 4px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-grid-text-secondary, #64748b);
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        letter-spacing: 0.03em;
      }
      .gsb-tab.active,
      .gsb-tab:hover {
        background: rgba(79, 70, 229, 0.1);
        color: #4f46e5;
      }
      .gsb-panel {
        width: 240px;
        display: flex;
        flex-direction: column;
        background: var(--ngx-grid-bg, #ffffff);
      }
      .gsb-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 10px 12px;
        border-bottom: 1px solid var(--ngx-grid-border, #e2e8f0);
      }
      .gsb-title {
        font-size: 12px;
        font-weight: 800;
        color: var(--ngx-grid-text, #0f172a);
      }
      .gsb-close {
        border: none;
        background: transparent;
        font-size: 16px;
        color: var(--ngx-grid-text-secondary, #64748b);
        cursor: pointer;
      }
      .gsb-body {
        padding: 10px 12px;
        overflow-y: auto;
        max-height: 460px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .gsb-quick-actions,
      .gsb-tool-stack {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .gsb-btn {
        width: 100%;
        padding: 6px 10px;
        border-radius: 7px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        background: var(--ngx-grid-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
        font-size: 11.5px;
        font-weight: 600;
        text-align: left;
        cursor: pointer;
      }
      .gsb-btn:hover {
        border-color: #4f46e5;
        color: #4f46e5;
      }
      .gsb-btn.danger {
        color: #dc2626;
        border-color: rgba(220, 38, 38, 0.35);
      }
      .gsb-list {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .gsb-col-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 4px 6px;
        border-radius: 6px;
      }
      .gsb-col-row:hover {
        background: var(--ngx-grid-header-bg, #f8fafc);
      }
      .gsb-check {
        display: flex;
        align-items: center;
        gap: 7px;
        font-size: 12px;
        color: var(--ngx-grid-text, #0f172a);
        cursor: pointer;
      }
      .gsb-pin {
        width: 22px;
        height: 22px;
        border: 1px solid transparent;
        border-radius: 5px;
        background: transparent;
        font-size: 10px;
        font-weight: 800;
        cursor: pointer;
      }
      .gsb-pin.pinned {
        background: rgba(79, 70, 229, 0.12);
        color: #4f46e5;
      }
      .gsb-hint,
      .gsb-empty {
        font-size: 11.5px;
        color: var(--ngx-grid-text-secondary, #64748b);
        margin: 0;
      }
      .gsb-filter-item {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 6px 8px;
        border-radius: 7px;
        background: var(--ngx-grid-header-bg, #f8fafc);
        font-size: 11.5px;
      }
      .gsb-x {
        margin-left: auto;
        border: none;
        background: transparent;
        cursor: pointer;
        color: #64748b;
      }
      .gsb-section {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .gsb-switch-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
        font-weight: 700;
        color: var(--ngx-grid-text, #0f172a);
        padding: 8px 10px;
        border-radius: 8px;
        background: rgba(79, 70, 229, 0.08);
      }
    `,
  ],
})
export class GridSideBarComponent<T = Record<string, unknown>> {
  columns = input<GridColumnDef<T>[]>([]);
  hiddenFields = input<ReadonlySet<string>>(new Set());
  filters = input<GridFilterState[]>([]);
  pivotMode = input<boolean>(false);

  toggleColumn = output<string>();
  togglePin = output<string>();
  autoSizeAll = output<void>();
  fitColumns = output<void>();
  resetLayout = output<void>();
  clearFieldFilter = output<string>();
  clearAllFilters = output<void>();
  pivotModeChange = output<boolean>();
  openChart = output<void>();
  openFind = output<void>();
  openImport = output<void>();
  printGrid = output<void>();

  readonly activeTab = signal<'columns' | 'filters' | 'tools' | null>(null);

  toggleTab(tab: 'columns' | 'filters' | 'tools'): void {
    this.activeTab.update(curr => (curr === tab ? null : tab));
  }
}
