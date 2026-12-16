import type { GridColumnDef } from '../models';

export interface GridKeyboardContext<T> {
  grid: HTMLElement;
  focusedCell: { row: T; colField: string } | null;
  focusedCellEditActive: boolean;
  editable: boolean;
  rows: T[];
  cols: GridColumnDef<T>[];
  focusCell: (row: T, colField: string, extendSelection?: boolean) => void;
  clearFocusedCell: () => void;
  setEditActive: (active: boolean) => void;
  beginEdit: (row: T, rowIndex: number) => void;
  saveEdit: (row: T, rowIndex: number) => void;
  cancelEdit: () => void;
  updateDraft: (field: string, value: unknown) => void;
}

export function handleGridCellKeyDown<T>(event: KeyboardEvent, ctx: GridKeyboardContext<T>): void {
  const target = event.target instanceof HTMLElement ? event.target : ctx.grid;
  const editInput = target.closest('.grid-edit-input');
  if (target !== ctx.grid && !target.closest('.grid-td') && !editInput) return;
  if (target.closest('button, input, select, textarea, [contenteditable="true"]') && !editInput) return;

  const key = event.key;
  const focused = ctx.focusedCell;
  if (!focused) {
    if (target === ctx.grid && ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(key)) {
      if (ctx.rows.length > 0 && ctx.cols.length > 0) {
        ctx.focusCell(ctx.rows[0], ctx.cols[0].field);
        event.preventDefault();
      }
    }
    return;
  }

  const rowIndex = ctx.rows.indexOf(focused.row);
  const colIndex = ctx.cols.findIndex(c => c.field === focused.colField);
  if (rowIndex === -1 || colIndex === -1) return;

  const isRtl = ctx.grid.closest('[dir="rtl"]') !== null;

  if (ctx.focusedCellEditActive) {
    if (key === 'Enter') {
      ctx.saveEdit(focused.row, rowIndex);
      ctx.setEditActive(false);
      if (rowIndex < ctx.rows.length - 1) {
        ctx.focusCell(ctx.rows[rowIndex + 1], focused.colField);
      }
      event.preventDefault();
    } else if (key === 'Escape') {
      ctx.cancelEdit();
      ctx.setEditActive(false);
      ctx.focusCell(focused.row, focused.colField);
      event.preventDefault();
    }
    return;
  }

  switch (key) {
    case 'ArrowUp':
      if (rowIndex > 0) {
        ctx.focusCell(ctx.rows[rowIndex - 1], focused.colField, event.shiftKey);
        event.preventDefault();
      }
      break;
    case 'ArrowDown':
      if (rowIndex < ctx.rows.length - 1) {
        ctx.focusCell(ctx.rows[rowIndex + 1], focused.colField, event.shiftKey);
        event.preventDefault();
      }
      break;
    case 'ArrowLeft': {
      const nextColIndex = isRtl ? colIndex + 1 : colIndex - 1;
      if (nextColIndex >= 0 && nextColIndex < ctx.cols.length) {
        ctx.focusCell(focused.row, ctx.cols[nextColIndex].field, event.shiftKey);
        event.preventDefault();
      }
      break;
    }
    case 'ArrowRight': {
      const nextColIndex = isRtl ? colIndex - 1 : colIndex + 1;
      if (nextColIndex >= 0 && nextColIndex < ctx.cols.length) {
        ctx.focusCell(focused.row, ctx.cols[nextColIndex].field, event.shiftKey);
        event.preventDefault();
      }
      break;
    }
    case 'Home':
    case 'End': {
      const toEnd = key === 'End';
      const nextRowIndex = event.ctrlKey || event.metaKey ? (toEnd ? ctx.rows.length - 1 : 0) : rowIndex;
      const nextColIndex = toEnd ? ctx.cols.length - 1 : 0;
      ctx.focusCell(ctx.rows[nextRowIndex], ctx.cols[nextColIndex].field);
      event.preventDefault();
      break;
    }
    case 'Tab': {
      const nextRowIndex = event.shiftKey
        ? colIndex === 0
          ? rowIndex - 1
          : rowIndex
        : colIndex === ctx.cols.length - 1
          ? rowIndex + 1
          : rowIndex;
      const nextColIndex = event.shiftKey
        ? colIndex === 0
          ? ctx.cols.length - 1
          : colIndex - 1
        : colIndex === ctx.cols.length - 1
          ? 0
          : colIndex + 1;
      if (nextRowIndex >= 0 && nextRowIndex < ctx.rows.length) {
        ctx.focusCell(ctx.rows[nextRowIndex], ctx.cols[nextColIndex].field);
        event.preventDefault();
      } else {
        ctx.clearFocusedCell();
      }
      break;
    }
    case 'Enter': {
      const col = ctx.cols[colIndex];
      if (ctx.editable && col.editable) {
        ctx.beginEdit(focused.row, rowIndex);
        ctx.setEditActive(true);
        setTimeout(() => {
          const inputEl = ctx.grid.querySelector('.grid-edit-input') as HTMLInputElement | null;
          inputEl?.focus();
        }, 0);
        event.preventDefault();
      }
      break;
    }
    case 'Escape':
      ctx.clearFocusedCell();
      ctx.grid.focus();
      event.preventDefault();
      break;
    default:
      if (key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
        const currentCol = ctx.cols[colIndex];
        if (ctx.editable && currentCol.editable) {
          ctx.beginEdit(focused.row, rowIndex);
          ctx.setEditActive(true);
          ctx.updateDraft(focused.colField, key);
          setTimeout(() => {
            const inputEl = ctx.grid.querySelector('.grid-edit-input') as HTMLInputElement | null;
            if (inputEl) {
              inputEl.focus();
              inputEl.value = key;
            }
          }, 0);
          event.preventDefault();
        }
      }
      break;
  }
}

export function handleContextMenuKeyNavigation(event: KeyboardEvent, onEscape: () => void): void {
  if (event.key === 'Escape') {
    event.preventDefault();
    onEscape();
    return;
  }
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
  const menu = event.currentTarget as HTMLElement;
  const items = Array.from(menu.querySelectorAll<HTMLButtonElement>('.menu-item:not(:disabled)'));
  if (items.length === 0) return;

  const currentIndex = items.indexOf(menu.ownerDocument.activeElement as HTMLButtonElement);
  const nextIndex =
    event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? items.length - 1
        : event.key === 'ArrowDown'
          ? (currentIndex + 1) % items.length
          : currentIndex <= 0
            ? items.length - 1
            : currentIndex - 1;
  event.preventDefault();
  items[nextIndex].focus();
}
