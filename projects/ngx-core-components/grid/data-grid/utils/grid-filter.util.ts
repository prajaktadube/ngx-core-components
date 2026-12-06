import { FilterCondition, FilterExpression, GridFilterState } from '../models';

/** Evaluate a single filter condition against a row */
export function evaluateCondition<T extends Record<string, unknown>>(row: T, condition: FilterCondition): boolean {
  const { field, type, value } = condition;
  const cellValue = row[field];

  // Handle empty checks first
  if (type === 'isEmpty') return cellValue === null || cellValue === undefined || cellValue === '';
  if (type === 'isNotEmpty') return cellValue !== null && cellValue !== undefined && cellValue !== '';

  if (cellValue === null || cellValue === undefined) return false;

  const normalizeStr = (v: unknown) => String(v).toLowerCase();
  const asValidDate = (v: unknown): number => {
    const timestamp = v instanceof Date ? v.getTime() : new Date(String(v)).getTime();
    return Number.isFinite(timestamp) ? timestamp : Number.NaN;
  };
  const isDateValue = (v: unknown): boolean =>
    v instanceof Date ||
    (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}(?:$|T)/.test(v) && Number.isFinite(asValidDate(v)));
  const asFiniteNumber = (v: unknown): number => {
    if (typeof v === 'string' && v.trim() === '') return Number.NaN;
    const number = Number(v);
    return Number.isFinite(number) ? number : Number.NaN;
  };

  switch (type) {
    case 'contains':
      return normalizeStr(cellValue).includes(normalizeStr(value));
    case 'eq':
      return cellValue === value || normalizeStr(cellValue) === normalizeStr(value);
    case 'neq':
      return cellValue !== value && normalizeStr(cellValue) !== normalizeStr(value);
    case 'startsWith':
      return normalizeStr(cellValue).startsWith(normalizeStr(value));
    case 'endsWith':
      return normalizeStr(cellValue).endsWith(normalizeStr(value));
    case 'gt':
      return asFiniteNumber(cellValue) > asFiniteNumber(value);
    case 'gte':
      return asFiniteNumber(cellValue) >= asFiniteNumber(value);
    case 'lt':
      return asFiniteNumber(cellValue) < asFiniteNumber(value);
    case 'lte':
      return asFiniteNumber(cellValue) <= asFiniteNumber(value);
    case 'between': {
      const isDate = isDateValue(cellValue) || isDateValue(value) || isDateValue(condition.valueTo);
      const val = isDate ? asValidDate(cellValue) : asFiniteNumber(cellValue);
      const lower = isDate ? asValidDate(value) : asFiniteNumber(value);
      if (condition.valueTo !== undefined) {
        const upper = isDate ? asValidDate(condition.valueTo) : asFiniteNumber(condition.valueTo);
        return (
          Number.isFinite(val) &&
          Number.isFinite(lower) &&
          Number.isFinite(upper) &&
          val >= Math.min(lower, upper) &&
          val <= Math.max(lower, upper)
        );
      }
      if (Array.isArray(value) && value.length === 2) {
        const first = isDate ? asValidDate(value[0]) : asFiniteNumber(value[0]);
        const second = isDate ? asValidDate(value[1]) : asFiniteNumber(value[1]);
        return (
          Number.isFinite(val) &&
          Number.isFinite(first) &&
          Number.isFinite(second) &&
          val >= Math.min(first, second) &&
          val <= Math.max(first, second)
        );
      }
      return false;
    }
    case 'in': {
      if (Array.isArray(value)) {
        return value.some(v => v === cellValue || normalizeStr(v) === normalizeStr(cellValue));
      }
      return false;
    }
    case 'before': {
      const dateCell = asValidDate(cellValue);
      const dateVal = asValidDate(value);
      return Number.isFinite(dateCell) && Number.isFinite(dateVal) && dateCell < dateVal;
    }
    case 'after': {
      const dateCell = asValidDate(cellValue);
      const dateVal = asValidDate(value);
      return Number.isFinite(dateCell) && Number.isFinite(dateVal) && dateCell > dateVal;
    }
    case 'isTrue':
      return cellValue === true || normalizeStr(cellValue) === 'true';
    case 'isFalse':
      return cellValue === false || normalizeStr(cellValue) === 'false';
    default:
      return false;
  }
}

/** Recursively evaluate a filter expression tree (AND/OR groups) */
export function evaluateExpression<T extends Record<string, unknown>>(row: T, expression: FilterExpression): boolean {
  if (!expression.conditions || expression.conditions.length === 0) return true;

  if (expression.operator === 'AND') {
    return expression.conditions.every((item: FilterCondition | FilterExpression) => {
      if ('operator' in item && 'conditions' in item) {
        return evaluateExpression(row, item as FilterExpression);
      }
      return evaluateCondition(row, item as FilterCondition);
    });
  } else {
    return expression.conditions.some((item: FilterCondition | FilterExpression) => {
      if ('operator' in item && 'conditions' in item) {
        return evaluateExpression(row, item as FilterExpression);
      }
      return evaluateCondition(row, item as FilterCondition);
    });
  }
}

/** Apply legacy GridFilterState[] filters (backward-compatible) */
export function applyLegacyFilters<T extends Record<string, unknown>>(data: T[], filters: GridFilterState[]): T[] {
  if (!filters || filters.length === 0) return data;

  return data.filter(row => {
    return filters.every(filter => {
      if (filter.operator === 'in') {
        const selected = filter.selectedValues ?? [];
        const value = row[filter.field];
        const displayValue = value === null || value === undefined || value === '' ? '(Blank)' : String(value);
        return selected.includes(displayValue);
      }
      const condition: FilterCondition = {
        field: filter.field,
        type: (filter.operator as FilterCondition['type']) || 'contains',
        value: filter.value,
      };
      return evaluateCondition(row, condition);
    });
  });
}

/** Apply a FilterExpression tree to a dataset */
export function applyFilterExpression<T extends Record<string, unknown>>(
  data: T[],
  expression: FilterExpression | null
): T[] {
  if (!expression) return data;
  return data.filter(row => evaluateExpression(row, expression));
}

/** Apply global text search across all fields */
export function applyGlobalSearch<T extends Record<string, unknown>>(
  data: T[],
  searchText: string,
  fields?: string[]
): T[] {
  if (!searchText) return data;
  const searchLower = searchText.toLowerCase();

  return data.filter(row => {
    const keys = fields || Object.keys(row);
    return keys.some(key => {
      const val = row[key];
      if (val === null || val === undefined) return false;
      return String(val).toLowerCase().includes(searchLower);
    });
  });
}
