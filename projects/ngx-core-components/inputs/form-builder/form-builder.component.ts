import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, input, output, signal, untracked } from '@angular/core';
import { NGX_CORE_I18N, type NgxCoreI18n } from 'ngx-core-components/i18n';
import { AutocompleteComponent } from '../autocomplete/autocomplete.component';
import { DateRangePickerComponent } from '../date-range-picker/date-range-picker.component';
import { type DropdownOption } from '../dropdown/dropdown.component';
import { FileUploadComponent } from '../file-upload/file-upload.component';
import { MultiSelectComponent } from '../multi-select/multi-select.component';
import { RatingComponent } from '../rating/rating.component';
import { SegmentedControlComponent, type SegmentedOption } from '../segmented-control/segmented-control.component';
import { SignaturePadComponent } from '../signature-pad/signature-pad.component';
import { SliderComponent } from '../slider/slider.component';
import { TagInputComponent } from '../tag-input/tag-input.component';

export interface FormBuilderOption {
  label: string;
  value: string | number | boolean;
}

export interface FormBuilderCondition {
  field: string;
  operator: 'eq' | 'neq' | 'contains' | 'gt' | 'lt' | 'isTrue' | 'isFalse';
  value?: unknown;
  action: 'show' | 'hide' | 'enable' | 'disable';
}

export interface FormBuilderField {
  key: string;
  label: string;
  type?:
    | 'text'
    | 'email'
    | 'password'
    | 'number'
    | 'textarea'
    | 'select'
    | 'checkbox'
    | 'date'
    | 'date-range'
    | 'time'
    | 'file-upload'
    | 'multi-select'
    | 'rating'
    | 'color-picker'
    | 'switch'
    | 'segmented-control'
    | 'signature-pad'
    | 'slider'
    | 'range'
    | 'autocomplete'
    | 'tag-input'
    | 'section';
  placeholder?: string;
  required?: boolean;
  requiredMessage?: string;
  disabled?: boolean;
  options?: FormBuilderOption[];
  value?: unknown;
  min?: number | string;
  max?: number | string;
  step?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  patternMessage?: string;
  matchField?: string;
  matchFieldMessage?: string;
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
  colSpan?: number; // 1 to 12 column span
  conditions?: FormBuilderCondition[];
  hint?: string;
  formStep?: number;
  stepTitle?: string;
  asyncValidator?: (value: unknown, formValue: Readonly<Record<string, unknown>>) => Promise<string | null>;
}

export function findSchemaErrors(fields: FormBuilderField[], translations: NgxCoreI18n['formBuilder']): string[] {
  const fieldKeys = new Set<string>();
  const errors: string[] = [];

  for (const field of fields) {
    if (fieldKeys.has(field.key)) {
      errors.push(translations.duplicateFieldKey(field.key));
    }
    fieldKeys.add(field.key);
  }

  const dependencies = new Map<string, string[]>();
  for (const field of fields) {
    if (!dependencies.has(field.key)) dependencies.set(field.key, []);
    for (const condition of field.conditions ?? []) {
      if (!fieldKeys.has(condition.field)) {
        errors.push(translations.missingConditionField(field.key, condition.field));
      } else {
        dependencies.get(field.key)?.push(condition.field);
      }
    }
  }

  const visited = new Set<string>();
  const activePath: string[] = [];
  const cycleFields = new Set<string>();
  const visit = (key: string): void => {
    if (visited.has(key)) return;
    activePath.push(key);
    for (const dependency of dependencies.get(key) ?? []) {
      const cycleStart = activePath.indexOf(dependency);
      if (cycleStart !== -1) {
        activePath.slice(cycleStart).forEach(cycleKey => cycleFields.add(cycleKey));
      } else {
        visit(dependency);
      }
    }
    activePath.pop();
    visited.add(key);
  };
  for (const key of dependencies.keys()) visit(key);

  if (cycleFields.size > 0) {
    errors.push(translations.conditionCycle([...cycleFields].join(', ')));
  }
  return errors;
}

