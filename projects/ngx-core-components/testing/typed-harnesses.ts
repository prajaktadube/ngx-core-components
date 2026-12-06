import type { ComponentFixture } from '@angular/core/testing';
import { NgxComponentTestHarness } from './component-test-harness';

/**
 * Typed test harness for `DataGridComponent`.
 */
export class NgxDataGridHarness<T = unknown> extends NgxComponentTestHarness<T> {
  getRowCount(): number {
    return this.queryAll('tbody tr.grid-row').length;
  }

  getHeaderTitles(): string[] {
    return this.queryAll<HTMLElement>('thead .th-text').map(el => el.textContent?.trim() ?? '');
  }

  getCellText(rowIndex: number, colIndex: number): string {
    const rows = this.queryAll('tbody tr.grid-row');
    const row = rows[rowIndex];
    if (!row) return '';
    const cells = Array.from(
      row.querySelectorAll<HTMLElement>(
        'td.grid-td:not(.grid-td-check):not(.grid-td-toggle):not(.grid-td-reorder):not(.grid-actions)'
      )
    );
    return cells[colIndex]?.textContent?.trim() ?? '';
  }

  setGlobalSearch(query: string): void {
    const input = this.query<HTMLInputElement>('input.grid-search-input');
    if (!input) return;
    input.value = query;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    this.detectChanges();
  }

  clickSort(columnTitle: string): void {
    const headers = this.queryAll<HTMLElement>('thead th.grid-th');
    const target = headers.find(h => h.querySelector('.th-text')?.textContent?.trim() === columnTitle);
    target?.click();
    this.detectChanges();
  }

  selectRow(rowIndex: number): void {
    const rows = this.queryAll('tbody tr.grid-row');
    const checkbox = rows[rowIndex]?.querySelector<HTMLInputElement>('td.grid-td-check input[type="checkbox"]');
    if (!checkbox) return;
    checkbox.click();
    this.detectChanges();
  }

  toggleSelectAll(): void {
    const checkbox = this.query<HTMLInputElement>('thead th.grid-th-check input[type="checkbox"]');
    checkbox?.click();
    this.detectChanges();
  }

  clickUndo(): void {
    this.query<HTMLButtonElement>('button[aria-label="Undo edit"]')?.click();
    this.detectChanges();
  }

  clickRedo(): void {
    this.query<HTMLButtonElement>('button[aria-label="Redo edit"]')?.click();
    this.detectChanges();
  }

  isLoading(): boolean {
    return this.query('.ngx-data-grid.loading') !== null;
  }
}

/**
 * Typed test harness for `DropdownComponent`.
 */
export class NgxDropdownHarness<T = unknown> extends NgxComponentTestHarness<T> {
  isOpen(): boolean {
    return this.query('.ngx-dropdown-popup[role="listbox"]') !== null;
  }

  getSelectedText(): string {
    return this.query<HTMLElement>('.ngx-dropdown-trigger .trigger-text')?.textContent?.trim() ?? '';
  }

  open(): void {
    if (!this.isOpen()) {
      this.query<HTMLElement>('.ngx-dropdown-trigger')?.click();
      this.detectChanges();
    }
  }

  close(): void {
    if (this.isOpen()) {
      this.query<HTMLElement>('.ngx-dropdown-trigger')?.click();
      this.detectChanges();
    }
  }

  getOptionLabels(): string[] {
    return this.queryAll<HTMLElement>('.ngx-dropdown-popup .popup-item').map(el => el.textContent?.trim() ?? '');
  }

  setFilter(query: string): void {
    this.open();
    const input = this.query<HTMLInputElement>('input.popup-search-input');
    if (!input) return;
    input.value = query;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    this.detectChanges();
  }

  selectOptionByText(label: string): void {
    this.open();
    const item = this.queryAll<HTMLElement>('.ngx-dropdown-popup .popup-item').find(
      el => el.textContent?.trim() === label
    );
    item?.click();
    this.detectChanges();
  }
}

/**
 * Typed test harness for `DatePickerComponent`.
 */
export class NgxDatePickerHarness<T = unknown> extends NgxComponentTestHarness<T> {
  isOpen(): boolean {
    return this.query('.ngx-date-popover') !== null;
  }

