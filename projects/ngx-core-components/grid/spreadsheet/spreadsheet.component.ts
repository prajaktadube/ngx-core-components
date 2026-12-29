import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  type SpreadsheetCell,
  type SpreadsheetCellStyle,
  type SpreadsheetSheet,
  colIndexToLabel,
  computeRangeStats,
  evaluateSheetCell,
  expandCellRange,
  formatCellValue,
  makeCellKey,
  parseTsv,
  rangeToTsv,
  sheetToCsv,
  shiftFormulaRefs,
} from './spreadsheet-formula.util';

interface CellPos {
  col: number;
  row: number;
}

interface InternalClipboard {
  mode: 'copy' | 'cut';
  sheetId: string;
  minCol: number;
  maxCol: number;
  minRow: number;
  maxRow: number;
  cells: SpreadsheetCell[][];
}

@Component({
  selector: 'ngx-spreadsheet',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="ngx-ss"
      tabindex="0"
      (keydown)="onGridKeydown($event)"
      (copy)="onNativeCopy($event)"
      (cut)="onNativeCut($event)"
      (paste)="onNativePaste($event)"
      (click)="closeContextMenu()"
    >
      <!-- Formatting & Clipboard Toolbar -->
      <div class="ss-toolbar" role="toolbar" aria-label="Spreadsheet formatting toolbar">
        <div class="ss-tool-group">
          <button
            type="button"
            class="ss-tool-btn"
            title="Undo (Ctrl+Z)"
            [disabled]="undoStack().length === 0"
            (click)="undo()"
          >
            ↶
          </button>
          <button
            type="button"
            class="ss-tool-btn"
            title="Redo (Ctrl+Y)"
            [disabled]="redoStack().length === 0"
            (click)="redo()"
          >
            ↷
          </button>
        </div>

        <span class="ss-divider"></span>

        <div class="ss-tool-group">
          <button type="button" class="ss-tool-btn" title="Cut (Ctrl+X)" (click)="cutSelection()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="6" cy="6" r="3" />
              <circle cx="6" cy="18" r="3" />
              <path d="M20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12" />
            </svg>
          </button>
          <button type="button" class="ss-tool-btn" title="Copy (Ctrl+C)" (click)="copySelection()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="9" y="9" width="13" height="13" rx="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          </button>
          <button type="button" class="ss-tool-btn" title="Paste (Ctrl+V)" (click)="pasteFromClipboard()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <rect x="8" y="2" width="8" height="4" rx="1" />
            </svg>
          </button>
        </div>

        <span class="ss-divider"></span>

        <div class="ss-tool-group">
          <button
            type="button"
            class="ss-tool-btn"
            [class.active]="activeCellStyle().bold"
            title="Bold"
            (click)="toggleStyle('bold')"
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            class="ss-tool-btn"
            [class.active]="activeCellStyle().italic"
            title="Italic"
            (click)="toggleStyle('italic')"
          >
            <em>I</em>
          </button>
          <button
            type="button"
            class="ss-tool-btn"
            [class.active]="activeCellStyle().underline"
            title="Underline"
            (click)="toggleStyle('underline')"
          >
            <u>U</u>
          </button>
        </div>

        <span class="ss-divider"></span>

        <div class="ss-tool-group">
          <button
            type="button"
            class="ss-tool-btn"
            [class.active]="(activeCellStyle().align || 'left') === 'left'"
            title="Align Left"
            (click)="setStyle('align', 'left')"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M3 6h18M3 12h12M3 18h16" />
            </svg>
          </button>
          <button
            type="button"
            class="ss-tool-btn"
            [class.active]="activeCellStyle().align === 'center'"
            title="Align Center"
            (click)="setStyle('align', 'center')"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M3 6h18M6 12h12M4 18h16" />
            </svg>
          </button>
          <button
            type="button"
            class="ss-tool-btn"
            [class.active]="activeCellStyle().align === 'right'"
            title="Align Right"
            (click)="setStyle('align', 'right')"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M3 6h18M9 12h12M5 18h16" />
            </svg>
          </button>
        </div>

        <span class="ss-divider"></span>

        <select
          class="ss-select"
          aria-label="Number format"
          [value]="activeCellStyle().format || 'general'"
          (change)="setStyle('format', $any($event.target).value)"
        >
          <option value="general">General</option>
          <option value="currency">$ Currency</option>
          <option value="percent">% Percent</option>
          <option value="integer">1,234 Integer</option>
        </select>

        <label class="ss-color-chip" title="Fill Color">
          <span>BG</span>
          <input
            type="color"
            [value]="activeCellStyle().bg || '#ffffff'"
            (input)="setStyle('bg', $any($event.target).value)"
          />
        </label>
        <label class="ss-color-chip" title="Text Color">
          <span>A</span>
          <input
            type="color"
            [value]="activeCellStyle().color || '#0f172a'"
            (input)="setStyle('color', $any($event.target).value)"
          />
        </label>

        <span class="ss-divider"></span>

        <div class="ss-tool-group">
          <button
            type="button"
            class="ss-action-btn"
            [class.active]="showFindBar()"
            title="Find & Replace (Ctrl+F)"
            (click)="toggleFindBar()"
          >
            Find
          </button>
          <button type="button" class="ss-action-btn" (click)="addRow()">+ Row</button>
          <button type="button" class="ss-action-btn" (click)="addColumn()">+ Col</button>
          <button type="button" class="ss-action-btn" (click)="clearFormatting()">Clear Fmt</button>
          <button type="button" class="ss-action-btn" (click)="exportCsv()">CSV</button>
          <button type="button" class="ss-action-btn" (click)="exportJson()">JSON</button>
          <button type="button" class="ss-action-btn" (click)="printSheet()">Print</button>
        </div>
      </div>

      <!-- Find & Replace Bar -->
      @if (showFindBar()) {
        <div class="ss-find-bar" role="search" aria-label="Find and replace">
          <input
            type="text"
            class="ss-find-input"
            placeholder="Find..."
            [value]="findQuery()"
            (input)="findQuery.set($any($event.target).value); findIndex.set(0)"
            (keydown.enter)="jumpToMatch(1)"
            (keydown.escape)="showFindBar.set(false)"
          />
          <input
            type="text"
            class="ss-find-input"
            placeholder="Replace with..."
            [value]="replaceText()"
            (input)="replaceText.set($any($event.target).value)"
          />
          <span class="ss-find-count">
            {{ findMatches().length > 0 ? findIndex() + 1 + '/' + findMatches().length : '0 matches' }}
          </span>
          <button type="button" class="ss-action-btn" [disabled]="findMatches().length === 0" (click)="jumpToMatch(-1)">
            ↑
          </button>
          <button type="button" class="ss-action-btn" [disabled]="findMatches().length === 0" (click)="jumpToMatch(1)">
            ↓
          </button>
          <button
            type="button"
            class="ss-action-btn"
            [disabled]="findMatches().length === 0"
            (click)="replaceCurrent()"
          >
            Replace
          </button>
          <button type="button" class="ss-action-btn" [disabled]="findMatches().length === 0" (click)="replaceAll()">
            All
          </button>
          <button type="button" class="ss-tool-btn" aria-label="Close find bar" (click)="showFindBar.set(false)">
            ×
          </button>
        </div>
      }

      <!-- Formula Bar -->
      <div class="ss-formula-bar">
        <span class="ss-ref-badge">{{ selectionLabel() }}</span>
        <span class="ss-fx-label">fx</span>
        <input
          type="text"
          class="ss-formula-input"
          aria-label="Formula bar"
          [value]="formulaBarValue()"
          placeholder="Type value or formula (e.g. =SUM(B2:B5))"
          (input)="onFormulaInput($any($event.target).value)"
          (keydown.enter)="commitFormulaBar()"
          (keydown.escape)="cancelEdit()"
        />
        @if (statusToast()) {
          <span class="ss-toast">{{ statusToast() }}</span>
        }
      </div>

      <!-- Grid Viewport -->
      <div class="ss-viewport" [style.height.px]="height()">
        <table class="ss-table" role="grid" [style.width.px]="totalTableWidth()">
          <thead>
            <tr>
              <th class="ss-corner" (click)="selectAllCells()" title="Select all (Ctrl+A)">◢</th>
              @for (c of colIndices(); track c) {
                <th
                  class="ss-col-head"
                  [class.active]="isColInRange(c)"
                  [style.width.px]="getColWidth(c)"
                  [style.min-width.px]="getColWidth(c)"
                  (click)="selectColumn(c)"
                >
                  <span>{{ colLabel(c) }}</span>
                  <span
                    class="ss-col-resizer"
                    role="separator"
                    aria-orientation="vertical"
                    tabindex="-1"
                    title="Drag to resize column"
                    (mousedown)="startColResize(c, $event)"
                    (click)="$event.stopPropagation()"
                    (keydown.enter)="$event.stopPropagation()"
                  ></span>
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (r of rowIndices(); track r) {
              <tr>
                <th class="ss-row-head" [class.active]="isRowInRange(r)" (click)="selectRow(r)">{{ r + 1 }}</th>
                @for (c of colIndices(); track c) {
                  <td
                    class="ss-cell"
                    [attr.data-cell]="c + '-' + r"
                    [class.active]="activeCell().col === c && activeCell().row === r"
                    [class.in-range]="isCellInRange(c, r)"
                    [class.fill-target]="isCellInFillPreview(c, r)"
                    [class.copied-top]="isCopiedEdge(c, r, 'top')"
                    [class.copied-bottom]="isCopiedEdge(c, r, 'bottom')"
                    [class.copied-left]="isCopiedEdge(c, r, 'left')"
                    [class.copied-right]="isCopiedEdge(c, r, 'right')"
                    [class.find-hit]="isFindMatch(c, r)"
                    [class.error]="isErrorCell(c, r)"
                    [style.font-weight]="getCellStyle(c, r)?.bold ? '700' : null"
                    [style.font-style]="getCellStyle(c, r)?.italic ? 'italic' : null"
                    [style.text-decoration]="getCellStyle(c, r)?.underline ? 'underline' : null"
                    [style.text-align]="getCellAlign(c, r)"
                    [style.color]="getCellStyle(c, r)?.color || null"
                    [style.background-color]="getCellStyle(c, r)?.bg || null"
                    (mousedown)="onCellMouseDown(c, r, $event)"
                    (mouseenter)="onCellMouseEnter(c, r)"
                    (dblclick)="startEdit(c, r)"
                    (contextmenu)="onCellContextMenu(c, r, $event)"
                  >
                    @if (editingCell()?.col === c && editingCell()?.row === r) {
                      <input
                        class="ss-cell-editor"
                        type="text"
                        [value]="editBuffer()"
                        (input)="
                          editBuffer.set($any($event.target).value); formulaBarValue.set($any($event.target).value)
                        "
                        (keydown.enter)="commitCellEdit(1, 0); $event.stopPropagation()"
                        (keydown.tab)="
                          commitCellEdit(0, $any($event).shiftKey ? -1 : 1);
                          $event.preventDefault();
                          $event.stopPropagation()
                        "
                        (keydown.escape)="cancelEdit(); $event.stopPropagation()"
                        (blur)="commitCellEdit(0, 0)"
                      />
                    } @else {
                      <span class="ss-cell-text">{{ getDisplayValue(c, r) }}</span>
                    }
                    @if (isFillCorner(c, r) && !editingCell()) {
                      <span class="ss-fill-handle" title="Drag to auto-fill" (mousedown)="startFillDrag($event)"></span>
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>

      <!-- Right-Click Context Menu -->
      @if (contextMenu(); as menu) {
        <div
          class="ss-context-menu"
          role="menu"
          tabindex="-1"
          [style.left.px]="menu.x"
          [style.top.px]="menu.y"
          (click)="$event.stopPropagation()"
          (keydown.escape)="closeContextMenu()"
        >
          <button type="button" (click)="cutSelection(); closeContextMenu()">Cut <span>Ctrl+X</span></button>
          <button type="button" (click)="copySelection(); closeContextMenu()">Copy <span>Ctrl+C</span></button>
          <button type="button" (click)="pasteFromClipboard(); closeContextMenu()">Paste <span>Ctrl+V</span></button>
          <hr />
          <button type="button" (click)="clearSelectionContents(); closeContextMenu()">Clear Contents</button>
          <button type="button" (click)="clearFormatting(); closeContextMenu()">Clear Formatting</button>
          <hr />
          <button type="button" (click)="insertRowAt(menu.row); closeContextMenu()">Insert Row Above</button>
          <button type="button" (click)="deleteRowAt(menu.row); closeContextMenu()">Delete Row</button>
          <button type="button" (click)="insertColAt(menu.col); closeContextMenu()">Insert Column Left</button>
          <button type="button" (click)="deleteColAt(menu.col); closeContextMenu()">Delete Column</button>
        </div>
      }

      <!-- Bottom Sheet Tabs & Live Range Stats -->
      <div class="ss-footer">
        <div class="ss-sheet-tabs" role="tablist" aria-label="Workbook sheets">
          @for (sheet of workSheets(); track sheet.id) {
            <div class="ss-sheet-tab-wrap" [class.active]="sheet.id === activeSheetId()">
              @if (renamingSheetId() === sheet.id) {
                <input
                  class="ss-sheet-rename"
                  type="text"
                  [value]="renameBuffer()"
                  (input)="renameBuffer.set($any($event.target).value)"
                  (keydown.enter)="commitSheetRename()"
                  (keydown.escape)="renamingSheetId.set(null)"
                  (blur)="commitSheetRename()"
                />
              } @else {
                <button
                  type="button"
                  role="tab"
                  class="ss-sheet-tab"
                  [attr.aria-selected]="sheet.id === activeSheetId()"
                  title="Double-click to rename"
                  (click)="selectSheet(sheet.id)"
                  (dblclick)="startSheetRename(sheet)"
                >
                  {{ sheet.name }}
                </button>
              }
              @if (workSheets().length > 1) {
                <button
                  type="button"
                  class="ss-sheet-del"
                  [attr.aria-label]="'Remove ' + sheet.name"
                  (click)="removeSheet(sheet.id, $event)"
                >
                  ×
                </button>
              }
            </div>
          }
          <button type="button" class="ss-add-sheet" title="Add sheet" (click)="addSheet()">+</button>
        </div>

        <div class="ss-stats">
          @if (rangeStats().count > 0) {
            <span
              >Count: <strong>{{ rangeStats().count }}</strong></span
            >
            @if (rangeStats().numericCount > 0) {
              <span
                >Sum: <strong>{{ formatStat(rangeStats().sum) }}</strong></span
              >
              <span
                >Avg: <strong>{{ formatStat(rangeStats().avg) }}</strong></span
              >
              <span
                >Min: <strong>{{ formatStat(rangeStats().min) }}</strong></span
              >
              <span
                >Max: <strong>{{ formatStat(rangeStats().max) }}</strong></span
              >
            }
          } @else {
            <span>Ready</span>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        min-width: 0;
        font-family: var(--ngx-font-family, inherit);
      }
      .ngx-ss {
        min-width: 0;
        width: 100%;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 12px;
        background: var(--ngx-color-surface, #ffffff);
        overflow: hidden;
        color: var(--ngx-color-text, #0f172a);
        display: flex;
        flex-direction: column;
        outline: none;
      }
      .ss-toolbar,
      .ss-find-bar {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 5px;
        padding: 7px 10px;
        background: var(--ngx-color-surface-alt, #f8fafc);
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
      }
      .ss-find-bar {
        background: var(--ngx-color-surface, #ffffff);
      }
      .ss-find-input {
        height: 28px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 6px;
        padding: 0 8px;
        font-size: 12px;
        min-width: 150px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
      }
      .ss-find-count {
        font-size: 11px;
        font-weight: 600;
        color: var(--ngx-color-text-secondary, #64748b);
        padding-inline: 4px;
      }
      .ss-tool-group {
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }
      .ss-divider {
        width: 1px;
        height: 20px;
        background: var(--ngx-color-border, #cbd5e1);
        margin-inline: 2px;
      }
      .ss-tool-btn,
      .ss-action-btn {
        height: 28px;
        min-width: 28px;
        padding: 0 7px;
        border: 1px solid transparent;
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-color-text, #334155);
        font-size: 12px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        font-family: inherit;
      }
      .ss-action-btn {
        border-color: var(--ngx-color-border, #cbd5e1);
        background: var(--ngx-color-surface, #ffffff);
        font-weight: 600;
      }
      .ss-tool-btn:hover:not(:disabled),
      .ss-action-btn:hover:not(:disabled) {
        background: var(--ngx-color-surface, #ffffff);
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .ss-tool-btn.active,
      .ss-action-btn.active {
        background: var(--ngx-color-primary-light, #e0e7ff);
        color: var(--ngx-color-primary, #4f46e5);
        border-color: var(--ngx-color-primary, #4f46e5);
      }
      .ss-tool-btn:disabled,
      .ss-action-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      .ss-select {
        height: 28px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 6px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
        font-size: 12px;
        padding: 0 6px;
      }
      .ss-color-chip {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        height: 28px;
        padding: 0 6px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 6px;
        background: var(--ngx-color-surface, #ffffff);
        font-size: 10px;
        font-weight: 700;
        cursor: pointer;
      }
      .ss-color-chip input {
        width: 16px;
        height: 16px;
        border: none;
        padding: 0;
        background: none;
        cursor: pointer;
      }
      .ss-formula-bar {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
        background: var(--ngx-color-surface, #ffffff);
      }
      .ss-ref-badge {
        min-width: 72px;
        text-align: center;
        padding: 3px 8px;
        border-radius: 5px;
        background: var(--ngx-color-surface-alt, #f1f5f9);
        font-size: 12px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: var(--ngx-color-text, #334155);
      }
      .ss-fx-label {
        font-style: italic;
        font-weight: 700;
        font-size: 13px;
        color: var(--ngx-color-primary, #4f46e5);
      }
      .ss-formula-input {
        flex: 1;
        height: 28px;
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 6px;
        padding: 0 10px;
        font-size: 12.5px;
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        color: var(--ngx-color-text, #0f172a);
        background: var(--ngx-color-surface, #ffffff);
        outline: none;
      }
      .ss-formula-input:focus {
        border-color: var(--ngx-color-primary, #4f46e5);
      }
      .ss-toast {
        font-size: 11px;
        font-weight: 700;
        color: var(--ngx-color-primary, #4f46e5);
        background: var(--ngx-color-primary-light, #eef2ff);
        border-radius: 999px;
        padding: 3px 10px;
        white-space: nowrap;
      }
      .ss-viewport {
        overflow: auto;
        width: 100%;
        min-width: 0;
        min-height: 0;
        position: relative;
        user-select: none;
        scrollbar-gutter: stable;
      }
      .ss-table {
        border-collapse: collapse;
        table-layout: fixed;
      }
      .ss-corner,
      .ss-col-head,
      .ss-row-head {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-color-text-secondary, #475569);
        font-size: 11px;
        font-weight: 700;
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        text-align: center;
        cursor: pointer;
      }
      .ss-corner {
        position: sticky;
        top: 0;
        left: 0;
        z-index: 4;
        width: 44px;
        min-width: 44px;
        font-size: 9px;
      }
      .ss-col-head {
        position: sticky;
        top: 0;
        z-index: 3;
        height: 26px;
        user-select: none;
      }
      .ss-col-resizer {
        position: absolute;
        top: 0;
        right: -2px;
        width: 5px;
        height: 100%;
        cursor: col-resize;
        z-index: 5;
      }
      .ss-col-resizer:hover {
        background: var(--ngx-color-primary, #4f46e5);
      }
      .ss-row-head {
        position: sticky;
        left: 0;
        z-index: 2;
        width: 44px;
        min-width: 44px;
        height: 28px;
      }
      .ss-col-head.active,
      .ss-row-head.active {
        background: var(--ngx-color-primary-light, #e0e7ff);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .ss-cell {
        height: 28px;
        padding: 0 7px;
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        font-size: 12.5px;
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        cursor: cell;
        position: relative;
        box-sizing: border-box;
      }
      .ss-cell.in-range {
        background-color: rgba(79, 70, 229, 0.08);
      }
      .ss-cell.fill-target {
        background-color: rgba(16, 185, 129, 0.14);
        border-style: dashed;
        border-color: #10b981;
      }
      .ss-cell.find-hit {
        box-shadow: inset 0 0 0 2px #f59e0b;
      }
      .ss-cell.copied-top {
        border-top: 2px dashed var(--ngx-color-primary, #4f46e5) !important;
      }
      .ss-cell.copied-bottom {
        border-bottom: 2px dashed var(--ngx-color-primary, #4f46e5) !important;
      }
      .ss-cell.copied-left {
        border-left: 2px dashed var(--ngx-color-primary, #4f46e5) !important;
      }
      .ss-cell.copied-right {
        border-right: 2px dashed var(--ngx-color-primary, #4f46e5) !important;
      }
      .ss-cell.active {
        outline: 2px solid var(--ngx-color-primary, #4f46e5);
        outline-offset: -2px;
        z-index: 1;
        overflow: visible;
      }
      .ss-cell.error {
        color: #dc2626 !important;
        font-weight: 600;
      }
      .ss-fill-handle {
        position: absolute;
        right: -4px;
        bottom: -4px;
        width: 8px;
        height: 8px;
        background: var(--ngx-color-primary, #4f46e5);
        border: 1px solid #ffffff;
        cursor: crosshair;
        z-index: 6;
      }
      .ss-cell-editor {
        width: 100%;
        height: 100%;
        border: none;
        outline: none;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
        font-size: 12.5px;
        font-family: inherit;
        padding: 0;
        box-sizing: border-box;
      }
      .ss-context-menu {
        position: fixed;
        z-index: 2200;
        min-width: 196px;
        background: var(--ngx-color-surface, #ffffff);
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 10px;
        box-shadow: 0 12px 28px rgba(15, 23, 42, 0.16);
        padding: 6px;
        display: flex;
        flex-direction: column;
      }
      .ss-context-menu button {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border: none;
        background: transparent;
        color: var(--ngx-color-text, #0f172a);
        font-size: 12.5px;
        padding: 7px 10px;
        border-radius: 6px;
        cursor: pointer;
        text-align: start;
        font-family: inherit;
      }
      .ss-context-menu button span {
        font-size: 10.5px;
        color: var(--ngx-color-text-secondary, #94a3b8);
      }
      .ss-context-menu button:hover {
        background: var(--ngx-color-primary-light, #eef2ff);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .ss-context-menu hr {
        border: none;
        border-top: 1px solid var(--ngx-color-border, #e2e8f0);
        margin: 4px 0;
      }
      .ss-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 6px 10px;
        border-top: 1px solid var(--ngx-color-border, #e2e8f0);
        background: var(--ngx-color-surface-alt, #f8fafc);
      }
      .ss-sheet-tabs {
        display: flex;
        align-items: center;
        gap: 4px;
        overflow-x: auto;
      }
      .ss-sheet-tab-wrap {
        display: inline-flex;
        align-items: center;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 6px;
        background: var(--ngx-color-surface, #ffffff);
        overflow: hidden;
      }
      .ss-sheet-tab-wrap.active {
        border-color: var(--ngx-color-primary, #4f46e5);
        background: var(--ngx-color-primary-light, #eef2ff);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .ss-sheet-tab {
        border: none;
        background: transparent;
        color: inherit;
        font-size: 12px;
        font-weight: 600;
        padding: 4px 10px;
        cursor: pointer;
        font-family: inherit;
      }
      .ss-sheet-rename {
        width: 96px;
        border: none;
        outline: none;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
        font-size: 12px;
        padding: 4px 6px;
      }
      .ss-sheet-del {
        border: none;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
        cursor: pointer;
        padding: 0 6px 0 0;
        font-size: 14px;
      }
      .ss-add-sheet {
        width: 26px;
        height: 26px;
        border: 1px dashed var(--ngx-color-border, #94a3b8);
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-color-text-secondary, #475569);
        font-size: 15px;
        cursor: pointer;
      }
      .ss-stats {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        font-size: 11.5px;
        color: var(--ngx-color-text-secondary, #475569);
        font-variant-numeric: tabular-nums;
      }
    `,
  ],
})
export class SpreadsheetComponent {
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  sheets = input<SpreadsheetSheet[]>([{ id: 'sheet-1', name: 'Sheet1', rows: 20, cols: 10, cells: {} }]);
  height = input(440);

  workbookChange = output<SpreadsheetSheet[]>();
  csvExport = output<string>();

  workSheets = signal<SpreadsheetSheet[]>([]);
  activeSheetId = signal('');
  activeCell = signal<CellPos>({ col: 0, row: 0 });
  rangeEnd = signal<CellPos>({ col: 0, row: 0 });
  private isDraggingRange = signal(false);
  private fillTarget = signal<CellPos | null>(null);
  private isDraggingFill = signal(false);
  editingCell = signal<CellPos | null>(null);
  editBuffer = signal('');
  formulaBarValue = signal('');

  clipboard = signal<InternalClipboard | null>(null);
  contextMenu = signal<{ x: number; y: number; col: number; row: number } | null>(null);
  statusToast = signal('');

  showFindBar = signal(false);
  findQuery = signal('');
  replaceText = signal('');
  findIndex = signal(0);

  renamingSheetId = signal<string | null>(null);
  renameBuffer = signal('');

  undoStack = signal<SpreadsheetSheet[][]>([]);
  redoStack = signal<SpreadsheetSheet[][]>([]);

  constructor() {
    effect(() => {
      const incoming = this.sheets();
      if (incoming.length > 0 && this.workSheets().length === 0) {
        const cloned = this.cloneSheets(incoming);
        this.workSheets.set(cloned);
        this.activeSheetId.set(cloned[0].id);
        this.syncFormulaBar();
      }
    });
  }

  activeSheet = computed<SpreadsheetSheet>(() => {
    const list = this.workSheets();
    return (
      list.find(s => s.id === this.activeSheetId()) ??
      list[0] ?? { id: 'sheet-1', name: 'Sheet1', rows: 15, cols: 8, cells: {} }
    );
  });

  rowIndices = computed(() => Array.from({ length: this.activeSheet().rows }, (_, i) => i));
  colIndices = computed(() => Array.from({ length: this.activeSheet().cols }, (_, i) => i));

  rangeBounds = computed(() => {
    const a = this.activeCell();
    const b = this.rangeEnd();
    return {
      minCol: Math.min(a.col, b.col),
      maxCol: Math.max(a.col, b.col),
      minRow: Math.min(a.row, b.row),
      maxRow: Math.max(a.row, b.row),
    };
  });

  selectedRangeKeys = computed(() => {
    const b = this.rangeBounds();
    return expandCellRange(makeCellKey(b.minCol, b.minRow), makeCellKey(b.maxCol, b.maxRow));
  });

  selectionLabel = computed(() => {
    const a = this.activeCell();
    const b = this.rangeEnd();
    const k1 = makeCellKey(a.col, a.row);
    const k2 = makeCellKey(b.col, b.row);
    return k1 === k2 ? k1 : `${k1}:${k2}`;
  });

  activeCellStyle = computed<SpreadsheetCellStyle>(() => {
    const key = makeCellKey(this.activeCell().col, this.activeCell().row);
    return this.activeSheet().cells[key]?.style ?? {};
  });

  rangeStats = computed(() => computeRangeStats(this.selectedRangeKeys(), this.activeSheet().cells));

  findMatches = computed<CellPos[]>(() => {
    const q = this.findQuery().trim().toLowerCase();
    if (!q) return [];
    const sheet = this.activeSheet();
    const hits: CellPos[] = [];
    for (let r = 0; r < sheet.rows; r++) {
      for (let c = 0; c < sheet.cols; c++) {
        const key = makeCellKey(c, r);
        const raw = sheet.cells[key]?.raw ?? '';
        const disp = this.getDisplayValue(c, r);
        if (raw.toLowerCase().includes(q) || disp.toLowerCase().includes(q)) {
          hits.push({ col: c, row: r });
        }
      }
    }
    return hits;
  });

  colLabel = (c: number) => colIndexToLabel(c);
  getColWidth = (c: number) => this.activeSheet().colWidths?.[c] ?? 108;
  totalTableWidth = computed(() => {
    const sheet = this.activeSheet();
    let total = 44; // sticky row header
    for (let c = 0; c < sheet.cols; c++) {
      total += this.getColWidth(c);
    }
    return total;
  });

  private evaluatedMap = computed(() => {
    const cells = this.activeSheet().cells;
    const cache = new Map<string, number | string>();
    for (const key of Object.keys(cells)) {
      evaluateSheetCell(key, cells, new Set(), cache);
    }
    return cache;
  });

  @HostListener('document:click')
  onGlobalClick(): void {
    this.closeContextMenu();
  }

  getDisplayValue(col: number, row: number): string {
    const key = makeCellKey(col, row);
    const cell = this.activeSheet().cells[key];
    if (!cell || cell.raw === '') return '';
    const val = this.evaluatedMap().get(key) ?? '';
    return formatCellValue(val, cell.style?.format);
  }

  isErrorCell(col: number, row: number): boolean {
    const val = this.evaluatedMap().get(makeCellKey(col, row));
    return typeof val === 'string' && val.startsWith('#');
  }

  getCellStyle(col: number, row: number): SpreadsheetCellStyle | undefined {
    return this.activeSheet().cells[makeCellKey(col, row)]?.style;
  }

  getCellAlign(col: number, row: number): string {
    const style = this.getCellStyle(col, row);
    if (style?.align) return style.align;
    const val = this.evaluatedMap().get(makeCellKey(col, row));
    return typeof val === 'number' ? 'right' : 'left';
  }

  isCellInRange(col: number, row: number): boolean {
    const b = this.rangeBounds();
    return col >= b.minCol && col <= b.maxCol && row >= b.minRow && row <= b.maxRow;
  }

  isFillCorner(col: number, row: number): boolean {
    const b = this.rangeBounds();
    return col === b.maxCol && row === b.maxRow;
  }

  isCellInFillPreview(col: number, row: number): boolean {
    const target = this.fillTarget();
    if (!this.isDraggingFill() || !target) return false;
    const b = this.rangeBounds();
    return (
      col >= Math.min(b.minCol, target.col) &&
      col <= Math.max(b.maxCol, target.col) &&
      row >= Math.min(b.minRow, target.row) &&
      row <= Math.max(b.maxRow, target.row) &&
      !this.isCellInRange(col, row)
    );
  }

  isCopiedEdge(col: number, row: number, edge: 'top' | 'bottom' | 'left' | 'right'): boolean {
    const clip = this.clipboard();
    if (!clip || clip.sheetId !== this.activeSheetId()) return false;
    const inside = col >= clip.minCol && col <= clip.maxCol && row >= clip.minRow && row <= clip.maxRow;
    if (!inside) return false;
    if (edge === 'top') return row === clip.minRow;
    if (edge === 'bottom') return row === clip.maxRow;
    if (edge === 'left') return col === clip.minCol;
    return col === clip.maxCol;
  }

  isFindMatch(col: number, row: number): boolean {
    return this.findMatches().some(m => m.col === col && m.row === row);
  }

  isColInRange(col: number): boolean {
    const b = this.rangeBounds();
    return col >= b.minCol && col <= b.maxCol;
  }

  isRowInRange(row: number): boolean {
    const b = this.rangeBounds();
    return row >= b.minRow && row <= b.maxRow;
  }

  // ── Clipboard: Copy / Cut / Paste ──────────────────────────────────────────

  copySelection(): void {
    this.storeInternalClipboard('copy');
    const b = this.rangeBounds();
    const tsv = rangeToTsv(b.minCol, b.maxCol, b.minRow, b.maxRow, this.activeSheet());
    void this.writeSystemClipboard(tsv);
    this.flashToast(`Copied ${this.selectionLabel()}`);
  }

  cutSelection(): void {
    this.storeInternalClipboard('cut');
    const b = this.rangeBounds();
    const tsv = rangeToTsv(b.minCol, b.maxCol, b.minRow, b.maxRow, this.activeSheet());
    void this.writeSystemClipboard(tsv);
    this.flashToast(`Cut ${this.selectionLabel()}`);
  }

  async pasteFromClipboard(): Promise<void> {
    const clip = this.clipboard();
    if (clip) {
      this.applyInternalPaste(clip);
      return;
    }
    try {
      const text = await navigator.clipboard?.readText?.();
      if (text) this.applyTsvPaste(text);
    } catch {
      this.flashToast('Use Ctrl+V to paste external text');
    }
  }

  onNativeCopy(event: ClipboardEvent): void {
    if (this.editingCell() || (event.target as HTMLElement)?.tagName === 'INPUT') return;
    event.preventDefault();
    this.storeInternalClipboard('copy');
    const b = this.rangeBounds();
    const tsv = rangeToTsv(b.minCol, b.maxCol, b.minRow, b.maxRow, this.activeSheet());
    event.clipboardData?.setData('text/plain', tsv);
    this.flashToast(`Copied ${this.selectionLabel()}`);
  }

  onNativeCut(event: ClipboardEvent): void {
    if (this.editingCell() || (event.target as HTMLElement)?.tagName === 'INPUT') return;
    event.preventDefault();
    this.storeInternalClipboard('cut');
    const b = this.rangeBounds();
    const tsv = rangeToTsv(b.minCol, b.maxCol, b.minRow, b.maxRow, this.activeSheet());
    event.clipboardData?.setData('text/plain', tsv);
    this.flashToast(`Cut ${this.selectionLabel()}`);
  }

  onNativePaste(event: ClipboardEvent): void {
    if (this.editingCell() || (event.target as HTMLElement)?.tagName === 'INPUT') return;
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    const clip = this.clipboard();
    if (clip && (!text || text === this.clipboardToTsv(clip))) {
      this.applyInternalPaste(clip);
      return;
    }
    if (text) {
      this.applyTsvPaste(text);
    } else if (clip) {
      this.applyInternalPaste(clip);
    }
  }

  applyInternalPaste(clip: InternalClipboard): void {
    const dest = this.activeCell();
    const dCol = dest.col - clip.minCol;
    const dRow = dest.row - clip.minRow;
    const height = clip.cells.length;
    const width = clip.cells[0]?.length ?? 0;
    const neededCols = Math.min(100, dest.col + width);
    const neededRows = Math.min(500, dest.row + height);

    this.mutateActiveSheet(sheet => {
      const cols = Math.max(sheet.cols, neededCols);
      const rows = Math.max(sheet.rows, neededRows);
      const cells = { ...sheet.cells };
      if (clip.mode === 'cut' && clip.sheetId === sheet.id) {
        for (let r = clip.minRow; r <= clip.maxRow; r++) {
          for (let c = clip.minCol; c <= clip.maxCol; c++) {
            delete cells[makeCellKey(c, r)];
          }
        }
      }
      for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
          const targetCol = dest.col + c;
          const targetRow = dest.row + r;
          if (targetCol >= cols || targetRow >= rows) continue;
          const src = clip.cells[r][c];
          const shiftedRaw = src.raw.trim().startsWith('=') ? shiftFormulaRefs(src.raw, dCol, dRow) : src.raw;
          const key = makeCellKey(targetCol, targetRow);
          if (!shiftedRaw && !src.style) delete cells[key];
          else cells[key] = { raw: shiftedRaw, style: src.style ? { ...src.style } : undefined };
        }
      }
      return { ...sheet, cols, rows, cells };
    });

    const endCol = Math.min(this.activeSheet().cols - 1, dest.col + Math.max(0, width - 1));
    const endRow = Math.min(this.activeSheet().rows - 1, dest.row + Math.max(0, height - 1));
    this.rangeEnd.set({ col: endCol, row: endRow });
    if (clip.mode === 'cut') this.clipboard.set(null);
    this.syncFormulaBar();
    this.scrollCellIntoView(endCol, endRow);
    this.flashToast(`Pasted ${width}×${height}`);
  }

  applyTsvPaste(tsv: string): void {
    const matrix = parseTsv(tsv);
    const dest = this.activeCell();
    const width = matrix.reduce((m, r) => Math.max(m, r.length), 0);
    const height = matrix.length;
    const neededCols = Math.min(100, dest.col + width);
    const neededRows = Math.min(500, dest.row + height);

    this.mutateActiveSheet(sheet => {
      const cols = Math.max(sheet.cols, neededCols);
      const rows = Math.max(sheet.rows, neededRows);
      const cells = { ...sheet.cells };
      matrix.forEach((rowVals, rOff) => {
        rowVals.forEach((val, cOff) => {
          const tc = dest.col + cOff;
          const tr = dest.row + rOff;
          if (tc >= cols || tr >= rows) return;
          const key = makeCellKey(tc, tr);
          if (!val) delete cells[key];
          else cells[key] = { ...cells[key], raw: val };
        });
      });
      return { ...sheet, cols, rows, cells };
    });
    const endCol = Math.min(this.activeSheet().cols - 1, dest.col + Math.max(0, width - 1));
    const endRow = Math.min(this.activeSheet().rows - 1, dest.row + Math.max(0, height - 1));
    this.rangeEnd.set({ col: endCol, row: endRow });
    this.syncFormulaBar();
    this.scrollCellIntoView(endCol, endRow);
    this.flashToast(`Pasted ${width}×${height}`);
  }

  // ── Fill Handle ────────────────────────────────────────────────────────────

  startFillDrag(event: MouseEvent): void {
    event.stopPropagation();
    event.preventDefault();
    this.isDraggingFill.set(true);
    this.fillTarget.set(this.rangeEnd());
    const finish = () => {
      this.commitFillDrag();
      this.isDraggingFill.set(false);
      this.fillTarget.set(null);
      window.removeEventListener('mouseup', finish);
    };
    window.addEventListener('mouseup', finish);
  }

  private commitFillDrag(): void {
    const target = this.fillTarget();
    if (!target) return;
    const b = this.rangeBounds();
    const minRow = Math.min(b.minRow, target.row);
    const maxRow = Math.max(b.maxRow, target.row);
    const minCol = Math.min(b.minCol, target.col);
    const maxCol = Math.max(b.maxCol, target.col);
    if (minRow === b.minRow && maxRow === b.maxRow && minCol === b.minCol && maxCol === b.maxCol) return;

    this.mutateActiveSheet(sheet => {
      const cells = { ...sheet.cells };
      const srcH = b.maxRow - b.minRow + 1;
      const srcW = b.maxCol - b.minCol + 1;
      for (let r = minRow; r <= maxRow; r++) {
        for (let c = minCol; c <= maxCol; c++) {
          if (r >= b.minRow && r <= b.maxRow && c >= b.minCol && c <= b.maxCol) continue;
          const sr = b.minRow + ((((r - b.minRow) % srcH) + srcH) % srcH);
          const sc = b.minCol + ((((c - b.minCol) % srcW) + srcW) % srcW);
          const srcCell = sheet.cells[makeCellKey(sc, sr)];
          if (!srcCell) continue;
          const dRow = r - sr;
          const dCol = c - sc;
          let nextRaw = srcCell.raw;
          if (nextRaw.trim().startsWith('=')) {
            nextRaw = shiftFormulaRefs(nextRaw, dCol, dRow);
          } else if (srcH === 1 && dCol === 0 && /^-?\d+$/.test(nextRaw.trim())) {
            nextRaw = String(Number(nextRaw) + dRow);
          }
          cells[makeCellKey(c, r)] = { raw: nextRaw, style: srcCell.style ? { ...srcCell.style } : undefined };
        }
      }
      return { ...sheet, cells };
    });
    this.activeCell.set({ col: minCol, row: minRow });
    this.rangeEnd.set({ col: maxCol, row: maxRow });
    this.flashToast('Auto-filled');
  }

  // ── Column Resize ──────────────────────────────────────────────────────────

  startColResize(col: number, event: MouseEvent): void {
    event.stopPropagation();
    event.preventDefault();
    const startX = event.clientX;
    const startW = this.getColWidth(col);
    const onMove = (e: MouseEvent) => {
      const nextW = Math.max(56, Math.min(480, startW + (e.clientX - startX)));
      const id = this.activeSheet().id;
      this.workSheets.update(list =>
        list.map(s => (s.id === id ? { ...s, colWidths: { ...s.colWidths, [col]: nextW } } : s))
      );
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  // ── Selection, Context Menu & Editing ──────────────────────────────────────

  selectAllCells(): void {
    const s = this.activeSheet();
    this.activeCell.set({ col: 0, row: 0 });
    this.rangeEnd.set({ col: s.cols - 1, row: s.rows - 1 });
  }

  selectColumn(col: number): void {
    this.activeCell.set({ col, row: 0 });
    this.rangeEnd.set({ col, row: this.activeSheet().rows - 1 });
    this.syncFormulaBar();
  }

  selectRow(row: number): void {
    this.activeCell.set({ col: 0, row });
    this.rangeEnd.set({ col: this.activeSheet().cols - 1, row });
    this.syncFormulaBar();
  }

  onCellMouseDown(col: number, row: number, event: MouseEvent): void {
    if (event.button === 2) return;
    this.closeContextMenu();
    if (event.shiftKey) {
      this.rangeEnd.set({ col, row });
      return;
    }
    this.activeCell.set({ col, row });
    this.rangeEnd.set({ col, row });
    this.isDraggingRange.set(true);
    this.syncFormulaBar();
    const stopDrag = () => {
      this.isDraggingRange.set(false);
      window.removeEventListener('mouseup', stopDrag);
    };
    window.addEventListener('mouseup', stopDrag);
  }

  onCellMouseEnter(col: number, row: number): void {
    if (this.isDraggingFill()) {
      this.fillTarget.set({ col, row });
      return;
    }
    if (this.isDraggingRange()) {
      this.rangeEnd.set({ col, row });
    }
  }

  onCellContextMenu(col: number, row: number, event: MouseEvent): void {
    event.preventDefault();
    if (!this.isCellInRange(col, row)) {
      this.activeCell.set({ col, row });
      this.rangeEnd.set({ col, row });
      this.syncFormulaBar();
    }
    this.contextMenu.set({ x: event.clientX, y: event.clientY, col, row });
  }

  closeContextMenu(): void {
    if (this.contextMenu()) this.contextMenu.set(null);
  }

  startEdit(col: number, row: number, seed?: string): void {
    const key = makeCellKey(col, row);
    this.editingCell.set({ col, row });
    this.editBuffer.set(seed ?? this.activeSheet().cells[key]?.raw ?? '');
    this.formulaBarValue.set(this.editBuffer());
    setTimeout(() => {
      const el = this.hostEl.nativeElement.querySelector('.ss-cell-editor') as HTMLInputElement | null;
      el?.focus();
    }, 0);
  }

  onFormulaInput(val: string): void {
    this.formulaBarValue.set(val);
    if (this.editingCell()) this.editBuffer.set(val);
  }

  commitFormulaBar(): void {
    this.setCellRaw(this.activeCell().col, this.activeCell().row, this.formulaBarValue());
    this.editingCell.set(null);
  }

  commitCellEdit(dRow: number, dCol: number): void {
    const edit = this.editingCell();
    if (!edit) return;
    this.setCellRaw(edit.col, edit.row, this.editBuffer());
    this.editingCell.set(null);
    if (dRow !== 0 || dCol !== 0) {
      const sheet = this.activeSheet();
      const next = {
        row: Math.max(0, Math.min(sheet.rows - 1, edit.row + dRow)),
        col: Math.max(0, Math.min(sheet.cols - 1, edit.col + dCol)),
      };
      this.activeCell.set(next);
      this.rangeEnd.set(next);
      this.syncFormulaBar();
      this.scrollCellIntoView(next.col, next.row);
    }
  }

  cancelEdit(): void {
    this.editingCell.set(null);
    this.syncFormulaBar();
  }

  setCellRaw(col: number, row: number, raw: string): void {
    const key = makeCellKey(col, row);
    this.mutateActiveSheet(sheet => {
      const cells = { ...sheet.cells };
      if (!raw) {
        if (cells[key]?.style) cells[key] = { raw: '', style: cells[key].style };
        else delete cells[key];
      } else {
        cells[key] = { ...cells[key], raw };
      }
      return { ...sheet, cells };
    });
    this.syncFormulaBar();
  }

  clearSelectionContents(): void {
    const keys = this.selectedRangeKeys();
    this.mutateActiveSheet(s => {
      const cells = { ...s.cells };
      for (const k of keys) {
        if (cells[k]?.style) cells[k] = { raw: '', style: cells[k].style };
        else delete cells[k];
      }
      return { ...s, cells };
    });
    this.syncFormulaBar();
  }

  clearFormatting(): void {
    const keys = this.selectedRangeKeys();
    this.mutateActiveSheet(s => {
      const cells = { ...s.cells };
      for (const k of keys) {
        if (cells[k]?.raw) cells[k] = { raw: cells[k].raw };
        else delete cells[k];
      }
      return { ...s, cells };
    });
  }

  toggleStyle(prop: 'bold' | 'italic' | 'underline'): void {
    this.setStyle(prop, !this.activeCellStyle()[prop]);
  }

  setStyle<K extends keyof SpreadsheetCellStyle>(prop: K, value: SpreadsheetCellStyle[K]): void {
    const keys = this.selectedRangeKeys();
    this.mutateActiveSheet(sheet => {
      const cells = { ...sheet.cells };
      for (const k of keys) {
        const existing = cells[k] ?? { raw: '' };
        cells[k] = { ...existing, style: { ...existing.style, [prop]: value } };
      }
      return { ...sheet, cells };
    });
  }

  // ── Find & Replace ─────────────────────────────────────────────────────────

  toggleFindBar(): void {
    this.showFindBar.update(v => !v);
  }

  jumpToMatch(dir: -1 | 1): void {
    const hits = this.findMatches();
    if (!hits.length) return;
    const nextIdx = (this.findIndex() + dir + hits.length) % hits.length;
    this.findIndex.set(nextIdx);
    const hit = hits[nextIdx];
    this.activeCell.set(hit);
    this.rangeEnd.set(hit);
    this.syncFormulaBar();
    this.scrollCellIntoView(hit.col, hit.row);
  }

  replaceCurrent(): void {
    const hits = this.findMatches();
    const hit = hits[this.findIndex()];
    if (!hit) return;
    const q = this.findQuery();
    const rep = this.replaceText();
    const raw = this.activeSheet().cells[makeCellKey(hit.col, hit.row)]?.raw ?? '';
    this.setCellRaw(hit.col, hit.row, raw.replace(new RegExp(escapeRegex(q), 'i'), rep));
  }

  replaceAll(): void {
    const q = this.findQuery();
    if (!q) return;
    const rep = this.replaceText();
    const re = new RegExp(escapeRegex(q), 'gi');
    const hits = this.findMatches();
    this.mutateActiveSheet(s => {
      const cells = { ...s.cells };
      for (const hit of hits) {
        const k = makeCellKey(hit.col, hit.row);
        if (cells[k]) cells[k] = { ...cells[k], raw: cells[k].raw.replace(re, rep) };
      }
      return { ...s, cells };
    });
    this.flashToast(`Replaced ${hits.length}`);
  }

  // ── Row / Column Insert & Delete ───────────────────────────────────────────

  insertRowAt(rowIdx: number): void {
    this.mutateActiveSheet(s => {
      const cells: Record<string, SpreadsheetCell> = {};
      for (let r = 0; r < s.rows; r++) {
        const targetR = r >= rowIdx ? r + 1 : r;
        for (let c = 0; c < s.cols; c++) {
          const cell = s.cells[makeCellKey(c, r)];
          if (cell) cells[makeCellKey(c, targetR)] = cell;
        }
      }
      return { ...s, rows: s.rows + 1, cells };
    });
  }

  deleteRowAt(rowIdx: number): void {
    if (this.activeSheet().rows <= 1) return;
    this.mutateActiveSheet(s => {
      const cells: Record<string, SpreadsheetCell> = {};
      for (let r = 0; r < s.rows; r++) {
        if (r === rowIdx) continue;
        const targetR = r > rowIdx ? r - 1 : r;
        for (let c = 0; c < s.cols; c++) {
          const cell = s.cells[makeCellKey(c, r)];
          if (cell) cells[makeCellKey(c, targetR)] = cell;
        }
      }
      return { ...s, rows: s.rows - 1, cells };
    });
  }

  insertColAt(colIdx: number): void {
    this.mutateActiveSheet(s => {
      const cells: Record<string, SpreadsheetCell> = {};
      for (let r = 0; r < s.rows; r++) {
        for (let c = 0; c < s.cols; c++) {
          const targetC = c >= colIdx ? c + 1 : c;
          const cell = s.cells[makeCellKey(c, r)];
          if (cell) cells[makeCellKey(targetC, r)] = cell;
        }
      }
      return { ...s, cols: s.cols + 1, cells };
    });
  }

  deleteColAt(colIdx: number): void {
    if (this.activeSheet().cols <= 1) return;
    this.mutateActiveSheet(s => {
      const cells: Record<string, SpreadsheetCell> = {};
      for (let r = 0; r < s.rows; r++) {
        for (let c = 0; c < s.cols; c++) {
          if (c === colIdx) continue;
          const targetC = c > colIdx ? c - 1 : c;
          const cell = s.cells[makeCellKey(c, r)];
          if (cell) cells[makeCellKey(targetC, r)] = cell;
        }
      }
      return { ...s, cols: s.cols - 1, cells };
    });
  }

  // ── Keyboard Handling ──────────────────────────────────────────────────────

  onGridKeydown(event: KeyboardEvent): void {
    if (this.editingCell()) return;
    if ((event.target as HTMLElement)?.tagName === 'INPUT') return;

    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (mod && key === 'z') {
      event.preventDefault();
      this.undo();
      return;
    }
    if (mod && key === 'y') {
      event.preventDefault();
      this.redo();
      return;
    }
    if (mod && key === 'a') {
      event.preventDefault();
      this.selectAllCells();
      return;
    }
    if (mod && key === 'f') {
      event.preventDefault();
      this.showFindBar.set(true);
      return;
    }
    if (mod && key === 'c') {
      event.preventDefault();
      this.copySelection();
      return;
    }
    if (mod && key === 'x') {
      event.preventDefault();
      this.cutSelection();
      return;
    }
    if (event.key === 'Escape') {
      this.clipboard.set(null);
      this.closeContextMenu();
      return;
    }

    const pos = event.shiftKey ? this.rangeEnd() : this.activeCell();
    const sheet = this.activeSheet();
    let next: CellPos | null = null;
    if (event.key === 'ArrowDown') next = { col: pos.col, row: Math.min(sheet.rows - 1, pos.row + 1) };
    else if (event.key === 'ArrowUp') next = { col: pos.col, row: Math.max(0, pos.row - 1) };
    else if (event.key === 'ArrowRight' || event.key === 'Tab') {
      next = { col: Math.min(sheet.cols - 1, pos.col + 1), row: pos.row };
    } else if (event.key === 'ArrowLeft') next = { col: Math.max(0, pos.col - 1), row: pos.row };
    else if (event.key === 'Enter') {
      event.preventDefault();
      this.startEdit(this.activeCell().col, this.activeCell().row);
      return;
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      this.clearSelectionContents();
      return;
    } else if (!mod && !event.altKey && event.key.length === 1) {
      event.preventDefault();
      this.startEdit(this.activeCell().col, this.activeCell().row, event.key);
      return;
    }

    if (next) {
      event.preventDefault();
      if (event.shiftKey && event.key.startsWith('Arrow')) {
        this.rangeEnd.set(next);
      } else {
        this.activeCell.set(next);
        this.rangeEnd.set(next);
        this.syncFormulaBar();
      }
      this.scrollCellIntoView(next.col, next.row);
    }
  }

  // ── Sheets, Undo/Redo, Export & Print ──────────────────────────────────────

  selectSheet(id: string): void {
    this.activeSheetId.set(id);
    this.activeCell.set({ col: 0, row: 0 });
    this.rangeEnd.set({ col: 0, row: 0 });
    this.syncFormulaBar();
  }

  startSheetRename(sheet: SpreadsheetSheet): void {
    this.renamingSheetId.set(sheet.id);
    this.renameBuffer.set(sheet.name);
  }

  commitSheetRename(): void {
    const id = this.renamingSheetId();
    const name = this.renameBuffer().trim();
    this.renamingSheetId.set(null);
    if (!id || !name) return;
    this.pushHistory();
    const updated = this.workSheets().map(s => (s.id === id ? { ...s, name } : s));
    this.workSheets.set(updated);
    this.workbookChange.emit(updated);
  }

  addSheet(): void {
    this.pushHistory();
    const num = this.workSheets().length + 1;
    const sheet: SpreadsheetSheet = { id: `sheet-${Date.now()}`, name: `Sheet${num}`, rows: 20, cols: 10, cells: {} };
    this.workSheets.update(list => [...list, sheet]);
    this.selectSheet(sheet.id);
    this.workbookChange.emit(this.workSheets());
  }

  removeSheet(id: string, event: Event): void {
    event.stopPropagation();
    if (this.workSheets().length <= 1) return;
    this.pushHistory();
    const remaining = this.workSheets().filter(s => s.id !== id);
    this.workSheets.set(remaining);
    if (this.activeSheetId() === id) this.selectSheet(remaining[0].id);
    this.workbookChange.emit(this.workSheets());
  }

  addRow(): void {
    const newRowIdx = this.activeSheet().rows;
    this.mutateActiveSheet(s => ({ ...s, rows: s.rows + 1 }));
    this.activeCell.set({ col: 0, row: newRowIdx });
    this.rangeEnd.set({ col: 0, row: newRowIdx });
    this.syncFormulaBar();
    this.scrollCellIntoView(0, newRowIdx);
  }

  addColumn(): void {
    const newColIdx = this.activeSheet().cols;
    this.mutateActiveSheet(s => ({ ...s, cols: s.cols + 1 }));
    this.activeCell.set({ col: newColIdx, row: 0 });
    this.rangeEnd.set({ col: newColIdx, row: 0 });
    this.syncFormulaBar();
    this.scrollCellIntoView(newColIdx, 0);
  }

  private scrollCellIntoView(col: number, row: number): void {
    setTimeout(() => {
      const vp = this.hostEl.nativeElement.querySelector('.ss-viewport') as HTMLElement | null;
      const cell = vp?.querySelector(`td[data-cell="${col}-${row}"]`) as HTMLElement | null;
      if (!vp || !cell) return;

      const stickyLeft = 44;
      const stickyTop = 26;
      const cellLeft = cell.offsetLeft;
      const cellRight = cellLeft + cell.offsetWidth;
      const cellTop = cell.offsetTop;
      const cellBottom = cellTop + cell.offsetHeight;

      if (cellLeft < vp.scrollLeft + stickyLeft) {
        vp.scrollLeft = Math.max(0, cellLeft - stickyLeft);
      } else if (cellRight > vp.scrollLeft + vp.clientWidth) {
        vp.scrollLeft = cellRight - vp.clientWidth;
      }

      if (cellTop < vp.scrollTop + stickyTop) {
        vp.scrollTop = Math.max(0, cellTop - stickyTop);
      } else if (cellBottom > vp.scrollTop + vp.clientHeight) {
        vp.scrollTop = cellBottom - vp.clientHeight;
      }
    }, 0);
  }

  undo(): void {
    const stack = this.undoStack();
    if (stack.length === 0) return;
    const previous = stack[stack.length - 1];
    this.undoStack.set(stack.slice(0, -1));
    this.redoStack.update(r => [...r, this.cloneSheets(this.workSheets())]);
    this.workSheets.set(previous);
    this.syncFormulaBar();
    this.workbookChange.emit(previous);
  }

  redo(): void {
    const stack = this.redoStack();
    if (stack.length === 0) return;
    const next = stack[stack.length - 1];
    this.redoStack.set(stack.slice(0, -1));
    this.undoStack.update(u => [...u, this.cloneSheets(this.workSheets())]);
    this.workSheets.set(next);
    this.syncFormulaBar();
    this.workbookChange.emit(next);
  }

  exportCsv(): void {
    const csv = sheetToCsv(this.activeSheet());
    this.csvExport.emit(csv);
    this.downloadBlob(csv, `${this.activeSheet().name}.csv`, 'text/csv;charset=utf-8;');
  }

  exportJson(): void {
    this.downloadBlob(JSON.stringify(this.workSheets(), null, 2), 'workbook.json', 'application/json');
  }

  printSheet(): void {
    if (typeof document === 'undefined') return;
    const sheet = this.activeSheet();
    const rowsHtml: string[] = [];
    for (let r = 0; r < sheet.rows; r++) {
      const tds: string[] = [];
      for (let c = 0; c < sheet.cols; c++) {
        const val = this.getDisplayValue(c, r).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        tds.push(`<td style="border:1px solid #cbd5e1;padding:4px 8px;">${val}</td>`);
      }
      rowsHtml.push(`<tr>${tds.join('')}</tr>`);
    }
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;width:0;height:0;border:0;';
    document.body.appendChild(iframe);
    iframe.contentDocument?.open();
    iframe.contentDocument?.write(
      `<!doctype html><html><body style="font-family:sans-serif"><h3>${sheet.name.replace(/</g, '&lt;')}</h3><table style="border-collapse:collapse;font-size:12px">${rowsHtml.join('')}</table></body></html>`
    );
    iframe.contentDocument?.close();
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 500);
  }

  formatStat(n: number): string {
    return Number.isInteger(n) ? n.toLocaleString('en-US') : (Math.round(n * 100) / 100).toLocaleString('en-US');
  }

  private storeInternalClipboard(mode: 'copy' | 'cut'): void {
    const b = this.rangeBounds();
    const sheet = this.activeSheet();
    const matrix: SpreadsheetCell[][] = [];
    for (let r = b.minRow; r <= b.maxRow; r++) {
      const row: SpreadsheetCell[] = [];
      for (let c = b.minCol; c <= b.maxCol; c++) {
        const cell = sheet.cells[makeCellKey(c, r)];
        row.push(cell ? { raw: cell.raw, style: cell.style ? { ...cell.style } : undefined } : { raw: '' });
      }
      matrix.push(row);
    }
    this.clipboard.set({ mode, sheetId: sheet.id, ...b, cells: matrix });
  }

  private clipboardToTsv(clip: InternalClipboard): string {
    return clip.cells.map(row => row.map(c => c.raw).join('\t')).join('\n');
  }

  private async writeSystemClipboard(tsv: string): Promise<void> {
    try {
      await navigator.clipboard?.writeText?.(tsv);
    } catch {
      /* internal clipboard remains active */
    }
  }

  private flashToast(msg: string): void {
    this.statusToast.set(msg);
    setTimeout(() => {
      if (this.statusToast() === msg) this.statusToast.set('');
    }, 1800);
  }

  private mutateActiveSheet(updater: (sheet: SpreadsheetSheet) => SpreadsheetSheet): void {
    this.pushHistory();
    const id = this.activeSheet().id;
    const updated = this.workSheets().map(s => (s.id === id ? updater(s) : s));
    this.workSheets.set(updated);
    this.workbookChange.emit(updated);
  }

  private pushHistory(): void {
    this.undoStack.update(u => [...u.slice(-24), this.cloneSheets(this.workSheets())]);
    this.redoStack.set([]);
  }

  private syncFormulaBar(): void {
    const key = makeCellKey(this.activeCell().col, this.activeCell().row);
    this.formulaBarValue.set(this.activeSheet().cells[key]?.raw ?? '');
  }

  private cloneSheets(list: SpreadsheetSheet[]): SpreadsheetSheet[] {
    return list.map(s => ({
      ...s,
      cells: Object.fromEntries(
        Object.entries(s.cells).map(([k, v]) => [k, { raw: v.raw, style: v.style ? { ...v.style } : undefined }])
      ),
      colWidths: s.colWidths ? { ...s.colWidths } : undefined,
    }));
  }

  private downloadBlob(content: string, filename: string, mimeType: string): void {
    if (typeof document === 'undefined' || typeof URL === 'undefined') return;
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