@Component({
  selector: 'ngx-form-builder',
  standalone: true,
  imports: [
    CommonModule,
    MultiSelectComponent,
    AutocompleteComponent,
    DateRangePickerComponent,
    FileUploadComponent,
    RatingComponent,
    SegmentedControlComponent,
    SignaturePadComponent,
    SliderComponent,
    TagInputComponent,
  ],
  template: `
    <form class="ngx-form-builder" [attr.dir]="activeI18n().dir || 'ltr'" (submit)="submit($event)">
      @if (schemaErrors().length > 0) {
        <ul class="form-schema-errors" role="alert">
          @for (error of schemaErrors(); track error) {
            <li>{{ error }}</li>
          }
        </ul>
      }

      @if (steps().length > 1) {
        <div class="form-step-header" role="list" [attr.aria-label]="activeI18n().formBuilder.steps">
          @for (step of steps(); track step; let idx = $index) {
            <button
              type="button"
              class="step-chip"
              [class.active]="idx === stepIndex()"
              [class.completed]="idx < stepIndex()"
              (click)="goToStep(idx)"
            >
              <span class="step-num">{{ idx + 1 }}</span>
              <span class="step-name">{{ stepTitleFor(step, idx) }}</span>
            </button>
          }
        </div>
      }

      <div class="form-grid">
        @for (field of currentStepFields(); track field.key) {
          @if (field.type === 'section') {
            <div class="form-section-header" [style.grid-column]="'span ' + (field.colSpan || 12)">
              <h4>{{ field.label }}</h4>
              @if (field.hint) {
                <p>{{ field.hint }}</p>
              }
            </div>
          } @else {
            <div
              class="form-field-wrap"
              [style.grid-column]="'span ' + (field.colSpan || 12)"
              [class.checkbox-field]="field.type === 'checkbox'"
            >
              @if (field.type !== 'checkbox' && field.type !== 'switch') {
                <label class="field-label" [attr.for]="field.key">
                  {{ field.label }}
                  @if (field.required) {
                    <strong class="req-star">*</strong>
                  }
                </label>
              }

              @switch (field.type || 'text') {
                @case ('textarea') {
                  <textarea
                    [id]="field.key"
                    [placeholder]="field.placeholder || ''"
                    [required]="field.required || false"
                    [disabled]="isFieldDisabled(field)"
                    [value]="valueFor(field.key)"
                    (input)="updateValue(field.key, $any($event.target).value)"
                  ></textarea>
                }
                @case ('select') {
                  <select
                    [id]="field.key"
                    [required]="field.required || false"
                    [disabled]="isFieldDisabled(field)"
                    [value]="valueFor(field.key)"
                    (change)="updateValue(field.key, readOptionValue(field, $any($event.target).value))"
                  >
                    <option value="" [selected]="valueFor(field.key) === ''">
                      {{ activeI18n().dropdown.selectPlaceholder }}
                    </option>
                    @for (option of field.options || []; track option.value) {
                      <option [value]="option.value" [selected]="'' + option.value === '' + valueFor(field.key)">
                        {{ option.label }}
                      </option>
                    }
                  </select>
                }
                @case ('multi-select') {
                  <ngx-multi-select
                    [options]="dropdownOptionsFor(field)"
                    [values]="arrayValueFor(field.key)"
                    [placeholder]="field.placeholder || null"
                    [disabled]="isFieldDisabled(field)"
                    [filterable]="true"
                    (valuesChange)="updateValue(field.key, $event)"
                  />
                }
                @case ('autocomplete') {
                  <ngx-autocomplete
                    [options]="dropdownOptionsFor(field)"
                    [value]="valueFor(field.key)"
                    [placeholder]="field.placeholder || null"
                    [disabled]="isFieldDisabled(field)"
                    (valueChange)="updateValue(field.key, $event)"
                  />
                }
                @case ('segmented-control') {
                  <ngx-segmented-control
                    [options]="segmentedOptionsFor(field)"
                    [value]="valueFor(field.key) || null"
                    [disabled]="isFieldDisabled(field)"
                    (valueChange)="updateValue(field.key, $event)"
                  />
                }
                @case ('checkbox') {
                  <label class="checkbox-label">
                    <input
                      type="checkbox"
                      [id]="field.key"
                      [checked]="!!valueFor(field.key)"
                      [required]="field.required || false"
                      [disabled]="isFieldDisabled(field)"
                      (change)="updateValue(field.key, $any($event.target).checked)"
                    />
                    <span class="field-label">
                      {{ field.label }}
                      @if (field.required) {
                        <strong class="req-star">*</strong>
                      }
                    </span>
                  </label>
                }
                @case ('switch') {
                  <label class="switch-wrap">
                    <input
                      type="checkbox"
                      [id]="field.key"
                      [checked]="!!valueFor(field.key)"
                      [disabled]="isFieldDisabled(field)"
                      (change)="updateValue(field.key, $any($event.target).checked)"
                    />
                    <span class="switch-slider"></span>
                    <span class="field-label">
                      {{ field.label }}
                      @if (field.required) {
                        <strong class="req-star">*</strong>
                      }
                    </span>
                  </label>
                }
                @case ('rating') {
                  <ngx-rating
                    [max]="numericBound(field.max, 5)"
                    [value]="numberValueFor(field.key, 0)"
                    [readonly]="isFieldDisabled(field)"
                    [showValue]="true"
                    (ratingChange)="updateValue(field.key, $event)"
                  />
                }
                @case ('slider') {
                  @for (gen of [resetGeneration()]; track gen) {
                    <ngx-slider
                      [min]="numericBound(field.min, 0)"
                      [max]="numericBound(field.max, 100)"
                      [step]="field.step || 1"
                      [initialValue]="numberValueFor(field.key, numericBound(field.min, 0))"
                      [disabled]="isFieldDisabled(field)"
                      (valueChange)="updateValue(field.key, $event)"
                    />
                  }
                }
                @case ('range') {
                  @for (gen of [resetGeneration()]; track gen) {
                    <ngx-slider
                      [min]="numericBound(field.min, 0)"
                      [max]="numericBound(field.max, 100)"
                      [step]="field.step || 1"
                      [initialValue]="numberValueFor(field.key, numericBound(field.min, 0))"
                      [disabled]="isFieldDisabled(field)"
                      (valueChange)="updateValue(field.key, $event)"
                    />
                  }
                }
                @case ('tag-input') {
                  <ngx-tag-input
                    [tags]="stringArrayValueFor(field.key)"
                    [placeholder]="field.placeholder || 'Add tag...'"
                    [disabled]="isFieldDisabled(field)"
                    (tagsChange)="updateValue(field.key, $event)"
                  />
                }
                @case ('date-range') {
                  <ngx-date-range-picker
                    [start]="dateRangePart(field.key, 'start')"
                    [end]="dateRangePart(field.key, 'end')"
                    [disabled]="isFieldDisabled(field)"
                    (rangeChange)="updateValue(field.key, $event)"
                  />
                }
                @case ('file-upload') {
                  @for (gen of [resetGeneration()]; track gen) {
                    <ngx-file-upload
                      [accept]="field.accept || ''"
                      [multiple]="!!field.multiple"
                      [maxSize]="field.maxSize || 0"
                      [disabled]="isFieldDisabled(field)"
                      (filesSelected)="onFilesSelected(field.key, $event)"
                    />
                  }
                }
                @case ('signature-pad') {
                  @for (gen of [resetGeneration()]; track gen) {
                    <ngx-signature-pad
                      [width]="300"
                      [height]="130"
                      (signatureChange)="updateValue(field.key, $event)"
                      (cleared)="updateValue(field.key, '')"
                    />
                  }
                }
                @case ('color-picker') {
                  <input
                    type="color"
                    [id]="field.key"
                    [value]="valueFor(field.key) || '#4f46e5'"
                    [disabled]="isFieldDisabled(field)"
                    (change)="updateValue(field.key, $any($event.target).value)"
                  />
                }
                @default {
                  <input
                    [id]="field.key"
                    [type]="field.type || 'text'"
                    [placeholder]="field.placeholder || ''"
                    [required]="field.required || false"
                    [disabled]="isFieldDisabled(field)"
                    [min]="field.min ?? null"
                    [max]="field.max ?? null"
                    [step]="field.step ?? null"
                    [value]="valueFor(field.key)"
                    (input)="updateValue(field.key, coerceInputValue(field, $any($event.target).value))"
                  />
                }
              }

              @if (field.hint) {
                <div class="field-hint">{{ field.hint }}</div>
              }
              @if (validationErrors()[field.key]; as validationError) {
                <div class="field-error" role="alert">{{ validationError }}</div>
              }
            </div>
          }
        }
      </div>

      @if (steps().length > 1) {
        <nav class="form-step-actions" [attr.aria-label]="activeI18n().formBuilder.steps">
          <button type="button" (click)="previousStep()" [disabled]="stepIndex() === 0 || pending()">
            {{ activeI18n().formBuilder.previousStep }}
          </button>
          <span aria-live="polite">{{ activeI18n().formBuilder.stepProgress(stepIndex() + 1, steps().length) }}</span>
          @if (!isLastStep()) {
            <button type="button" (click)="nextStep()" [disabled]="pending() || schemaErrors().length > 0">
              {{ activeI18n().formBuilder.nextStep }}
            </button>
          }
        </nav>
      }
      @if (showSubmit() && !readOnly() && isLastStep()) {
        <div class="form-actions">
          <button
            type="submit"
            class="submit-btn"
            [disabled]="pending() || schemaErrors().length > 0"
            [attr.aria-busy]="pending()"
          >
            {{ submitLabel() }}
          </button>
        </div>
      }
      <div class="form-status" aria-live="polite">
        @if (pending()) {
          {{ activeI18n().formBuilder.validating }}
        }
      </div>
    </form>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .ngx-form-builder {
        font-family: var(--ngx-font-family, inherit);
        color: var(--text-primary, #0f172a);
      }
      .form-step-header {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 16px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--ngx-input-border, #e2e8f0);
      }
      .step-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 10px;
        border-radius: 999px;
        border: 1px solid var(--ngx-input-border, #cbd5e1);
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .step-chip.active {
        border-color: var(--ngx-btn-primary-bg, #4f46e5);
        background: rgba(79, 70, 229, 0.1);
        color: var(--ngx-btn-primary-bg, #4f46e5);
      }
      .step-chip.completed {
        border-color: #10b981;
        color: #059669;
      }
      .step-num {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        background: currentColor;
        color: #fff;
        font-size: 10px;
        -webkit-text-fill-color: #fff;
      }
      .step-chip:not(.active):not(.completed) .step-num {
        background: #94a3b8;
      }
      .form-grid {
        display: grid;
        grid-template-columns: repeat(12, 1fr);
        gap: 14px;
      }
      .form-section-header {
        padding: 8px 0 4px;
        border-bottom: 1px solid var(--ngx-input-border, #e2e8f0);
      }
      .form-section-header h4 {
        margin: 0;
        font-size: 14px;
        font-weight: 700;
      }
      .form-section-header p {
        margin: 3px 0 0;
        font-size: 12px;
        color: #64748b;
      }
      .form-schema-errors {
        color: var(--ngx-input-error, #b91c1c);
      }
      .form-field-wrap {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 0;
      }
      .field-label {
        font-size: 12px;
        font-weight: 700;
        color: var(--ngx-input-label, #475569);
      }
      .req-star {
        color: var(--ngx-input-error, #dc2626);
        margin-left: 2px;
      }
      .checkbox-label {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
      }
      .field-hint {
        font-size: 11px;
        color: #64748b;
      }
      .field-error {
        font-size: 12px;
        color: var(--ngx-input-error, #b91c1c);
      }
      .form-step-actions {
        margin-top: 18px;
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .form-step-actions button {
        min-height: 36px;
        padding: 6px 12px;
        border: 1px solid var(--ngx-input-border, #cbd5e1);
        border-radius: 6px;
        background: var(--ngx-input-bg, #fff);
        color: inherit;
        cursor: pointer;
      }
      .form-step-actions button:disabled,
      .submit-btn:disabled {
        cursor: not-allowed;
        opacity: 0.6;
      }
      .form-step-actions button:last-child {
        margin-left: auto;
      }
      input:not([type='checkbox']):not([type='color']):not([type='range']),
      textarea,
      select {
        width: 100%;
        border: 1px solid var(--ngx-input-border, #cbd5e1);
        border-radius: var(--ngx-input-radius, 8px);
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-input-text, #0f172a);
        font: inherit;
        font-size: 13px;
        padding: 9px 11px;
        outline: none;
        transition: all 0.15s;
      }
      input:focus,
      textarea:focus,
      select:focus {
        border-color: var(--ngx-input-focus, #4f46e5);
        box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.12);
      }
      textarea {
        min-height: 80px;
        resize: vertical;
      }
      .form-actions {
        margin-top: 18px;
        display: flex;
        justify-content: flex-end;
      }
      .submit-btn {
        padding: 9px 20px;
        font-size: 13px;
        font-weight: 700;
        border-radius: 8px;
        border: none;
        background: var(--ngx-btn-primary-bg, #4f46e5);
        color: #ffffff;
        cursor: pointer;
        transition: all 0.2s;
      }
      .submit-btn:hover {
        background: var(--ngx-btn-primary-hover, #4338ca);
      }

      /* Switch styling */
      .switch-wrap {
        display: flex;
        align-items: center;
        gap: 10px;
        cursor: pointer;
      }
      .switch-wrap input {
        display: none;
      }
      .switch-slider {
        width: 36px;
        height: 20px;
        background: #cbd5e1;
        border-radius: 20px;
        position: relative;
        transition: background 0.2s;
      }
      .switch-slider::before {
        content: '';
        position: absolute;
        top: 2px;
        left: 2px;
        width: 16px;
        height: 16px;
        background: #ffffff;
        border-radius: 50%;
        transition: transform 0.2s;
      }
      .switch-wrap input:checked + .switch-slider {
        background: #4f46e5;
      }
      .switch-wrap input:checked + .switch-slider::before {
        transform: translateX(16px);
      }
    `,
  ],
})
export class FormBuilderComponent {
  readonly i18n = inject(NGX_CORE_I18N);
  fields = input<FormBuilderField[]>([]);
  value = input<Record<string, unknown>>({});
  submitLabel = input<string>('Submit');
  showSubmit = input<boolean>(true);
  readOnly = input<boolean>(false);
  stepTitles = input<Record<number, string>>({});
  i18nOverride = input<NgxCoreI18n | null>(null);

