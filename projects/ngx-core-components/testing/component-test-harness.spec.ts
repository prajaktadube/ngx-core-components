import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DataGridComponent } from 'ngx-core-components/grid';
import { DatePickerComponent, DropdownComponent, FormBuilderComponent } from 'ngx-core-components/inputs';
import { DialogService } from 'ngx-core-components/dialog';
import {
  NgxComponentTestHarness,
  NgxDataGridHarness,
  NgxDatePickerHarness,
  NgxDialogHarness,
  NgxDropdownHarness,
  NgxFormBuilderHarness,
} from './public-api';

@Component({
  standalone: true,
  template: `<div class="sample">{{ label }}</div>`,
})
class SampleHostComponent {
  label = 'Hello';
}

@Component({
  standalone: true,
  template: `<p>Dialog body</p>
    <button type="button">OK</button>`,
})
class SampleDialogContentComponent {}

describe('ngx-core-components/testing harnesses', () => {
  it('NgxComponentTestHarness queries and updates inputs', () => {
    const fixture = TestBed.createComponent(SampleHostComponent);
    const harness = new NgxComponentTestHarness(fixture);
    harness.detectChanges();
    expect(harness.query('.sample')?.textContent?.trim()).toBe('Hello');
  });

  it('NgxDataGridHarness inspects rows, searches, and selects rows', () => {
    const fixture = TestBed.createComponent(DataGridComponent);
    const harness = new NgxDataGridHarness(fixture);
    harness.setInput('columns', [
      { field: 'name', title: 'Name', sortable: true },
      { field: 'role', title: 'Role' },
    ]);
    harness.setInput('data', [
      { id: 1, name: 'Alice', role: 'Engineer' },
      { id: 2, name: 'Bob', role: 'Designer' },
    ]);
    harness.setInput('showGlobalSearch', true);
    harness.setInput('selectable', true);
    harness.detectChanges();

    expect(harness.getHeaderTitles()).toEqual(['Name', 'Role']);
    expect(harness.getRowCount()).toBe(2);
    expect(harness.getCellText(0, 0)).toBe('Alice');

    harness.setGlobalSearch('Bob');
    expect(harness.getRowCount()).toBe(1);
    expect(harness.getCellText(0, 0)).toBe('Bob');
  });

  it('NgxDropdownHarness opens and selects an option', () => {
    const fixture = TestBed.createComponent(DropdownComponent);
    const harness = new NgxDropdownHarness(fixture);
    harness.setInput('options', [
      { label: 'One', value: 1 },
      { label: 'Two', value: 2 },
    ]);
    harness.detectChanges();

    harness.selectOptionByText('Two');
    expect(harness.getSelectedText()).toBe('Two');
    expect(harness.isOpen()).toBeFalse();
  });

  it('NgxDatePickerHarness opens and picks a day', () => {
    const fixture = TestBed.createComponent(DatePickerComponent);
    const harness = new NgxDatePickerHarness(fixture);
    harness.detectChanges();

    harness.selectDay(15);
    expect(harness.getInputValue()).toBeTruthy();
    expect(harness.isOpen()).toBeFalse();
  });

  it('NgxFormBuilderHarness populates fields and submits', async () => {
    const fixture = TestBed.createComponent(FormBuilderComponent);
    const harness = new NgxFormBuilderHarness(fixture);
    const submitSpy = jasmine.createSpy('formSubmit');
    harness.instance.formSubmit.subscribe(submitSpy);
    harness.setInput('fields', [{ key: 'email', label: 'Email', type: 'email', required: true }]);
    harness.detectChanges();

    harness.setFieldValue('email', 'user@example.com');
    harness.submit();
    await fixture.whenStable();
    expect(submitSpy).toHaveBeenCalledWith({ email: 'user@example.com' });
  });

  it('NgxDialogHarness queries global dialog overlay and dismisses via Escape', () => {
    const dialog = TestBed.inject(DialogService);
    const harness = new NgxDialogHarness();
    const ref = dialog.open(SampleDialogContentComponent, { ariaLabel: 'Test modal' });

    expect(harness.isOpen()).toBeTrue();
    expect(harness.getAriaLabel()).toBe('Test modal');
    expect(harness.getTextContent()).toContain('Dialog body');

    harness.pressEscape();
    expect(harness.isOpen()).toBeFalse();
    ref.close();
  });
});
