import type { GridColumnDef } from '../models';

export interface GridHeaderCellBase {
  title: string;
  colSpan: number;
  rowSpan: number;
  field: string;
  pinned?: 'left' | 'right' | null;
  leftOffset: number | null;
  rightOffset: number | null;
  isPinnedLast: boolean;
  isPinnedFirst: boolean;
}

export interface GridLeafHeaderCell<T> extends GridHeaderCellBase {
  isCategory: false;
  column: GridColumnDef<T>;
}

export interface GridCategoryHeaderCell extends GridHeaderCellBase {
  isCategory: true;
}

export type GridHeaderCell<T> = GridLeafHeaderCell<T> | GridCategoryHeaderCell;

export function orderGridColumns<T>(
  cols: GridColumnDef<T>[],
  order: string[],
  hidden: ReadonlySet<string>,
  pinOverrides: Record<string, 'left' | 'right' | null>
): GridColumnDef<T>[] {
  const mapped = cols
    .filter(c => !hidden.has(c.field))
    .map(c => {
      const pinOverride = pinOverrides[c.field];
      if (pinOverride !== undefined) {
        return { ...c, pinned: pinOverride === null ? undefined : pinOverride };
      }
      return c;
    });

  if (order.length > 0) {
    mapped.sort((a, b) => {
      const idxA = order.indexOf(a.field);
      const idxB = order.indexOf(b.field);
      if (idxA === -1 && idxB === -1) return 0;
      if (idxA === -1) return 1;
      if (idxB === -1) return -1;
      return idxA - idxB;
    });
  }

  const pinnedLeft = mapped.filter(c => c.pinned === 'left');
  const pinnedRight = mapped.filter(c => c.pinned === 'right');
  const normal = mapped.filter(c => c.pinned !== 'left' && c.pinned !== 'right');
  return [...pinnedLeft, ...normal, ...pinnedRight];
}

export function computeLeftColumnOffsets<T>(
  cols: GridColumnDef<T>[],
  columnWidths: Record<string, number>,
  options: { rowReorderable: boolean; showDetailToggle: boolean; selectable: boolean }
): Record<string, number> {
  const offsets: Record<string, number> = {};
  let currentOffset = 0;
  if (options.rowReorderable) currentOffset += 44;
  if (options.showDetailToggle) currentOffset += 44;
  if (options.selectable) currentOffset += 44;

  for (const col of cols) {
    if (col.pinned === 'left') {
      offsets[col.field] = currentOffset;
      currentOffset += columnWidths[col.field] ?? col.width ?? 120;
    }
  }
  return offsets;
}

export function computeRightColumnOffsets<T>(
  cols: GridColumnDef<T>[],
  columnWidths: Record<string, number>,
  editable: boolean
): Record<string, number> {
  const offsets: Record<string, number> = {};
  let currentOffset = 0;

  if (editable) {
    offsets['__actions'] = currentOffset;
    currentOffset += 120;
  }

  for (let i = cols.length - 1; i >= 0; i--) {
    const col = cols[i];
    if (col.pinned === 'right') {
      offsets[col.field] = currentOffset;
      currentOffset += columnWidths[col.field] ?? col.width ?? 120;
    }
  }
  return offsets;
}

export function buildGridHeaderRows<T>(
  cols: GridColumnDef<T>[],
  hasCat: boolean,
  leftOffsets: Record<string, number>,
  rightOffsets: Record<string, number>,
  lastPinnedField: string | null,
  firstPinnedRightField: string | null
): { row1: GridHeaderCell<T>[]; row2: GridLeafHeaderCell<T>[] } {
  const makeLeafCell = (c: GridColumnDef<T>, rowSpan: number): GridLeafHeaderCell<T> => ({
    title: c.title,
    column: c,
    colSpan: 1,
    rowSpan,
    isCategory: false,
    field: c.field,
    pinned: c.pinned,
    leftOffset: c.pinned === 'left' ? leftOffsets[c.field] : null,
    rightOffset: c.pinned === 'right' ? rightOffsets[c.field] : null,
    isPinnedLast: c.pinned === 'left' && lastPinnedField === c.field,
    isPinnedFirst: c.pinned === 'right' && firstPinnedRightField === c.field,
  });

  if (!hasCat) {
    return {
      row1: cols.map(c => makeLeafCell(c, 1)),
      row2: [],
    };
  }

  const row1: GridHeaderCell<T>[] = [];
  const row2: GridLeafHeaderCell<T>[] = [];
  let i = 0;
  while (i < cols.length) {
    const col = cols[i];
    if (!col.category) {
      row1.push(makeLeafCell(col, 2));
      i++;
    } else {
      const cat = col.category;
      const startIdx = i;
      while (i < cols.length && cols[i].category === cat && cols[i].pinned === col.pinned) {
        row2.push(makeLeafCell(cols[i], 1));
        i++;
      }
      const groupCount = i - startIdx;
      const lastColInGroup = cols[i - 1];
      row1.push({
        title: cat,
        colSpan: groupCount,
        rowSpan: 1,
        isCategory: true,
        pinned: col.pinned,
        leftOffset: col.pinned === 'left' ? leftOffsets[col.field] : null,
        rightOffset: col.pinned === 'right' ? rightOffsets[lastColInGroup.field] : null,
        isPinnedLast: col.pinned === 'left' && lastPinnedField === lastColInGroup.field,
        isPinnedFirst: col.pinned === 'right' && firstPinnedRightField === col.field,
        field: `__cat_${cat}_${startIdx}`,
      });
    }
  }

  return { row1, row2 };
}

export function computeFitColumnWidths<T>(
  cols: GridColumnDef<T>[],
  currentWidths: Record<string, number>,
  availableWidth: number
): Record<string, number> {
  const available = Math.max(cols.length * 60, availableWidth);
  const totalCurrent = cols.reduce((sum, c) => sum + (currentWidths[c.field] ?? c.width ?? 150), 0);
  const nextWidths = { ...currentWidths };

  for (const col of cols) {
    const base = currentWidths[col.field] ?? col.width ?? 150;
    const proportional = Math.round((base / Math.max(1, totalCurrent)) * available);
    const minW = col.minWidth ?? 60;
    const maxW = col.maxWidth ?? Number.POSITIVE_INFINITY;
    nextWidths[col.field] = Math.min(maxW, Math.max(minW, proportional));
  }

  return nextWidths;
}

export function moveColumnInList<T>(
  cols: GridColumnDef<T>[],
  currentOrder: string[],
  field: string,
  direction: -1 | 1
): { order: string[]; reorderedColumns: GridColumnDef<T>[] } | null {
  const fields = cols.map(column => column.field);
  const existing = currentOrder.filter(f => fields.includes(f));
  const fullOrder = [...existing, ...fields.filter(f => !existing.includes(f))];
  const index = fullOrder.indexOf(field);
  const nextIndex = index + direction;
  if (index < 0 || nextIndex < 0 || nextIndex >= fullOrder.length) return null;

  [fullOrder[index], fullOrder[nextIndex]] = [fullOrder[nextIndex], fullOrder[index]];
  const columnsByField = new Map(cols.map(column => [column.field, column]));
  const reorderedColumns = fullOrder
    .map(columnField => columnsByField.get(columnField))
    .filter((column): column is GridColumnDef<T> => column !== undefined);
  return { order: fullOrder, reorderedColumns };
}