  formSubmit = output<Record<string, unknown>>();
  formChange = output<Record<string, unknown>>();

  readonly activeI18n = computed(() => this.i18nOverride() ?? this.i18n);
  private formState = signal<Record<string, unknown>>({});
  readonly currentValue = computed(() => this.formState());
  readonly validationErrors = signal<Record<string, string>>({});
  readonly pending = signal(false);
  readonly stepIndex = signal(0);
  readonly resetGeneration = signal(0);
  readonly schemaErrors = computed(() => findSchemaErrors(this.fields(), this.activeI18n().formBuilder));
  private validationRun = 0;

  visibleFields = computed(() => {
    const allFields = this.fields();
    const state = this.formState();

    return allFields.filter(f => {
      if (!f.conditions || f.conditions.length === 0) return true;
      for (const cond of f.conditions) {
        const val = state[cond.field];
        const match = this.evaluateCondition(val, cond);
        if (cond.action === 'hide' && match) return false;
        if (cond.action === 'show' && !match) return false;
      }
      return true;
    });
  });

  readonly steps = computed(() =>
    [...new Set(this.visibleFields().map(field => field.formStep ?? 0))].sort((a, b) => a - b)
  );
  readonly currentStep = computed(() => this.steps()[this.stepIndex()] ?? 0);
  readonly currentStepFields = computed(() =>
    this.visibleFields().filter(field => (field.formStep ?? 0) === this.currentStep())
  );
  readonly isLastStep = computed(() => this.steps().length === 0 || this.stepIndex() >= this.steps().length - 1);