  getInputValue(): string {
    return this.query<HTMLInputElement>('input.ngx-date-input')?.value ?? '';
  }

  open(): void {
    if (!this.isOpen()) {
      this.query<HTMLElement>('.ngx-date-wrap')?.click();
      this.detectChanges();
    }
  }

  getMonthYearTitle(): string {
    return this.query<HTMLElement>('.cal-title')?.textContent?.trim() ?? '';
  }

  selectDay(dayNumber: number): void {
    this.open();
    const cell = this.queryAll<HTMLButtonElement>('button.day-cell:not(.other-month)').find(
      btn => Number(btn.textContent?.trim()) === dayNumber
    );
    cell?.click();
    this.detectChanges();
  }

  selectPreset(label: string): void {
    this.open();
    const chip = this.queryAll<HTMLButtonElement>('button.preset-chip').find(btn => btn.textContent?.trim() === label);
    chip?.click();
    this.detectChanges();
  }

  clear(): void {
    this.query<HTMLButtonElement>('button.ngx-date-clear')?.click();
    this.detectChanges();
  }
}

/**
 * Typed test harness for `DialogService` / `DialogContainerComponent`.
 * Queries `document.body` because `DialogService` mounts `<ngx-dialog-host>` globally.
 */
export class NgxDialogHarness {
  constructor(private readonly doc: Document = document) {}

  isOpen(): boolean {
    return this.getPanel() !== null;
  }

  getHost(): HTMLElement | null {
    return this.doc.querySelector<HTMLElement>('ngx-dialog-host');
  }

  getPanel(): HTMLElement | null {
    return this.doc.querySelector<HTMLElement>('ngx-dialog-host .ngx-dialog-panel[role="dialog"]');
  }

  getAriaLabel(): string | null {
    return this.getPanel()?.getAttribute('aria-label') ?? null;
  }

  getTextContent(): string {
    return this.getPanel()?.textContent?.trim() ?? '';
  }

  clickBackdrop(): void {
    this.doc.querySelector<HTMLElement>('ngx-dialog-host .ngx-dialog-backdrop')?.click();
  }

  pressEscape(): void {
    this.doc.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  }
}

/**
 * Typed test harness for `FormBuilderComponent`.
 */
export class NgxFormBuilderHarness<T = unknown> extends NgxComponentTestHarness<T> {
  constructor(fixture: ComponentFixture<T>) {
    super(fixture);
  }

  getSchemaErrors(): string[] {
    return this.queryAll<HTMLElement>('ul.form-schema-errors li').map(el => el.textContent?.trim() ?? '');
  }

  getFieldErrors(): string[] {
    return this.queryAll<HTMLElement>('.field-error[role="alert"]').map(el => el.textContent?.trim() ?? '');
  }

  getVisibleFieldIds(): string[] {
    return this.queryAll<HTMLElement>('.form-field-wrap [id]').map(el => el.id);
  }

  setFieldValue(fieldKey: string, value: string | boolean): void {
    const control = this.query<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(`#${fieldKey}`);
    if (!control) return;
    if (control instanceof HTMLInputElement && control.type === 'checkbox') {
      control.checked = Boolean(value);
      control.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (control instanceof HTMLSelectElement) {
      control.value = String(value);
      control.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      control.value = String(value);
      control.dispatchEvent(new Event('input', { bubbles: true }));
    }
    this.detectChanges();
  }

  clickNextStep(): void {
    const btns = this.queryAll<HTMLButtonElement>('nav.form-step-actions button');
    btns[btns.length - 1]?.click();
    this.detectChanges();
  }

  clickPreviousStep(): void {
    const btns = this.queryAll<HTMLButtonElement>('nav.form-step-actions button');
    btns[0]?.click();
    this.detectChanges();
  }

  submit(): void {
    const btn = this.query<HTMLButtonElement>('.form-actions button.submit-btn');
    if (btn) {
      btn.click();
    } else {
      this.query<HTMLFormElement>('form.ngx-form-builder')?.dispatchEvent(new Event('submit', { bubbles: true }));
    }
    this.detectChanges();
  }
}
