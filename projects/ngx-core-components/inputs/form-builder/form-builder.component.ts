import { CommonModule } from '@angular/common';
import {
  Component,
  Injector,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  ChangeDetectionStrategy,
} from '@angular/core';
import { NGX_CORE_I18N, type NgxCoreI18n } from 'ngx-core-components/i18n';
import { AutocompleteComponent } from '../autocomplete/autocomplete.component';
import { CurrencyInputComponent } from '../currency-input/currency-input.component';
import { DateRangePickerComponent } from '../date-range-picker/date-range-picker.component';
import { type DropdownOption } from '../dropdown/dropdown.component';
import { FileUploadComponent } from '../file-upload/file-upload.component';
import { MultiSelectComponent } from '../multi-select/multi-select.component';
import { PhoneInputComponent } from '../phone-input/phone-input.component';
import { RatingComponent } from '../rating/rating.component';
import { RichTextEditorComponent } from '../rich-text-editor/rich-text-editor.component';
import { SegmentedControlComponent, type SegmentedOption } from '../segmented-control/segmented-control.component';
import { SignaturePadComponent } from '../signature-pad/signature-pad.component';
import { SliderComponent } from '../slider/slider.component';
import { TagInputComponent } from '../tag-input/tag-input.component';
import { NGX_FORM_FIELD_CONTEXT, NGX_FORM_FIELD_REGISTRY, type NgxFormFieldRegistryEntry } from './form-field-registry';
import { evaluateFormFormula } from './form-formula.util';

export interface FormBuilderOption {
  label: string;
  value: string | number | boolean;
}