  constructor() {
    effect(
      () => {
        const initial = this.value() || {};
        const fields = this.fields();
        const next: Record<string, unknown> = { ...initial };

        fields.forEach(f => {
          if (f.type !== 'section' && next[f.key] === undefined && f.value !== undefined) {
            next[f.key] = f.value;
          }
        });

        this.formState.set(next);
      },
      { allowSignalWrites: true }
    );

    effect(
      () => {
        const stepCount = this.steps().length;
        if (stepCount > 0 && untracked(() => this.stepIndex()) >= stepCount) {
          this.stepIndex.set(0);
        }
      },
      { allowSignalWrites: true }
    );
  }

  stepTitleFor(step: number, index: number): string {
    const custom = this.stepTitles()[step];
    if (custom?.trim()) return custom;
    const fromField = this.fields().find(f => (f.formStep ?? 0) === step && f.stepTitle?.trim())?.stepTitle;
    return fromField?.trim() || `Step ${index + 1}`;
  }

  valueFor(key: string): unknown {
    const val = this.formState()[key];
    return val ?? '';
  }

  arrayValueFor(key: string): unknown[] {
    const val = this.formState()[key];
    return Array.isArray(val) ? val : [];
  }

  stringArrayValueFor(key: string): string[] {
    const val = this.formState()[key];
    return Array.isArray(val) ? val.map(v => String(v)) : [];
  }

