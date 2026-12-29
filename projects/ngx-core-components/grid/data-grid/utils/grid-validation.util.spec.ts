import { resolveConditionalFormatClasses, validateCellValue } from './grid-validation.util';
import type { GridColumnDef, GridConditionalFormatRule } from '../models';

describe('grid-validation.util', () => {
  const row = { name: 'Alice', age: 25, code: 'AB-12' };

  it('runs all cell validator types and returns first error or null', () => {
    const col: GridColumnDef<typeof row> = {
      field: 'code',
      title: 'Code',
      validators: [
        { type: 'required', message: 'Required' },
        { type: 'minLength', value: 3, message: 'Too short' },
        { type: 'maxLength', value: 6, message: 'Too long' },
        { type: 'pattern', value: '^[A-Z]{2}-\\d+$', message: 'Bad format' },
        { type: 'custom', message: 'Custom fail', validate: v => v !== 'ZZ-99' },
      ],
    };

    expect(validateCellValue('   ', row, col)).toBe('Required');
    expect(validateCellValue('A', row, col)).toBe('Too short');
    expect(validateCellValue('AB-123456', row, col)).toBe('Too long');
    expect(validateCellValue('bad', row, col)).toBe('Bad format');
    expect(validateCellValue('ZZ-99', row, col)).toBe('Custom fail');
    expect(validateCellValue('AB-12', row, col)).toBeNull();

    const numCol: GridColumnDef<typeof row> = {
      field: 'age',
      title: 'Age',
      validators: [
        { type: 'min', value: 18, message: 'Min 18' },
        { type: 'max', value: 65, message: 'Max 65' },
      ],
    };
    expect(validateCellValue(12, row, numCol)).toBe('Min 18');
    expect(validateCellValue(70, row, numCol)).toBe('Max 65');
    expect(validateCellValue(30, row, numCol)).toBeNull();
    expect(validateCellValue('', row, numCol)).toBeNull();
    expect(validateCellValue('x', row, { field: 'name', title: 'Name' })).toBeNull();
  });

  it('resolves conditional formatting classes for all operators and wildcard field', () => {
    const rules: GridConditionalFormatRule<typeof row>[] = [
      { field: 'other', operator: 'eq', value: 'x', className: 'skip' },
      { field: 'age', operator: 'gt', value: 20, className: 'gt20' },
      { field: 'age', operator: 'gte', value: 25, className: 'gte25' },
      { field: 'age', operator: 'lt', value: 30, className: 'lt30' },
      { field: 'age', operator: 'lte', value: 25, className: 'lte25' },
      { field: 'age', operator: 'eq', value: 25, className: 'eq25' },
      { field: 'age', operator: 'neq', value: 99, className: 'neq99' },
      { field: '*', operator: 'contains', value: '2', className: 'has2' },
      { field: 'age', operator: 'custom', className: 'cust', predicate: v => Number(v) % 5 === 0 },
      { field: 'age', operator: 'custom', className: 'no-pred' },
    ];
    expect(resolveConditionalFormatClasses(25, row, 'age', [])).toBe('');
    expect(resolveConditionalFormatClasses(25, row, 'age', rules)).toBe('gt20 gte25 lt30 lte25 eq25 neq99 has2 cust');
  });
});
