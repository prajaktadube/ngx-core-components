import type { GridFilterState, GridSortState } from '../models';

export interface SavedGridState {
  columnWidths?: Record<string, number>;
  sortState?: GridSortState | null;
  sortStates?: GridSortState[];
  columnOrder?: string[];
  currentPage?: number;
  filters?: GridFilterState[];
  searchText?: string;
  hiddenColumns?: string[];
  columnPinnedOverrides?: Record<string, 'left' | 'right' | null>;
}

export function isSavedGridState(value: unknown): value is SavedGridState {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const state = value as Record<string, unknown>;
  const isSort = (sort: unknown): sort is GridSortState =>
    typeof sort === 'object' &&
    sort !== null &&
    typeof (sort as Record<string, unknown>)['field'] === 'string' &&
    ((sort as Record<string, unknown>)['dir'] === 'asc' || (sort as Record<string, unknown>)['dir'] === 'desc');
  const widths = state['columnWidths'];
  const filters = state['filters'];
  const pinned = state['columnPinnedOverrides'];
  return (
    (widths === undefined ||
      (typeof widths === 'object' &&
        widths !== null &&
        !Array.isArray(widths) &&
        Object.values(widths).every(width => typeof width === 'number' && Number.isFinite(width) && width > 0))) &&
    (state['sortState'] === undefined || state['sortState'] === null || isSort(state['sortState'])) &&
    (state['sortStates'] === undefined || (Array.isArray(state['sortStates']) && state['sortStates'].every(isSort))) &&
    (state['columnOrder'] === undefined ||
      (Array.isArray(state['columnOrder']) && state['columnOrder'].every(field => typeof field === 'string'))) &&
    (state['currentPage'] === undefined ||
      (Number.isInteger(state['currentPage']) && Number(state['currentPage']) >= 1)) &&
    (filters === undefined ||
      (Array.isArray(filters) &&
        filters.every(
          filter =>
            typeof filter === 'object' &&
            filter !== null &&
            typeof (filter as Record<string, unknown>)['field'] === 'string' &&
            typeof (filter as Record<string, unknown>)['value'] === 'string' &&
            ((filter as Record<string, unknown>)['operator'] === undefined ||
              ['contains', 'startsWith', 'endsWith', 'eq', 'in'].includes(
                String((filter as Record<string, unknown>)['operator'])
              )) &&
            ((filter as Record<string, unknown>)['selectedValues'] === undefined ||
              (Array.isArray((filter as Record<string, unknown>)['selectedValues']) &&
                ((filter as Record<string, unknown>)['selectedValues'] as unknown[]).every(
                  selected => typeof selected === 'string'
                )))
        ))) &&
    (state['searchText'] === undefined || typeof state['searchText'] === 'string') &&
    (state['hiddenColumns'] === undefined ||
      (Array.isArray(state['hiddenColumns']) && state['hiddenColumns'].every(field => typeof field === 'string'))) &&
    (pinned === undefined ||
      (typeof pinned === 'object' &&
        pinned !== null &&
        !Array.isArray(pinned) &&
        Object.values(pinned).every(pin => pin === 'left' || pin === 'right' || pin === null)))
  );
}

export function readSavedGridState(key: string): SavedGridState | null {
  if (!key || typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return null;
  }
  try {
    const saved = localStorage.getItem(`ngx_grid_state_${key}`);
    if (!saved) return null;
    const parsed: unknown = JSON.parse(saved);
    if (!isSavedGridState(parsed)) {
      console.warn('Invalid saved grid state; persisted values were ignored');
      return null;
    }
    return parsed;
  } catch (e) {
    console.warn('Failed to load grid state from localStorage', e);
    return null;
  }
}

export function writeSavedGridState(key: string, state: SavedGridState): void {
  if (!key || typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(`ngx_grid_state_${key}`, JSON.stringify(state));
  } catch (e) {
    console.warn('Failed to save grid state to localStorage', e);
  }
}
