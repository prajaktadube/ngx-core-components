import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ButtonComponent } from 'ngx-core-components/buttons';
import { DataGridComponent } from 'ngx-core-components/grid';
import {
  DatePickerComponent,
  DropdownComponent,
  FormBuilderComponent,
  TextBoxComponent,
} from 'ngx-core-components/inputs';
import { TabComponent, TabStripComponent } from 'ngx-core-components/layout';
import { DialogService } from 'ngx-core-components/dialog';
import {
  NgxButtonHarness,
  NgxComponentTestHarness,
  NgxDataGridHarness,
  NgxDatePickerHarness,
  NgxDialogHarness,
  NgxDropdownHarness,
  NgxFormBuilderHarness,
  NgxTabStripHarness,
  NgxTextBoxHarness,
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

@Component({
  standalone: true,
  imports: [TabStripComponent, TabComponent],
  template: `
    <ngx-tab-strip>
      <ngx-tab title="First">First Content</ngx-tab>
      <ngx-tab title="Second">Second Content</ngx-tab>
    </ngx-tab-strip>
  `,
})
class SampleTabsHostComponent {}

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

  it('NgxButtonHarness, NgxTextBoxHarness, and NgxTabStripHarness drive UI interactions', () => {
    const btnFixture = TestBed.createComponent(ButtonComponent);
    const btnHarness = new NgxButtonHarness(btnFixture);
    btnHarness.setInput('loading', true);
    btnHarness.detectChanges();
    expect(btnHarness.isLoading()).toBeTrue();
    expect(btnHarness.isDisabled()).toBeTrue();

    const tbFixture = TestBed.createComponent(TextBoxComponent);
    const tbHarness = new NgxTextBoxHarness(tbFixture);
    tbHarness.detectChanges();
    tbHarness.setValue('Enterprise');
    expect(tbHarness.getValue()).toBe('Enterprise');

    const tabsFixture = TestBed.createComponent(SampleTabsHostComponent);
    const tabsHarness = new NgxTabStripHarness(tabsFixture);
    tabsHarness.detectChanges();
    expect(tabsHarness.getTabTitles()).toEqual(['First', 'Second']);
    tabsHarness.selectTab('Second');
    expect(tabsHarness.getActiveTabTitle()).toBe('Second');
  });
});
