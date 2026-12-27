import type { GridColumnDef } from '../models';
import { computeAggregate } from './grid-aggregate.util';
import { computeExtendedAggregate } from './grid-formula.util';

export interface CellSelectionEndpoint<T> {
  row: T;
  colField: string;
}

export interface VirtualColumnWindow<T> {
  columns: GridColumnDef<T>[];
  leftSpacerWidth: number;
  rightSpacerWidth: number;
}

export interface PastedCellChange {
  rowIndex: number;
  field: string;
  previousValue: unknown;
  newValue: string;
}

export interface PasteApplicationResult<T> {
  rowUpdates: { index: number; previous: T; updated: T }[];
  pastedCells: PastedCellChange[];
}

export function computeDistinctFieldValues<T extends object>(data: T[], field: string): string[] {
  const vals = new Set<string>();
  for (const row of data) {
    const val = (row as Record<string, unknown>)[field];
    vals.add(val == null || val === '' ? '(Blank)' : String(val));
  }
  return Array.from(vals).sort();
}

export function computeAutoColumnWidth<T extends object>(
  rows: T[],
  col: GridColumnDef<T>,
  getCellValue: (row: T, field: string) => unknown
): number {
  let longestText = col.title ?? '';
  for (const row of rows) {
    const val = getCellValue(row, col.field);
    const strVal = val != null ? String(val) : '';
    if (strVal.length > longestText.length) {
      longestText = strVal;
    }
  }
  const padding = col.filterable ? 44 : 24;
  return Math.max(60, Math.min(600, longestText.length * 8 + padding));
}

export function escapeGridHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function highlightCellSearchHtml(value: unknown, query: string, enabled: boolean): string {
  const rawVal = value == null ? '' : String(value);
  const searchVal = query.trim();
  if (!searchVal || !enabled) {
    return escapeGridHtml(rawVal);
  }
  const escapedVal = escapeGridHtml(rawVal);
  const escapedSearch = searchVal.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
  try {
    return escapedVal.replace(new RegExp(`(${escapedSearch})`, 'gi'), '<mark class="search-highlight">$1</mark>');
  } catch {
    return escapedVal;
  }
}

export function computeColumnAggregateText<T extends object>(rows: T[], col: GridColumnDef<T>): string {
  if (col.footerAggregator) return String(col.footerAggregator(rows));
  if (rows.length === 0 || !col.aggregation) return '-';
  if (col.aggregation === 'count') {
    return String(rows.length);
  }
  if (
    col.aggregation === 'median' ||
    col.aggregation === 'distinct' ||
    col.aggregation === 'weightedAvg' ||
    col.aggregation === 'percentile'
  ) {
    const extRes = computeExtendedAggregate(rows, col.field, col.aggregation, {
      weightField: col.weightField,
      percentileTarget: col.percentileTarget,
    });
    return typeof extRes === 'number' ? (extRes % 1 === 0 ? String(extRes) : extRes.toFixed(2)) : String(extRes);
  }
  const hasNumeric = rows.some(row => {
    const val = (row as Record<string, unknown>)[col.field];
    if (typeof val === 'number') return Number.isFinite(val);
    if (typeof val !== 'string' || val.trim() === '') return false;
    return Number.isFinite(Number(val));
  });
  if (!hasNumeric) return '-';
  const res = computeAggregate(rows as Record<string, unknown>[], col.field, col.aggregation);
  if (typeof res === 'number') {
    return res % 1 === 0 ? String(res) : res.toFixed(2);
  }
  return String(res);
}

export function isCellWithinRange<T>(
  row: T,
  colField: string,
  rows: T[],
  cols: GridColumnDef<T>[],
  start: CellSelectionEndpoint<T> | null,
  end: CellSelectionEndpoint<T> | null
): boolean {
  if (!start || !end) return false;
  const startRowIndex = rows.indexOf(start.row);
  const endRowIndex = rows.indexOf(end.row);
  const rowIndex = rows.indexOf(row);
  const startColIndex = cols.findIndex(c => c.field === start.colField);
  const endColIndex = cols.findIndex(c => c.field === end.colField);
  const colIndex = cols.findIndex(c => c.field === colField);

  if (
    startRowIndex === -1 ||
    endRowIndex === -1 ||
    rowIndex === -1 ||
    startColIndex === -1 ||
    endColIndex === -1 ||
    colIndex === -1
  ) {
    return false;
  }

  return (
    rowIndex >= Math.min(startRowIndex, endRowIndex) &&
    rowIndex <= Math.max(startRowIndex, endRowIndex) &&
    colIndex >= Math.min(startColIndex, endColIndex) &&
    colIndex <= Math.max(startColIndex, endColIndex)
  );
}

