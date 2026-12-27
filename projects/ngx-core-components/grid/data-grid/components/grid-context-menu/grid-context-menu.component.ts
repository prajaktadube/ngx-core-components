import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';
import type { GridColumnDef, GridGroupState } from '../../models';

export interface GridContextMenuPayload<T = unknown> {
  x: number;
  y: number;
  row: T | null;
  colField: string | null;
}

@Component({
  selector: 'ngx-grid-context-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="grid-context-menu"
      role="menu"
      tabindex="-1"
      aria-orientation="vertical"
      [attr.aria-label]="i18n.grid.contextMenu"
      [style.top.px]="menu().y"
      [style.left.px]="menu().x"
      (click)="$event.stopPropagation()"
      (keydown)="menuKeydown.emit($event)"
    >
      <button type="button" class="menu-item" role="menuitem" [disabled]="!hasCellSelection()" (click)="copy.emit()">
        <span class="menu-icon">📋</span> Copy Selection
      </button>
      @if (enableRangeCharts()) {
        <button type="button" class="menu-item" role="menuitem" (click)="chartRange.emit()">
          <span class="menu-icon">📈</span> Chart Range
        </button>
      }
      @if (enableCellNotes() && menu().row && menu().colField) {
        <button type="button" class="menu-item" role="menuitem" (click)="editNote.emit()">
          <span class="menu-icon">💬</span> Add / Edit Cell Note
        </button>
      }
      <button type="button" class="menu-item" role="menuitem" (click)="autoSizeAll.emit()">
        <span class="menu-icon">↔</span> Auto-Size All Columns
      </button>
      <div class="menu-divider"></div>
      @if (showDetailOptions()) {
        <button type="button" class="menu-item" role="menuitem" (click)="menu().row && toggleDetail.emit(menu().row!)">
          <span class="menu-icon">🔍</span> {{ rowExpanded() ? 'Collapse Details' : 'Expand Details' }}
        </button>
        <button type="button" class="menu-item" role="menuitem" (click)="expandAllDetails.emit()">
          <span class="menu-icon">📂</span> Expand All Details
        </button>
        <button type="button" class="menu-item" role="menuitem" (click)="collapseAllDetails.emit()">
          <span class="menu-icon">📁</span> Collapse All Details
        </button>
        <div class="menu-divider"></div>
      }
      @if (columnDef(); as col) {
        @if (col.groupable) {
          @if (groupBy()?.field === menu().colField) {
            <button type="button" class="menu-item" role="menuitem" (click)="clearGrouping.emit()">
              <span class="menu-icon">📁</span> Clear Grouping
            </button>
          } @else {
            <button type="button" class="menu-item" role="menuitem" (click)="groupByColumn.emit(menu().colField)">
              <span class="menu-icon">🗂️</span> Group by {{ col.title }}
            </button>
          }
        }
      }
      @if (hasGrouping()) {
        <button type="button" class="menu-item" role="menuitem" (click)="expandAllGroups.emit()">
          <span class="menu-icon">↕️</span> Expand All Groups
        </button>
        <button type="button" class="menu-item" role="menuitem" (click)="collapseAllGroups.emit()">
          <span class="menu-icon">⋯</span> Collapse All Groups
        </button>
      }
      <div class="menu-divider"></div>
      <button type="button" class="menu-item" role="menuitem" (click)="togglePin.emit(menu().colField)">
        <span class="menu-icon">📌</span> {{ columnPinned() ? 'Unpin Column' : 'Pin Column Left' }}
      </button>
      <button type="button" class="menu-item" role="menuitem" (click)="hideColumn.emit(menu().colField)">
        <span class="menu-icon">👁️</span> Hide Column
      </button>
      <div class="menu-divider"></div>
      <button type="button" class="menu-item" role="menuitem" [disabled]="!hasFilters()" (click)="clearFilters.emit()">
        <span class="menu-icon">🧹</span> Clear All Filters
      </button>
      <div class="menu-divider"></div>
      <button type="button" class="menu-item" role="menuitem" (click)="exportJson.emit()">
        <span class="menu-icon">📄</span> Export to JSON
      </button>
      <button type="button" class="menu-item" role="menuitem" (click)="exportCsv.emit()">
        <span class="menu-icon">📊</span> Export to CSV
      </button>
      @if (hasRowSelection()) {
        <button type="button" class="menu-item" role="menuitem" (click)="exportSelectedCsv.emit()">
          <span class="menu-icon">✅</span> Export Selected CSV
        </button>
      }
      <button type="button" class="menu-item" role="menuitem" (click)="exportExcel.emit()">
        <span class="menu-icon">📈</span> Export to Excel
      </button>
      <button type="button" class="menu-item" role="menuitem" (click)="exportPdf.emit()">
        <span class="menu-icon">📕</span> Export to PDF
      </button>
    </div>
  `,
  styles: [
    `
      .grid-context-menu {
        position: fixed;
        width: 215px;
        background: var(--ngx-grid-bg, rgba(255, 255, 255, 0.96));
        backdrop-filter: blur(8px);
        border: 1px solid var(--ngx-grid-border, #e2e8f0);
        border-radius: 10px;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.12);
        z-index: 2000;
        padding: 6px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: 2px;
        font-family: inherit;
      }
      .menu-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        border: none;
        background: transparent;
        color: var(--ngx-grid-text, #0f172a);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        text-align: left;
        border-radius: 6px;
        font-family: inherit;
        width: 100%;
        box-sizing: border-box;
        outline: none;
      }
      .menu-item:hover:not(:disabled) {
        background: var(--ngx-grid-hover-bg, #f1f5f9);
        color: var(--ngx-btn-primary-bg, #4f46e5);
      }
      .menu-item:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      .menu-icon {
        font-size: 14px;
        width: 16px;
        text-align: center;
      }
      .menu-divider {
        height: 1px;
        background: var(--ngx-grid-border, #e2e8f0);
        margin: 4px 6px;
      }
    `,
  ],
})
export class GridContextMenuComponent<T = unknown> {
  readonly i18n = inject(NGX_CORE_I18N);
  readonly menu = input.required<GridContextMenuPayload<T>>();
  readonly hasCellSelection = input<boolean>(false);
  readonly hasRowSelection = input<boolean>(false);
  readonly enableRangeCharts = input<boolean>(false);
  readonly enableCellNotes = input<boolean>(false);
  readonly showDetailOptions = input<boolean>(false);
  readonly rowExpanded = input<boolean>(false);
  readonly columnDef = input<GridColumnDef<T> | null>(null);
  readonly groupBy = input<GridGroupState | null>(null);
  readonly hasGrouping = input<boolean>(false);
  readonly columnPinned = input<boolean>(false);
  readonly hasFilters = input<boolean>(false);

  readonly menuKeydown = output<KeyboardEvent>();
  readonly copy = output<void>();
  readonly chartRange = output<void>();
  readonly editNote = output<void>();
  readonly autoSizeAll = output<void>();
  readonly exportSelectedCsv = output<void>();
  readonly toggleDetail = output<T>();
  readonly expandAllDetails = output<void>();
  readonly collapseAllDetails = output<void>();
  readonly groupByColumn = output<string | null>();
  readonly clearGrouping = output<void>();
  readonly expandAllGroups = output<void>();
  readonly collapseAllGroups = output<void>();
  readonly togglePin = output<string | null>();
  readonly hideColumn = output<string | null>();
  readonly clearFilters = output<void>();
  readonly exportJson = output<void>();
  readonly exportCsv = output<void>();
  readonly exportExcel = output<void>();
  readonly exportPdf = output<void>();
}
