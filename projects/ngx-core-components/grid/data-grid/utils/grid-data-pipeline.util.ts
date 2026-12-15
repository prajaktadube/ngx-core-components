import type {
  FilterExpression,
  GridColumnDef,
  GridFilterState,
  GridGroupResult,
  GridGroupState,
  GridSortState,
  TreeDataConfig,
} from '../models';
import { applyFilterExpression } from './grid-filter.util';

export function filterClientGridRows<T extends object>(
  data: T[],
  filters: GridFilterState[],
  filterExpr: FilterExpression | null,
  searchText: string,
  cols: GridColumnDef<T>[],
  getCellValue: (row: T, field: string) => unknown
): T[] {
  let rows = data;
  for (const filter of filters) {
    if (filter.operator === 'in') {
      const selected = filter.selectedValues ?? [];
      rows = rows.filter(row => {
        const value = (row as Record<string, unknown>)[filter.field];
        const displayValue = value === '' || value === null || value === undefined ? '(Blank)' : String(value);
        return selected.includes(displayValue);
      });
    } else {
      if (!filter.value) continue;
      const query = filter.value.toLowerCase();
      const operator = filter.operator ?? 'contains';
      rows = rows.filter(row => {
        const cellVal = String(getCellValue(row, filter.field) ?? '').toLowerCase();
        if (operator === 'eq') return cellVal === query;
        if (operator === 'startsWith') return cellVal.startsWith(query);
        if (operator === 'endsWith') return cellVal.endsWith(query);
        return cellVal.includes(query);
      });
    }
  }

  rows = applyFilterExpression(rows as (T & Record<string, unknown>)[], filterExpr) as T[];
  const searchVal = searchText.trim().toLowerCase();
  if (searchVal) {
    rows = rows.filter(row =>
      cols.some(col =>
        String(getCellValue(row, col.field) ?? '')
          .toLowerCase()
          .includes(searchVal)
      )
    );
  }
  return rows;
}

export function sortClientGridRows<T>(
  rows: T[],
  activeSorts: GridSortState[],
  getCellValue: (row: T, field: string) => unknown,
  compareFn: (left: unknown, right: unknown) => number
): T[] {
  if (activeSorts.length === 0) return rows;
  return [...rows].sort((left, right) => {
    for (const state of activeSorts) {
      const compared = compareFn(getCellValue(left, state.field), getCellValue(right, state.field));
      if (compared !== 0) {
        return state.dir === 'asc' ? compared : -compared;
      }
    }
    return 0;
  });
}

export function flattenTreeGridRows<T>(
  roots: T[],
  config: TreeDataConfig | null,
  overrides: ReadonlyMap<string, boolean>,
  keyOf: (row: T) => string
): { rows: T[]; levels: Map<string, number> } {
  const levels = new Map<string, number>();
  if (!config) return { rows: roots, levels };

  const rows: T[] = [];
  const visit = (items: T[], level: number): void => {
    for (const row of items) {
      const key = keyOf(row);
      const children = (row as Record<string, unknown>)[config.childrenField];
      levels.set(key, level);
      rows.push(row);
      if (Array.isArray(children) && children.length > 0) {
        const expanded = overrides.get(key) ?? config.expandedByDefault ?? false;
        if (expanded) visit(children as T[], level + 1);
      }
    }
  };
  visit(roots, 0);
  return { rows, levels };
}

export function groupClientGridRows<T>(
  source: T[],
  group: GridGroupState,
  compareFn: (left: unknown, right: unknown) => number
): GridGroupResult<T>[] {
  const map = new Map<string, GridGroupResult<T>>();
  for (const row of source) {
    const value = (row as Record<string, unknown>)[group.field];
    const key = String(value ?? '(empty)');
    const existing = map.get(key);
    if (existing) {
      existing.items.push(row);
      existing.count += 1;
    } else {
      map.set(key, { key, value, field: group.field, count: 1, items: [row] });
    }
  }

  const groups = Array.from(map.values());
  groups.sort((a, b) => {
    const compared = compareFn(a.value, b.value);
    return (group.dir ?? 'asc') === 'asc' ? compared : -compared;
  });
  return groups;
}