export function computeCellRangeText<T>(
  rows: T[],
  cols: GridColumnDef<T>[],
  start: CellSelectionEndpoint<T> | null,
  end: CellSelectionEndpoint<T> | null,
  getCellValue: (row: T, field: string) => unknown
): string | null {
  if (!start || !end) return null;
  const startRowIndex = rows.indexOf(start.row);
  const endRowIndex = rows.indexOf(end.row);
  const startColIndex = cols.findIndex(c => c.field === start.colField);
  const endColIndex = cols.findIndex(c => c.field === end.colField);

  if (startRowIndex === -1 || endRowIndex === -1 || startColIndex === -1 || endColIndex === -1) {
    return null;
  }

  const minRow = Math.min(startRowIndex, endRowIndex);
  const maxRow = Math.max(startRowIndex, endRowIndex);
  const minCol = Math.min(startColIndex, endColIndex);
  const maxCol = Math.max(startColIndex, endColIndex);
  const selectedCols = cols.slice(minCol, maxCol + 1);

  const lines: string[] = [];
  for (let r = minRow; r <= maxRow; r++) {
    const rowData = rows[r];
    if (!rowData) continue;
    lines.push(
      selectedCols
        .map(col => {
          const val = getCellValue(rowData, col.field);
          return val !== null && val !== undefined ? String(val) : '';
        })
        .join('\t')
    );
  }
  return lines.join('\n');
}

export function computeVirtualColumnSlice<T>(
  orderedCols: GridColumnDef<T>[],
  widths: Record<string, number>,
  scrollLeft: number,
  viewportWidth: number,
  buffer = 2
): VirtualColumnWindow<T> {
  const pinnedLeft = orderedCols.filter(c => c.pinned === 'left');
  const pinnedRight = orderedCols.filter(c => c.pinned === 'right');
  const unpinned = orderedCols.filter(c => c.pinned !== 'left' && c.pinned !== 'right');

  if (unpinned.length <= 6) {
    return { columns: orderedCols, leftSpacerWidth: 0, rightSpacerWidth: 0 };
  }

  const colWidths = unpinned.map(c => widths[c.field] ?? c.width ?? 120);
  const pinnedLeftWidth = pinnedLeft.reduce((total, col) => total + (widths[col.field] ?? col.width ?? 120), 0);
  const pinnedRightWidth = pinnedRight.reduce((total, col) => total + (widths[col.field] ?? col.width ?? 120), 0);
  const unpinnedScrollLeft = Math.max(0, scrollLeft - pinnedLeftWidth);
  const unpinnedViewportWidth = Math.max(200, viewportWidth - pinnedLeftWidth - pinnedRightWidth);
  let startIdx = 0;
  let offset = 0;
  let foundStart = false;
  for (let i = 0; i < colWidths.length; i++) {
    if (offset + colWidths[i] > unpinnedScrollLeft) {
      startIdx = Math.max(0, i - buffer);
      foundStart = true;
      break;
    }
    offset += colWidths[i];
  }
  if (!foundStart) {
    startIdx = Math.max(0, colWidths.length - buffer - 1);
  }

  let endIdx = colWidths.length;
  const endOffset = unpinnedScrollLeft + unpinnedViewportWidth;
  offset = 0;
  for (let i = 0; i < colWidths.length; i++) {
    offset += colWidths[i];
    if (offset >= endOffset) {
      endIdx = Math.min(colWidths.length, i + buffer + 1);
      break;
    }
  }

  let leftSpacerWidth = 0;
  for (let i = 0; i < startIdx; i++) leftSpacerWidth += colWidths[i];
  let rightSpacerWidth = 0;
  for (let i = endIdx; i < colWidths.length; i++) rightSpacerWidth += colWidths[i];

  return {
    columns: [...pinnedLeft, ...unpinned.slice(startIdx, endIdx), ...pinnedRight],
    leftSpacerWidth,
    rightSpacerWidth,
  };
}

export function applyTsvPasteToRows<T extends object>(
  rows: T[],
  cols: GridColumnDef<T>[],
  startRowIndex: number,
  startColIndex: number,
  matrix: string[][]
): PasteApplicationResult<T> {
  const rowUpdates: { index: number; previous: T; updated: T }[] = [];
  const pastedCells: PastedCellChange[] = [];

  if (startRowIndex < 0 || startColIndex < 0 || matrix.length === 0) {
    return { rowUpdates, pastedCells };
  }

  for (let r = 0; r < matrix.length; r++) {
    const targetRowIdx = startRowIndex + r;
    if (targetRowIdx >= rows.length) break;
    const previous = rows[targetRowIdx];
    const nextRecord: Record<string, unknown> = { ...(previous as Record<string, unknown>) };
    let rowChanged = false;

    const sourceRow = matrix[r];
    for (let c = 0; c < sourceRow.length; c++) {
      const targetColIdx = startColIndex + c;
      if (targetColIdx >= cols.length) break;
      const col = cols[targetColIdx];
      if (!col.editable) continue;

      const prevVal = nextRecord[col.field];
      const rawNewVal = sourceRow[c];
      const coercedVal: unknown =
        typeof prevVal === 'number' && rawNewVal.trim() !== '' && !isNaN(Number(rawNewVal))
          ? Number(rawNewVal)
          : rawNewVal;

      nextRecord[col.field] = coercedVal;
      rowChanged = true;
      pastedCells.push({
        rowIndex: targetRowIdx,
        field: col.field,
        previousValue: prevVal,
        newValue: rawNewVal,
      });
    }

    if (rowChanged) {
      rowUpdates.push({ index: targetRowIdx, previous, updated: nextRecord as T });
    }
  }

  return { rowUpdates, pastedCells };
}