export interface FormBuilderCondition {
  field: string;
  operator: 'eq' | 'neq' | 'contains' | 'gt' | 'lt' | 'isTrue' | 'isFalse';
  value?: unknown;
  action: 'show' | 'hide' | 'enable' | 'disable' | 'require' | 'optional';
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
    | 'currency'
    | 'phone'
    | 'repeater'
    | 'section'
    | (string & {});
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
  /** Optional formula expression (e.g. `qty * price`, `SUM(items)`). Computed safely without `eval`. */
  formula?: string;
  /** Currency ISO code for `type: 'currency'` fields (defaults to `'USD'`). */
  currency?: string;
  /** BCP-47 locale for `type: 'currency'` formatting (defaults to `'en-US'`). */
  locale?: string;
  /** Sub-fields schema when `type === 'repeater'`. */
  itemFields?: FormBuilderField[];
  /** Minimum row count for `type: 'repeater'`. */
  minItems?: number;
  /** Maximum row count for `type: 'repeater'`. */
  maxItems?: number;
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
    CurrencyInputComponent,
    MultiSelectComponent,
    AutocompleteComponent,
    DateRangePickerComponent,
    FileUploadComponent,
    PhoneInputComponent,
    RatingComponent,
    RichTextEditorComponent,
    SegmentedControlComponent,
    SignaturePadComponent,
    SliderComponent,
    TagInputComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form class="ngx-form-builder" [attr.dir]="activeI18n().dir || 'ltr'" (submit)="submit($event)">
      @if (draftRestoredBanner()) {
        <div
          class="form-draft-banner"
          role="status"
          style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;margin-bottom:12px;border-radius:8px;background:rgba(79,70,229,0.08);border:1px solid rgba(79,70,229,0.22);font-size:12px;font-weight:600;"
        >
          <span>Draft restored from your last session.</span>
          <button
            type="button"
            style="border:none;background:transparent;color:#4f46e5;font-weight:700;cursor:pointer;text-decoration:underline;"
            (click)="clearDraft()"
          >
            Discard draft
          </button>
        </div>
      }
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
                  @if (isFieldRequired(field)) {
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
                @case ('currency') {
                  <ngx-currency-input
                    [value]="nullableNumberValueFor(field.key)"
                    [currency]="field.currency || 'USD'"
                    [locale]="field.locale || 'en-US'"
                    [min]="nullableBound(field.min)"
                    [max]="nullableBound(field.max)"
                    [disabled]="isFieldDisabled(field)"
                    [placeholder]="field.placeholder || '0.00'"
                    (valueChange)="updateValue(field.key, $event)"
                  />
                }
                @case ('phone') {
                  <ngx-phone-input
                    [value]="stringValueFor(field.key)"
                    [disabled]="isFieldDisabled(field)"
                    [placeholder]="field.placeholder || '555 010 9900'"
                    (valueChange)="updateValue(field.key, $event)"
                  />
                }
                @case ('repeater') {
                  <div class="repeater-box" [attr.id]="field.key">
                    @for (row of repeaterRowsFor(field.key); track $index; let rIdx = $index) {
                      <div class="repeater-row">
                        <div class="repeater-row-fields">
                          @for (sub of repeaterItemFields(field); track sub.key) {
                            <div class="repeater-cell">
                              <label class="repeater-sub-label" [attr.for]="field.key + '-' + rIdx + '-' + sub.key">
                                {{ sub.label }}
                                @if (sub.required) {
                                  <strong class="req-star">*</strong>
                                }
                              </label>
                              @if (sub.type === 'select') {
                                <select
                                  [id]="field.key + '-' + rIdx + '-' + sub.key"
                                  [disabled]="isFieldDisabled(field)"
                                  [value]="row[sub.key] ?? ''"
                                  (change)="updateRepeaterCell(field.key, rIdx, sub, $any($event.target).value)"
                                >
                                  <option value="">{{ activeI18n().dropdown.selectPlaceholder }}</option>
                                  @for (opt of sub.options || []; track opt.value) {
                                    <option
                                      [value]="opt.value"
                                      [selected]="'' + opt.value === '' + (row[sub.key] ?? '')"
                                    >
                                      {{ opt.label }}
                                    </option>
                                  }
                                </select>
                              } @else if (sub.type === 'checkbox') {
                                <input
                                  type="checkbox"
                                  [id]="field.key + '-' + rIdx + '-' + sub.key"
                                  [checked]="!!row[sub.key]"
                                  [disabled]="isFieldDisabled(field)"
                                  (change)="updateRepeaterCell(field.key, rIdx, sub, $any($event.target).checked)"
                                />
                              } @else {
                                <input
                                  [id]="field.key + '-' + rIdx + '-' + sub.key"
                                  [type]="sub.type || 'text'"
                                  [placeholder]="sub.placeholder || ''"
                                  [disabled]="isFieldDisabled(field)"
                                  [value]="row[sub.key] ?? ''"
                                  (input)="updateRepeaterCell(field.key, rIdx, sub, $any($event.target).value)"
                                />
                              }
                            </div>
                          }
                        </div>
                        @if (!isFieldDisabled(field) && repeaterRowsFor(field.key).length > (field.minItems ?? 0)) {
                          <button
                            type="button"
                            class="repeater-remove-btn"
                            [attr.aria-label]="'Remove item ' + (rIdx + 1)"
                            (click)="removeRepeaterRow(field.key, rIdx)"
                          >
                            ✕
                          </button>
                        }
                      </div>
                    }
                    @if (
                      !isFieldDisabled(field) &&
                      (field.maxItems === undefined || repeaterRowsFor(field.key).length < field.maxItems)
                    ) {
                      <button type="button" class="repeater-add-btn" (click)="addRepeaterRow(field)">
                        + Add {{ field.label }} Item
                      </button>
                    }
                  </div>
                }
                @case ('rich-text') {
                  <ngx-rich-text-editor
                    [value]="'' + valueFor(field.key)"
                    [placeholder]="field.placeholder || 'Write formatted content...'"
                    [disabled]="isFieldDisabled(field)"
                    [readOnly]="readOnly()"
                    (valueChange)="updateValue(field.key, $event)"
                  />
                }
                @default {
                  @if (customComponentFor(field.type); as customEntry) {
                    <ng-container
                      *ngComponentOutlet="customEntry.component; injector: customFieldInjector(field, customEntry)"
                    />
                  } @else {
                    <input
                      [id]="field.key"
                      [type]="field.type || 'text'"
                      [placeholder]="field.placeholder || ''"
                      [required]="field.required || false"
                      [disabled]="isFieldDisabled(field)"
                      [readOnly]="!!field.formula"
                      [class.is-computed]="!!field.formula"
                      [min]="field.min ?? null"
                      [max]="field.max ?? null"
                      [step]="field.step ?? null"
                      [value]="valueFor(field.key)"
                      (input)="updateValue(field.key, coerceInputValue(field, $any($event.target).value))"
                    />
                  }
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
      .repeater-box {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 10px;
        border: 1px dashed var(--ngx-input-border, #cbd5e1);
        border-radius: 8px;
        background: var(--ngx-color-surface-alt, #f8fafc);
      }
      .repeater-row {
        display: flex;
        align-items: flex-end;
        gap: 8px;
        padding: 8px;
        border-radius: 6px;
        background: var(--ngx-input-bg, #ffffff);
        border: 1px solid var(--ngx-input-border, #e2e8f0);
      }
      .repeater-row-fields {
        flex: 1;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
        gap: 8px;
      }
      .repeater-cell {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .repeater-sub-label {
        font-size: 11px;
        font-weight: 600;
        color: var(--ngx-color-text-secondary, #64748b);
      }
      .repeater-remove-btn,
      .repeater-add-btn {
        border: 1px solid var(--ngx-input-border, #cbd5e1);
        background: var(--ngx-input-bg, #ffffff);
        color: inherit;
        border-radius: 6px;
        padding: 6px 10px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        align-self: flex-start;
      }
      .repeater-remove-btn {
        color: #dc2626;
      }
      input.is-computed {
        background: var(--ngx-color-surface-alt, #f8fafc);
        font-weight: 600;
      }
    `,
  ],
})
export class FormBuilderComponent {
  readonly i18n = inject(NGX_CORE_I18N);
  private readonly injector = inject(Injector);
  private readonly customRegistry = (inject(NGX_FORM_FIELD_REGISTRY, { optional: true }) ?? []).flat();
  private readonly customInjectorCache = new Map<string, { component: unknown; injector: Injector }>();
  fields = input<FormBuilderField[]>([]);
  value = input<Record<string, unknown>>({});
  submitLabel = input<string>('Submit');
  showSubmit = input<boolean>(true);
  readOnly = input<boolean>(false);
  stepTitles = input<Record<number, string>>({});
  i18nOverride = input<NgxCoreI18n | null>(null);
  /** Optional localStorage key enabling draft autosave & resume. */
  draftKey = input<string>('');
  autosaveDraft = input<boolean>(false);

  formSubmit = output<Record<string, unknown>>();
  formChange = output<Record<string, unknown>>();
  draftSaved = output<Record<string, unknown>>();
  draftRestored = output<Record<string, unknown>>();

  readonly draftRestoredBanner = signal(false);
  private draftLoadedForKey = '';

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
    effect(() => {
      const initial = this.value() || {};
      const fields = this.fields();
      const next: Record<string, unknown> = { ...initial };

      fields.forEach(f => {
        if (f.type !== 'section' && next[f.key] === undefined && f.value !== undefined) {
          next[f.key] = f.value;
        }
      });

      const evaluated = this.applyFormulas(next, fields);
      const dKey = this.draftKey().trim();
      if (dKey && dKey !== this.draftLoadedForKey && typeof localStorage !== 'undefined') {
        this.draftLoadedForKey = dKey;
        try {
          const raw = localStorage.getItem(`ngx-form-draft:${dKey}`);
          if (raw) {
            const parsed = JSON.parse(raw) as Record<string, unknown>;
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
              const merged = this.applyFormulas({ ...evaluated, ...parsed }, fields);
              this.formState.set(merged);
              untracked(() => {
                this.draftRestoredBanner.set(true);
                this.draftRestored.emit(merged);
              });
              return;
            }
          }
        } catch {
          // Ignore storage errors
        }
      }
      this.formState.set(evaluated);
    });

    effect(() => {
      const stepCount = this.steps().length;
      if (stepCount > 0 && untracked(() => this.stepIndex()) >= stepCount) {
        this.stepIndex.set(0);
      }
    });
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

  nullableNumberValueFor(key: string): number | null {
    const val = this.formState()[key];
    if (val === null || val === undefined || val === '') return null;
    const num = Number(val);
    return Number.isFinite(num) ? num : null;
  }

  nullableBound(bound: number | string | undefined): number | null {
    if (bound === undefined || bound === '') return null;
    const num = Number(bound);
    return Number.isFinite(num) ? num : null;
  }

  stringValueFor(key: string): string {
    const val = this.formState()[key];
    return val === null || val === undefined ? '' : String(val);
  }

  customComponentFor(type: string | undefined): NgxFormFieldRegistryEntry | undefined {
    if (!type) return undefined;
    return this.customRegistry.find(entry => entry.type === type);
  }

  customFieldInjector(field: FormBuilderField, entry: NgxFormFieldRegistryEntry): Injector {
    const existing = this.customInjectorCache.get(field.key);
    if (existing && existing.component === entry.component) {
      return existing.injector;
    }
    const child = Injector.create({
      parent: this.injector,
      providers: [
        {
          provide: NGX_FORM_FIELD_CONTEXT,
          useValue: {
            field,
            value: () => this.valueFor(field.key),
            disabled: () => this.isFieldDisabled(field),
            error: () => this.validationErrors()[field.key] ?? '',
            setValue: (val: unknown) => this.updateValue(field.key, val),
          },
        },
      ],
    });
    this.customInjectorCache.set(field.key, { component: entry.component, injector: child });
    return child;
  }

  repeaterItemFields(field: FormBuilderField): FormBuilderField[] {
    return field.itemFields && field.itemFields.length > 0
      ? field.itemFields
      : [{ key: 'value', label: 'Value', type: 'text' }];
  }

  repeaterRowsFor(key: string): Record<string, unknown>[] {
    const val = this.formState()[key];
    return Array.isArray(val) ? (val as Record<string, unknown>[]) : [];
  }

  addRepeaterRow(field: FormBuilderField): void {
    const rows = [...this.repeaterRowsFor(field.key)];
    if (field.maxItems !== undefined && rows.length >= field.maxItems) return;
    const blank: Record<string, unknown> = {};
    for (const sub of this.repeaterItemFields(field)) {
      if (sub.value !== undefined) blank[sub.key] = sub.value;
    }
    rows.push(blank);
    this.updateValue(field.key, rows);
  }

  removeRepeaterRow(key: string, rowIndex: number): void {
    const rows = this.repeaterRowsFor(key).filter((_, idx) => idx !== rowIndex);
    this.updateValue(key, rows);
  }

  updateRepeaterCell(key: string, rowIndex: number, sub: FormBuilderField, raw: unknown): void {
    const coerced = typeof raw === 'boolean' ? raw : this.coerceInputValue(sub, String(raw ?? ''));
    const rows = this.repeaterRowsFor(key).map((row, idx) => (idx === rowIndex ? { ...row, [sub.key]: coerced } : row));
    this.updateValue(key, rows);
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

  isFieldRequired(field: FormBuilderField): boolean {
    let required = Boolean(field.required);
    if (!field.conditions?.length) return required;
    const state = this.formState();
    for (const cond of field.conditions) {
      const match = this.evaluateCondition(state[cond.field], cond);
      if (cond.action === 'require' && match) required = true;
      if (cond.action === 'optional' && match) required = false;
    }
    return required;
  }

  private persistDraft(state: Record<string, unknown>): void {
    const dKey = this.draftKey().trim();
    if (!dKey || !this.autosaveDraft() || typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(`ngx-form-draft:${dKey}`, JSON.stringify(state));
      this.draftSaved.emit(state);
    } catch {
      // Ignore quota errors
    }
  }

  clearDraft(): void {
    const dKey = this.draftKey().trim();
    if (dKey && typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(`ngx-form-draft:${dKey}`);
      } catch {
        // Ignore
      }
    }
    this.draftRestoredBanner.set(false);
    this.resetForm();
  }

  updateValue(key: string, val: unknown): void {
    this.validationRun++;
    this.pending.set(false);
    const errors = { ...this.validationErrors() };
    delete errors[key];
    this.validationErrors.set(errors);
    const updated = this.applyFormulas({ ...this.formState(), [key]: val }, this.fields());
    this.formState.set(updated);
    this.persistDraft(updated);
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
    const evaluated = this.applyFormulas(next, this.fields());
    this.formState.set(evaluated);
    this.resetGeneration.update(n => n + 1);
    this.formChange.emit(evaluated);
  }

  private applyFormulas(state: Record<string, unknown>, fields: FormBuilderField[]): Record<string, unknown> {
    const formulaFields = fields.filter(f => Boolean(f.formula?.trim()));
    if (formulaFields.length === 0) return state;
    const next = { ...state };
    for (const field of formulaFields) {
      next[field.key] = evaluateFormFormula(field.formula!, next);
    }
    return next;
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
      const dKey = this.draftKey().trim();
      if (dKey && typeof localStorage !== 'undefined') {
        try {
          localStorage.removeItem(`ngx-form-draft:${dKey}`);
        } catch {
          // Ignore
        }
      }
      this.draftRestoredBanner.set(false);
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
    if (this.isFieldRequired(field) && missing) {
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

    if (field.type === 'repeater' && Array.isArray(value)) {
      if (field.minItems !== undefined && value.length < field.minItems) {
        return `Add at least ${field.minItems} item(s).`;
      }
      if (field.maxItems !== undefined && value.length > field.maxItems) {
        return `Maximum ${field.maxItems} item(s) allowed.`;
      }
      for (const item of this.repeaterItemFields(field)) {
        if (!item.required) continue;
        const invalidRow = (value as Record<string, unknown>[]).find(
          row => row?.[item.key] === undefined || row?.[item.key] === null || row?.[item.key] === ''
        );
        if (invalidRow) {
          return `${item.label} is required in every item.`;
        }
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