  numberValueFor(key: string, fallback: number): number {
    const val = this.formState()[key];
    if (typeof val === 'number' && !isNaN(val)) return val;
    if (typeof val === 'string' && val.trim() !== '' && !isNaN(Number(val))) return Number(val);
    return fallback;
  }

  numericBound(bound: number | string | undefined, fallback: number): number {
    if (typeof bound === 'number' && !isNaN(bound)) return bound;
    if (typeof bound === 'string' && bound.trim() !== '' && !isNaN(Number(bound))) return Number(bound);
    return fallback;
  }

  dateRangePart(key: string, part: 'start' | 'end'): string | null {
    const val = this.formState()[key];
    if (val && typeof val === 'object' && part in val) {
      const raw = (val as Record<string, unknown>)[part];
      return raw ? String(raw) : null;
    }
    return null;
  }

  dropdownOptionsFor(field: FormBuilderField): DropdownOption[] {
    return (field.options ?? []).map(o => ({ label: o.label, value: o.value }));
  }

  segmentedOptionsFor(field: FormBuilderField): SegmentedOption[] {
    return (field.options ?? []).map(o => ({ label: o.label, value: o.value }));
  }

  onFilesSelected(key: string, files: File[]): void {
    this.updateValue(
      key,
      files.map(file => file.name)
    );
  }

