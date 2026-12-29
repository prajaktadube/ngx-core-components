import { isSavedGridState, readSavedGridState, writeSavedGridState } from './grid-saved-state.util';

describe('grid-saved-state.util', () => {
  const key = 'test-saved-state-' + Date.now();

  afterEach(() => {
    localStorage.removeItem(`ngx_grid_state_${key}`);
  });

  it('validates well-formed saved grid states and rejects malformed shapes', () => {
    expect(isSavedGridState(null)).toBeFalse();
    expect(isSavedGridState([])).toBeFalse();
    expect(isSavedGridState({})).toBeTrue();
    expect(
      isSavedGridState({
        columnWidths: { name: 180 },
        sortState: { field: 'name', dir: 'asc' },
        sortStates: [{ field: 'age', dir: 'desc' }],
        columnOrder: ['name', 'age'],
        currentPage: 2,
        filters: [{ field: 'name', value: 'a', operator: 'in', selectedValues: ['Alice'] }],
        searchText: 'ali',
        hiddenColumns: ['age'],
        columnPinnedOverrides: { name: 'left', status: 'right', notes: null },
      })
    ).toBeTrue();

    expect(isSavedGridState({ columnWidths: { name: -10 } })).toBeFalse();
    expect(isSavedGridState({ columnWidths: [] })).toBeFalse();
    expect(isSavedGridState({ sortState: { field: 'name', dir: 'up' } })).toBeFalse();
    expect(isSavedGridState({ sortStates: 'bad' })).toBeFalse();
    expect(isSavedGridState({ columnOrder: [123] })).toBeFalse();
    expect(isSavedGridState({ currentPage: 0 })).toBeFalse();
    expect(isSavedGridState({ filters: [{ field: 'name', value: 'x', operator: 'invalid' }] })).toBeFalse();
    expect(isSavedGridState({ filters: [{ field: 'name', value: 'x', selectedValues: [1] }] })).toBeFalse();
    expect(isSavedGridState({ searchText: 42 })).toBeFalse();
    expect(isSavedGridState({ hiddenColumns: [false] })).toBeFalse();
    expect(isSavedGridState({ columnPinnedOverrides: { name: 'center' } })).toBeFalse();
  });

  it('reads, writes, and gracefully ignores invalid JSON or schema in localStorage', () => {
    const warnSpy = spyOn(console, 'warn');
    expect(readSavedGridState('')).toBeNull();
    expect(readSavedGridState(key)).toBeNull();

    writeSavedGridState('', { currentPage: 1 });
    writeSavedGridState(key, { currentPage: 3, searchText: 'hello' });
    expect(readSavedGridState(key)).toEqual({ currentPage: 3, searchText: 'hello' });

    localStorage.setItem(`ngx_grid_state_${key}`, JSON.stringify({ currentPage: -1 }));
    expect(readSavedGridState(key)).toBeNull();
    expect(warnSpy).toHaveBeenCalled();

    localStorage.setItem(`ngx_grid_state_${key}`, '{broken-json');
    expect(readSavedGridState(key)).toBeNull();
  });
});
