import type { DashboardBreakpoint, DashboardItem } from './models';

export function itemsOverlap(a: DashboardItem, b: DashboardItem): boolean {
  if (a.id === b.id) return false;
  const colOverlap = a.col < b.col + b.colSpan && a.col + a.colSpan > b.col;
  const rowOverlap = a.row < b.row + b.rowSpan && a.row + a.rowSpan > b.row;
  return colOverlap && rowOverlap;
}

/**
 * Push colliding panels downward while preserving the moved panel's exact coordinates.
 */
export function resolveCollisions(items: DashboardItem[], movedId: string): DashboardItem[] {
  const cloned = items.map(it => ({ ...it }));
  const queue = [movedId];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const id = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    const mover = cloned.find(it => it.id === id);
    if (!mover) continue;

    for (const other of cloned) {
      if (other.id === mover.id) continue;
      if (itemsOverlap(mover, other)) {
        other.row = mover.row + mover.rowSpan;
        queue.push(other.id);
      }
    }
  }
  return cloned;
}

/**
 * Vertically compact dashboard items so no empty vertical gaps remain above any panel.
 */
export function compactLayoutVertically(items: DashboardItem[]): DashboardItem[] {
  const sorted = items.map(it => ({ ...it })).sort((a, b) => a.row - b.row || a.col - b.col);
  const placed: DashboardItem[] = [];

  for (const item of sorted) {
    let targetRow = 0;
    while (placed.some(p => itemsOverlap({ ...item, row: targetRow }, p))) {
      targetRow++;
    }
    item.row = targetRow;
    placed.push(item);
  }
  return placed;
}

/**
 * Compute responsive grid placement for desktop / tablet (6 cols) / mobile (1 col stacked)
 * without mutating saved desktop coordinates.
 */
export function computeResponsiveItems(
  items: DashboardItem[],
  breakpoint: DashboardBreakpoint,
  desktopCols: number
): DashboardItem[] {
  if (breakpoint === 'desktop') return items;

  const sorted = [...items].sort((a, b) => a.row - b.row || a.col - b.col);
  if (breakpoint === 'mobile') {
    let r = 0;
    return sorted.map(it => {
      const next = { ...it, col: 0, colSpan: 1, row: r };
      r += Math.max(1, it.rowSpan);
      return next;
    });
  }

  // tablet: 6 columns max
  const tabletCols = Math.min(6, desktopCols);
  let curRow = 0;
  let curCol = 0;
  let rowMaxSpan = 1;
  return sorted.map(it => {
    const span = Math.max(1, Math.min(tabletCols, Math.round((it.colSpan / desktopCols) * tabletCols)));
    if (curCol + span > tabletCols) {
      curRow += rowMaxSpan;
      curCol = 0;
      rowMaxSpan = 1;
    }
    const next = { ...it, col: curCol, colSpan: span, row: curRow };
    curCol += span;
    rowMaxSpan = Math.max(rowMaxSpan, it.rowSpan);
    return next;
  });
}

export function detectBreakpoint(width: number): DashboardBreakpoint {
  if (width <= 600) return 'mobile';
  if (width <= 960) return 'tablet';
  return 'desktop';
}