  isFieldDisabled(field: FormBuilderField): boolean {
    if (this.readOnly() || field.disabled) return true;
    if (!field.conditions) return false;

    const state = this.formState();
    for (const cond of field.conditions) {
      const val = state[cond.field];
      const match = this.evaluateCondition(val, cond);
      if (cond.action === 'disable' && match) return true;
      if (cond.action === 'enable' && !match) return true;
    }
    return false;
  }

  updateValue(key: string, val: unknown): void {
    this.validationRun++;
    this.pending.set(false);
    const errors = { ...this.validationErrors() };
    delete errors[key];
    this.validationErrors.set(errors);
    const updated = { ...this.formState(), [key]: val };
    this.formState.set(updated);
    this.formChange.emit(updated);
  }

  resetForm(values: Record<string, unknown> = {}): void {
    this.validationRun++;
    this.pending.set(false);
    this.validationErrors.set({});
    this.stepIndex.set(0);
    const next: Record<string, unknown> = { ...values };
    for (const field of this.fields()) {
      if (field.type !== 'section' && next[field.key] === undefined && field.value !== undefined) {
        next[field.key] = field.value;
      }
    }
    this.formState.set(next);
    this.resetGeneration.update(n => n + 1);
    this.formChange.emit(next);
  }

  async goToStep(targetIndex: number): Promise<void> {
    if (targetIndex === this.stepIndex()) return;
    if (targetIndex < this.stepIndex()) {
      this.stepIndex.set(Math.max(0, targetIndex));
      return;
    }
    if (this.schemaErrors().length > 0 || !(await this.validateFields(this.currentStepFields()))) return;
    this.stepIndex.set(Math.min(targetIndex, this.steps().length - 1));
  }

  async nextStep(): Promise<void> {
    if (this.schemaErrors().length > 0 || this.isLastStep() || !(await this.validateFields(this.currentStepFields())))
      return;
    this.stepIndex.update(index => Math.min(index + 1, this.steps().length - 1));
  }

  previousStep(): void {
    this.stepIndex.update(index => Math.max(0, index - 1));
  }

