import { TestBed } from '@angular/core/testing';
import { DataGridComponent } from './data-grid.component';
import { resolveConditionalFormatClasses, validateCellValue } from './utils/grid-validation.util';
import type { GridColumnDef } from './models';

describe('DataGridComponent enterprise features', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DataGridComponent],
    }).compileComponents();
  });

  it('validates cell values and evaluates conditional formatting rules', () => {
    const col: GridColumnDef<Record<string, unknown>> = {
      field: 'salary',
      title: 'Salary',
      validators: [
        { type: 'required', message: 'Required' },
        { type: 'min', value: 30000, message: 'Too low' },
      ],
    };
    expect(validateCellValue('', { salary: '' }, col)).toBe('Required');
    expect(validateCellValue(20000, { salary: 20000 }, col)).toBe('Too low');
    expect(validateCellValue(90000, { salary: 90000 }, col)).toBeNull();

    const cls = resolveConditionalFormatClasses(130000, { salary: 130000 }, 'salary', [
      { field: 'salary', operator: 'gte', value: 120000, className: 'cf-positive' },
    ]);
    expect(cls).toBe('cf-positive');
  });

  it('enforces inline validation, tracks batch edits, and supports discard/save', () => {
    const fixture = TestBed.createComponent(DataGridComponent<Record<string, unknown>>);
    const component = fixture.componentInstance;
    const savedSpy = jasmine.createSpy('batchSave');
    const validationSpy = jasmine.createSpy('validationError');
    component.batchSave.subscribe(savedSpy);
    component.validationError.subscribe(validationSpy);

    const rows = [
      { id: 1, name: 'Alice', salary: 100000 },
      { id: 2, name: 'Bob', salary: 75000 },
    ];
    fixture.componentRef.setInput('columns', [
      {
        field: 'name',
        title: 'Name',
        editable: true,
        validators: [{ type: 'required', message: 'Name required' }],
      },
      { field: 'salary', title: 'Salary', editable: true },
    ]);
    fixture.componentRef.setInput('data', rows);
    fixture.componentRef.setInput('editable', true);
    fixture.componentRef.setInput('batchEdit', true);
    fixture.detectChanges();

    // Fails validation on empty required name
    component.beginEdit(rows[0], 0);
    component.updateDraft('name', '');
    component.saveEdit(rows[0], 0);
    expect(validationSpy).toHaveBeenCalled();
    expect(rows[0]['name']).toBe('Alice');

    // Valid edit queues in batch changeset
    component.updateDraft('name', 'Alice Cooper');
    component.saveEdit(rows[0], 0);
    expect(component.batchDirtyCount()).toBe(1);

    // Discard rolls back
    component.discardBatchEdits();
    expect(component.batchDirtyCount()).toBe(0);
    expect(rows[0]['name']).toBe('Alice');

    // Re-edit and commit batch
    component.beginEdit(rows[0], 0);
    component.updateDraft('name', 'Alice V2');
    component.saveEdit(rows[0], 0);
    component.commitBatchEdits();
    expect(savedSpy).toHaveBeenCalledTimes(1);
    expect(component.batchDirtyCount()).toBe(0);
  });

  it('supports header inline filter, active filter chips, saved views, skeleton, and error retry', () => {
    const fixture = TestBed.createComponent(DataGridComponent<Record<string, unknown>>);
    const component = fixture.componentInstance;
    const retrySpy = jasmine.createSpy('retryLoad');
    component.retryLoad.subscribe(retrySpy);

    fixture.componentRef.setInput('columns', [
      { field: 'name', title: 'Name', filterable: true },
      { field: 'status', title: 'Status', filterable: true, columnType: 'enum', enumValues: ['Active', 'Inactive'] },
    ]);
    fixture.componentRef.setInput('data', [
      { id: 1, name: 'Alice', status: 'Active' },
      { id: 2, name: 'Bob', status: 'Inactive' },
    ]);
    fixture.componentRef.setInput('showHeaderFilterRow', true);
    fixture.componentRef.setInput('showSavedViews', true);
    fixture.componentRef.setInput('errorMessage', 'HTTP 500');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('HTTP 500');
    component.retryLoad.emit();
    expect(retrySpy).toHaveBeenCalled();

    component.onHeaderInlineFilter('name', 'Alice');
    expect(component.activeFilterChips().length).toBe(1);
    component.onSaveViewPreset('Only Alice');
    expect(component.savedViews().length).toBe(1);

    component.removeFilterChip('name');
    expect(component.activeFilterChips().length).toBe(0);

    component.onApplyViewPreset(component.savedViews()[0].id);
    expect(component.activeFilterChips().length).toBe(1);

    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.grid-skeleton-row').length).toBe(5);
  });

  it('computes totalTableWidth so sticky pinned columns never overlap on narrow viewports', () => {
    const fixture = TestBed.createComponent(DataGridComponent<Record<string, unknown>>);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('columns', [
      { field: 'id', title: 'ID', width: 100, pinned: 'left' },
      { field: 'name', title: 'Name', width: 200 },
      { field: 'salary', title: 'Salary', width: 120, pinned: 'right' },
    ]);
    fixture.componentRef.setInput('selectable', true);
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();

    // 44 (select) + 100 + 200 + 120 + 120 (actions) = 584
    expect(component.totalTableWidth()).toBe(584);
  });
});
