import {
  applyFilterExpression,
  applyGlobalSearch,
  applyLegacyFilters,
  evaluateCondition,
  evaluateExpression,
} from './grid-filter.util';

describe('grid-filter.util', () => {
  const rows: Record<string, unknown>[] = [
    { name: 'Alice', score: 90, date: '2026-01-10', active: true, note: '' },
    { name: 'Bob', score: 50, date: new Date('2026-02-15'), active: false, note: null },
    { name: 'Carol', score: 75, date: '2026-03-20', active: 'true', note: 'VIP' },
  ];

  it('evaluates string, empty, boolean, and unknown condition operators', () => {
    expect(evaluateCondition(rows[0], { field: 'note', type: 'isEmpty', value: '' })).toBeTrue();
    expect(evaluateCondition(rows[1], { field: 'note', type: 'isEmpty', value: '' })).toBeTrue();
    expect(evaluateCondition(rows[2], { field: 'note', type: 'isNotEmpty', value: '' })).toBeTrue();
    expect(evaluateCondition(rows[1], { field: 'note', type: 'contains', value: 'x' })).toBeFalse();
    expect(evaluateCondition(rows[0], { field: 'name', type: 'contains', value: 'lic' })).toBeTrue();
    expect(evaluateCondition(rows[0], { field: 'name', type: 'eq', value: 'alice' })).toBeTrue();
    expect(evaluateCondition(rows[0], { field: 'name', type: 'neq', value: 'bob' })).toBeTrue();
    expect(evaluateCondition(rows[0], { field: 'name', type: 'startsWith', value: 'al' })).toBeTrue();
    expect(evaluateCondition(rows[0], { field: 'name', type: 'endsWith', value: 'ce' })).toBeTrue();
    expect(evaluateCondition(rows[0], { field: 'active', type: 'isTrue', value: '' })).toBeTrue();
    expect(evaluateCondition(rows[2], { field: 'active', type: 'isTrue', value: '' })).toBeTrue();
    expect(evaluateCondition(rows[1], { field: 'active', type: 'isFalse', value: '' })).toBeTrue();
    expect(evaluateCondition(rows[0], { field: 'name', type: 'unknown' as never, value: 'a' })).toBeFalse();
  });

  it('evaluates numeric, in, between, before, and after conditions', () => {
    expect(evaluateCondition(rows[0], { field: 'score', type: 'gt', value: 80 })).toBeTrue();
    expect(evaluateCondition(rows[0], { field: 'score', type: 'gte', value: 90 })).toBeTrue();
    expect(evaluateCondition(rows[1], { field: 'score', type: 'lt', value: 60 })).toBeTrue();
    expect(evaluateCondition(rows[1], { field: 'score', type: 'lte', value: 50 })).toBeTrue();
    expect(evaluateCondition(rows[0], { field: 'score', type: 'gt', value: '   ' })).toBeFalse();

    expect(evaluateCondition(rows[2], { field: 'score', type: 'between', value: 60, valueTo: 80 })).toBeTrue();
    expect(evaluateCondition(rows[2], { field: 'score', type: 'between', value: [80, 60] })).toBeTrue();
    expect(evaluateCondition(rows[2], { field: 'score', type: 'between', value: 60 })).toBeFalse();
    expect(
      evaluateCondition(rows[1], { field: 'date', type: 'between', value: '2026-02-01', valueTo: '2026-02-28' })
    ).toBeTrue();
    expect(
      evaluateCondition(rows[0], { field: 'date', type: 'between', value: ['2026-01-01', '2026-01-31'] })
    ).toBeTrue();

    expect(evaluateCondition(rows[0], { field: 'name', type: 'in', value: ['alice', 'dave'] })).toBeTrue();
    expect(evaluateCondition(rows[0], { field: 'name', type: 'in', value: 'alice' })).toBeFalse();

    expect(evaluateCondition(rows[0], { field: 'date', type: 'before', value: '2026-02-01' })).toBeTrue();
    expect(evaluateCondition(rows[2], { field: 'date', type: 'after', value: '2026-03-01' })).toBeTrue();
    expect(evaluateCondition(rows[0], { field: 'date', type: 'before', value: 'invalid-date' })).toBeFalse();
  });

  it('evaluates nested AND/OR expressions, legacy filters, and global search', () => {
    expect(evaluateExpression(rows[0], { operator: 'AND', conditions: [] })).toBeTrue();
    const expr = {
      operator: 'AND' as const,
      conditions: [
        { field: 'score', type: 'gte' as const, value: 70 },
        {
          operator: 'OR' as const,
          conditions: [
            { field: 'name', type: 'eq' as const, value: 'Alice' },
            { field: 'note', type: 'eq' as const, value: 'VIP' },
          ],
        },
      ],
    };
    expect(applyFilterExpression(rows, null).length).toBe(3);
    expect(applyFilterExpression(rows, expr).map(r => r['name'])).toEqual(['Alice', 'Carol']);
    expect(
      evaluateExpression(rows[1], {
        operator: 'OR',
        conditions: [
          {
            operator: 'AND',
            conditions: [{ field: 'name', type: 'eq', value: 'Bob' }],
          },
        ],
      })
    ).toBeTrue();

    expect(applyLegacyFilters(rows, [])).toEqual(rows);
    expect(
      applyLegacyFilters(rows, [{ field: 'note', value: '', operator: 'in', selectedValues: ['(Blank)'] }]).length
    ).toBe(2);
    expect(applyLegacyFilters(rows, [{ field: 'name', value: 'car' }]).map(r => r['name'])).toEqual(['Carol']);

    expect(applyGlobalSearch(rows, '')).toEqual(rows);
    expect(applyGlobalSearch(rows, 'vip', ['note']).map(r => r['name'])).toEqual(['Carol']);
    expect(applyGlobalSearch(rows, 'alice').map(r => r['name'])).toEqual(['Alice']);
  });
});