  async submit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.readOnly() || this.schemaErrors().length > 0) return;
    if (await this.validateFields(this.visibleFields())) {
      this.formSubmit.emit(this.formState());
    }
  }

  private async validateFields(fields: FormBuilderField[]): Promise<boolean> {
    const run = ++this.validationRun;
    const state = this.formState();
    const errors: Record<string, string> = {};
    const enabledFields = fields.filter(field => field.type !== 'section' && !this.isFieldDisabled(field));
    this.pending.set(true);

    for (const field of enabledFields) {
      const value = state[field.key];
      const error = this.validateSyncField(field, value, state);
      if (error) {
        errors[field.key] = error;
      }
    }

    await Promise.all(
      enabledFields
        .filter(field => !errors[field.key] && field.asyncValidator)
        .map(async field => {
          try {
            const message = await field.asyncValidator!(state[field.key], state);
            if (message) errors[field.key] = message;
          } catch (error) {
            errors[field.key] =
              error instanceof Error && error.message ? error.message : this.activeI18n().formBuilder.validationFailed;
          }
        })
    );

    if (run !== this.validationRun) return false;
    const nextErrors = { ...this.validationErrors() };
    for (const field of fields) delete nextErrors[field.key];
    Object.assign(nextErrors, errors);
    this.validationErrors.set(nextErrors);
    this.pending.set(false);
    return Object.keys(errors).length === 0;
  }

  private validateSyncField(
    field: FormBuilderField,
    value: unknown,
    state: Readonly<Record<string, unknown>>
  ): string | null {
    const missing =
      value === null || value === undefined || value === '' || (Array.isArray(value) && value.length === 0);
    if (field.required && missing) {
      return field.requiredMessage?.trim() || this.activeI18n().formBuilder.required;
    }
    if (missing) return null;

    if (typeof value === 'string') {
      if (field.minLength !== undefined && field.minLength > 0 && value.length < field.minLength) {
        return `Minimum length is ${field.minLength} characters.`;
      }
      if (field.maxLength !== undefined && field.maxLength > 0 && value.length > field.maxLength) {
        return `Maximum length is ${field.maxLength} characters.`;
      }
      if (field.pattern) {
        try {
          if (!new RegExp(field.pattern).test(value)) {
            return field.patternMessage?.trim() || 'Value does not match the required format.';
          }
        } catch {
          // Ignore invalid user-entered regex patterns
        }
      }
    }

    const isNumericType =
      field.type === 'number' || field.type === 'slider' || field.type === 'range' || field.type === 'rating';
    const numericVal =
      typeof value === 'number'
        ? value
        : isNumericType && typeof value === 'string' && value.trim() !== ''
          ? Number(value)
          : NaN;

    if (isNumericType && !isNaN(numericVal)) {
      if (field.min !== undefined && field.min !== '' && !isNaN(Number(field.min)) && numericVal < Number(field.min)) {
        return `Minimum value is ${field.min}.`;
      }
      if (field.max !== undefined && field.max !== '' && !isNaN(Number(field.max)) && numericVal > Number(field.max)) {
        return `Maximum value is ${field.max}.`;
      }
    }

    if (field.matchField) {
      if (value !== state[field.matchField]) {
        return field.matchFieldMessage?.trim() || `Must match "${field.matchField}".`;
      }
    }

    return null;
  }

  coerceInputValue(field: FormBuilderField, val: string): unknown {
    if (field.type === 'number') {
      if (val === '') return null;
      const num = Number(val);
      return isNaN(num) ? null : num;
    }
    return val;
  }

  readOptionValue(field: FormBuilderField, valStr: string): unknown {
    const opt = field.options?.find(o => String(o.value) === valStr);
    return opt ? opt.value : valStr;
  }

  evaluateCondition(actualVal: unknown, cond: FormBuilderCondition): boolean {
    switch (cond.operator) {
      case 'eq':
        return String(actualVal) === String(cond.value);
      case 'neq':
        return String(actualVal) !== String(cond.value);
      case 'contains':
        return String(actualVal || '')
          .toLowerCase()
          .includes(String(cond.value || '').toLowerCase());
      case 'gt':
        return Number(actualVal) > Number(cond.value);
      case 'lt':
        return Number(actualVal) < Number(cond.value);
      case 'isTrue':
        return actualVal === true || String(actualVal) === 'true';
      case 'isFalse':
        return actualVal === false || String(actualVal) === 'false';
      default:
        return false;
    }
  }
}
