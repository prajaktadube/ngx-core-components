import type { GridCellValidator, GridColumnDef, GridConditionalFormatRule } from '../models';

/**
 * Validate a cell draft value against column validators.
 * Returns the first failing error message, or null when valid.
 */
export function validateCellValue<T extends object>(value: unknown, row: T, column: GridColumnDef<T>): string | null {
  const validators: GridCellValidator[] = column.validators ?? [];
  if (validators.length === 0) return null;

  const isEmpty = value === null || value === undefined || String(value).trim() === '';
  for (const v of validators) {
    switch (v.type) {
      case 'required':
        if (isEmpty) return v.message;
        break;
      case 'min':
        if (!isEmpty && Number(value) < Number(v.value)) return v.message;
        break;
      case 'max':
        if (!isEmpty && Number(value) > Number(v.value)) return v.message;
        break;
      case 'minLength':
        if (!isEmpty && String(value).length < Number(v.value)) return v.message;
        break;
      case 'maxLength':
        if (!isEmpty && String(value).length > Number(v.value)) return v.message;
        break;
      case 'pattern': {
        if (!isEmpty && v.value) {
          const re = v.value instanceof RegExp ? v.value : new RegExp(String(v.value));
          if (!re.test(String(value))) return v.message;
        }
        break;
      }
      case 'custom':
        if (v.validate && !v.validate(value, row as Record<string, unknown>)) return v.message;
        break;
    }
  }
  return null;
}

/**
 * Evaluate conditional formatting rules for a cell and return matching CSS class names.
 */
export function resolveConditionalFormatClasses<T extends object>(
  value: unknown,
  row: T,
  field: string,
  rules: GridConditionalFormatRule<T>[]
): string {
  if (!rules || rules.length === 0) return '';
  const classes: string[] = [];

  for (const rule of rules) {
    if (rule.field !== field && rule.field !== '*') continue;
    let matched = false;
    switch (rule.operator) {
      case 'gt':
        matched = Number(value) > Number(rule.value);
        break;
      case 'gte':
        matched = Number(value) >= Number(rule.value);
        break;
      case 'lt':
        matched = Number(value) < Number(rule.value);
        break;
      case 'lte':
        matched = Number(value) <= Number(rule.value);
        break;
      case 'eq':
        matched = String(value ?? '') === String(rule.value ?? '');
        break;
      case 'neq':
        matched = String(value ?? '') !== String(rule.value ?? '');
        break;
      case 'contains':
        matched = String(value ?? '')
          .toLowerCase()
          .includes(String(rule.value ?? '').toLowerCase());
        break;
      case 'custom':
        matched = rule.predicate ? rule.predicate(value, row) : false;
        break;
    }
    if (matched) classes.push(rule.className);
  }
  return classes.join(' ');
}
