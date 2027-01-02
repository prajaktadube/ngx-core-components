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

/**
 * Typed test harness for `ButtonComponent`.
 */
export class NgxButtonHarness<T = unknown> extends NgxComponentTestHarness<T> {
  getText(): string {
    return this.query<HTMLElement>('button.ngx-btn .btn-text')?.textContent?.trim() ?? '';
  }

  isDisabled(): boolean {
    return Boolean(this.query<HTMLButtonElement>('button.ngx-btn')?.disabled);
  }

  isLoading(): boolean {
    return this.query('button.ngx-btn.btn-loading') !== null;
  }

  click(): void {
    this.query<HTMLButtonElement>('button.ngx-btn')?.click();
    this.detectChanges();
  }
}

/**
 * Typed test harness for `TextBoxComponent`.
 */
export class NgxTextBoxHarness<T = unknown> extends NgxComponentTestHarness<T> {
  getValue(): string {
    return this.query<HTMLInputElement>('input.ngx-textbox-input')?.value ?? '';
  }

  setValue(value: string): void {
    const input = this.query<HTMLInputElement>('input.ngx-textbox-input');
    if (!input) return;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    this.detectChanges();
  }

  clear(): void {
    this.query<HTMLButtonElement>('button.ngx-textbox-clear')?.click();
    this.detectChanges();
  }

  hasError(): boolean {
    return this.query('.ngx-textbox.has-error') !== null;
  }
}

/**
 * Typed test harness for `MultiSelectComponent`.
 */
export class NgxMultiSelectHarness<T = unknown> extends NgxComponentTestHarness<T> {
  isOpen(): boolean {
    return this.query('.ms-popup') !== null;
  }

  open(): void {
    if (!this.isOpen()) {
      this.query<HTMLElement>('.ms-trigger')?.click();
      this.detectChanges();
    }
  }

  getSelectedTags(): string[] {
    return this.queryAll<HTMLElement>('.ms-tag').map(el => el.textContent?.replace('✕', '').trim() ?? '');
  }

  toggleOptionByText(label: string): void {
    this.open();
    const item = this.queryAll<HTMLElement>('.ms-list .ms-item').find(el => el.textContent?.includes(label));
    const checkbox = item?.querySelector<HTMLInputElement>('input[type="checkbox"]');
    if (checkbox) {
      checkbox.click();
    } else {
      item?.click();
    }
    this.detectChanges();
  }
}

/**
 * Typed test harness for `TabStripComponent`.
 */
export class NgxTabStripHarness<T = unknown> extends NgxComponentTestHarness<T> {
  getTabTitles(): string[] {
    return this.queryAll<HTMLElement>('button.tab-btn .tab-title').map(el => el.textContent?.trim() ?? '');
  }

  getActiveTabTitle(): string {
    return this.query<HTMLElement>('button.tab-btn.active .tab-title')?.textContent?.trim() ?? '';
  }

  selectTab(title: string): void {
    const tab = this.queryAll<HTMLButtonElement>('button.tab-btn').find(
      btn => btn.querySelector('.tab-title')?.textContent?.trim() === title
    );
    tab?.click();
    this.detectChanges();
  }

  closeTab(title: string): void {
    const item = this.queryAll<HTMLElement>('.tab-item').find(
      el => el.querySelector('.tab-title')?.textContent?.trim() === title
    );
    item?.querySelector<HTMLButtonElement>('button.tab-close-btn')?.click();
    this.detectChanges();
  }
}

/**
 * Typed test harness for `PaginatorComponent`.
 */
export class NgxPaginatorHarness<T = unknown> extends NgxComponentTestHarness<T> {
  getSummaryText(): string {
    return this.query<HTMLElement>('.paginator-summary')?.textContent?.trim() ?? '';
  }

  getCurrentPage(): number {
    return Number(this.query<HTMLElement>('button.page-btn.active')?.textContent?.trim() ?? '1');
  }

  goToPage(page: number): void {
    const btn = this.queryAll<HTMLButtonElement>('button.page-btn').find(b => Number(b.textContent?.trim()) === page);
    btn?.click();
    this.detectChanges();
  }

  nextPage(): void {
    const btns = this.queryAll<HTMLButtonElement>('button.page-btn');
    btns.find(b => b.textContent?.trim() === '›' || b.textContent?.trim() === '‹')?.click();
    this.detectChanges();
  }
}

/**
 * Typed test harness for `StepperComponent`.
 */
export class NgxStepperHarness<T = unknown> extends NgxComponentTestHarness<T> {
  getStepLabels(): string[] {
    return this.queryAll<HTMLElement>('.step-label').map(el => el.textContent?.trim() ?? '');
  }

  getActiveStepLabel(): string {
    return this.query<HTMLElement>('.stepper-step.active .step-label')?.textContent?.trim() ?? '';
  }

  clickNext(): void {
    this.query<HTMLButtonElement>('button.stepper-btn-next')?.click();
    this.detectChanges();
  }

  clickBack(): void {
    this.query<HTMLButtonElement>('button.stepper-btn-back')?.click();
    this.detectChanges();
  }
}

/**
 * Typed test harness for `DrawerComponent`.
 */
export class NgxDrawerHarness<T = unknown> extends NgxComponentTestHarness<T> {
  isOpen(): boolean {
    return this.query('.ngx-drawer-container.open') !== null;
  }

  getTitle(): string {
    return this.query<HTMLElement>('.ngx-drawer-title')?.textContent?.trim() ?? '';
  }

  close(): void {
    this.query<HTMLButtonElement>('button.ngx-drawer-close-btn')?.click();
    this.detectChanges();
  }

  clickBackdrop(): void {
    this.query<HTMLElement>('.ngx-drawer-backdrop')?.click();
    this.detectChanges();
  }
}

/**
 * Typed test harness for `NotificationContainerComponent`.
 */
export class NgxNotificationHarness<T = unknown> extends NgxComponentTestHarness<T> {
  getNotificationTitles(): string[] {
    return this.queryAll<HTMLElement>('.toast-title, .ngx-notification-title').map(el => el.textContent?.trim() ?? '');
  }

  getCount(): number {
    return this.queryAll('.toast-item, .ngx-notification-item').length;
  }

  dismissFirst(): void {
    this.query<HTMLButtonElement>('.toast-close, .ngx-notification-close')?.click();
    this.detectChanges();
  }
}

/**
 * Typed test harness for `FlowEditorComponent`.
 */
export class NgxFlowEditorHarness<T = unknown> extends NgxComponentTestHarness<T> {
  getNodeCount(): number {
    return this.queryAll('.flow-node').length;
  }

  getNodeLabels(): string[] {
    return this.queryAll<HTMLElement>('.flow-node .node-title, .flow-node .st-title').map(
      el => el.textContent?.trim() ?? ''
    );
  }

  getEdgeCount(): number {
    return this.queryAll('.edge-group').length;
  }

  clickToolbarButton(label: string): void {
    const btn = this.queryAll<HTMLButtonElement>('.flow-toolbar button').find(el =>
      el.textContent?.toLowerCase().includes(label.toLowerCase())
    );
    btn?.click();
    this.detectChanges();
  }
}

/**
 * Typed test harness for `QueryBuilderComponent`.
 */
export class NgxQueryBuilderHarness<T = unknown> extends NgxComponentTestHarness<T> {
  getRuleCount(): number {
    return this.queryAll('.qb-rule').length;
  }

  getExportText(): string {
    return this.query<HTMLElement>('.qb-output')?.textContent?.trim() ?? '';
  }

  getValidationBanner(): string | null {
    return this.query<HTMLElement>('.qb-validation-banner')?.textContent?.trim() ?? null;
  }

  selectFormat(label: string): void {
    const tab = this.queryAll<HTMLButtonElement>('.qb-format-tabs button').find(el =>
      el.textContent?.toLowerCase().includes(label.toLowerCase())
    );
    tab?.click();
    this.detectChanges();
  }
}

/**
 * Typed test harness for `DiffViewerComponent`.
 */
export class NgxDiffViewerHarness<T = unknown> extends NgxComponentTestHarness<T> {
  getLayout(): 'split' | 'unified' {
    return this.query('.dv-split') ? 'split' : 'unified';
  }

  getErrorText(): string | null {
    return this.query<HTMLElement>('.dv-error, [role="alert"]')?.textContent?.trim() ?? null;
  }

  clickAction(label: string): void {
    const btn = this.queryAll<HTMLButtonElement>('button').find(el =>
      el.textContent?.toLowerCase().includes(label.toLowerCase())
    );
    btn?.click();
    this.detectChanges();
  }
}
