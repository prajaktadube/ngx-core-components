import { ChangeDetectionStrategy, Component, computed, forwardRef, inject, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DEFAULT_EN_I18N, NGX_CORE_I18N } from 'ngx-core-components/i18n';
import { applyMask, getPresetMask } from '../utils/mask.util';

export type MaskedInputPreset = 'phone' | 'ssn' | 'credit-card' | 'card' | 'date' | 'time' | 'zip' | (string & {});

let nextMaskedInputId = 0;

/**
 * Masked text input supporting pattern presets (phone, SSN, card, date, time, zip),
 * custom mask patterns, and currency formatting with ControlValueAccessor.
 */
@Component({
  selector: 'ngx-masked-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MaskedInputComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ngx-masked-wrapper" [class.disabled]="isDisabled()" [class.compact]="compact()">
      @if (label()) {
        <label class="ngx-input-label" [for]="inputId">
          {{ label() }}
          @if (required()) {
            <span class="req-star" aria-hidden="true">*</span>
          }
        </label>
      }

      <div
        class="ngx-input-box"
        [class.focused]="focused()"
        [class.invalid]="resolvedStatus() === 'error'"
        [class.success]="resolvedStatus() === 'success'"
        [class.warning]="resolvedStatus() === 'warning'"
      >
        @if (mode() === 'currency' && currencySymbol()) {
          <span class="ngx-prefix" aria-hidden="true">{{ currencySymbol() }}</span>
        }

        <input
          [id]="inputId"
          type="text"
          class="ngx-masked-field"
          [value]="displayValue()"
          [placeholder]="resolvedPlaceholder()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [attr.inputmode]="mode() === 'currency' || isNumericPattern() ? 'decimal' : 'text'"
          [attr.aria-invalid]="resolvedStatus() === 'error' ? 'true' : null"
          [attr.aria-describedby]="describedById()"
          [attr.aria-required]="required() ? 'true' : null"
          (input)="onInput($event)"
          (focus)="onFocus()"
          (blur)="onBlur()"
        />

        @if (clearable() && displayValue() && !isDisabled() && !readonly()) {
          <button type="button" class="ngx-clear-btn" [attr.aria-label]="i18n.common.close" (click)="clear()">✕</button>
        }
      </div>

      @if (error()) {
        <div class="ngx-field-error" [id]="errorId" role="alert">{{ error() }}</div>
      } @else if (hint()) {
        <div class="ngx-field-hint" [id]="hintId">{{ hint() }}</div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        font-family: var(--ngx-font-family, system-ui, sans-serif);
      }
      .ngx-masked-wrapper {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .ngx-input-label {
        font-size: 13px;
        font-weight: 500;
        color: var(--ngx-input-label, #374151);
      }
      .req-star {
        color: var(--ngx-color-danger, #ef4444);
        margin-inline-start: 2px;
      }
      .ngx-input-box {
        display: flex;
        align-items: center;
        gap: 6px;
        min-height: 40px;
        padding: 0 12px;
        border: 1px solid var(--ngx-input-border, #d1d5db);
        border-radius: var(--ngx-input-radius, 8px);
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-input-text, #111827);
        transition:
          border-color 0.15s ease,
          box-shadow 0.15s ease;
      }
      .compact .ngx-input-box {
        min-height: 34px;
        padding: 0 10px;
      }
      .ngx-input-box.focused {
        border-color: var(--ngx-input-focus-border, #4f46e5);
        box-shadow: 0 0 0 3px var(--ngx-input-focus-ring, rgba(79, 70, 229, 0.15));
      }
      .ngx-input-box.invalid {
        border-color: var(--ngx-color-danger, #ef4444);
      }
      .ngx-input-box.success {
        border-color: var(--ngx-color-success, #16a34a);
      }
      .ngx-input-box.warning {
        border-color: var(--ngx-color-warning, #d97706);
      }
      .disabled .ngx-input-box {
        background: var(--ngx-input-disabled-bg, #f3f4f6);
        opacity: 0.7;
        cursor: not-allowed;
      }
      .ngx-prefix {
        color: var(--ngx-text-muted, #6b7280);
        font-weight: 600;
        user-select: none;
      }
      .ngx-masked-field {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: none;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 14px;
      }
      .ngx-masked-field::placeholder {
        color: var(--ngx-input-placeholder, #9ca3af);
      }
      .ngx-clear-btn {
        min-width: 28px;
        min-height: 28px;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-text-muted, #6b7280);
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .ngx-clear-btn:hover {
        background: rgba(148, 163, 184, 0.16);
      }
      .ngx-field-hint {
        font-size: 12px;
        color: var(--ngx-text-muted, #6b7280);
      }
      .ngx-field-error {
        font-size: 12px;
        color: var(--ngx-color-danger, #ef4444);
      }
      :host-context(body.dark),
      :host-context([data-theme='dark']),
      :host-context(.dark) {
        .ngx-input-label {
          color: var(--ngx-input-label, #e5e7eb);
        }
        .ngx-input-box {
          background: var(--ngx-input-bg, #1f2937);
          color: var(--ngx-input-text, #f9fafb);
          border-color: var(--ngx-input-border, #374151);
        }
        .disabled .ngx-input-box {
          background: var(--ngx-input-disabled-bg, #111827);
        }
      }
    `,
  ],
})
export class MaskedInputComponent implements ControlValueAccessor {
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;

  readonly value = input<string>('');
  readonly mask = input<MaskedInputPreset>('phone');
  readonly mode = input<'pattern' | 'currency'>('pattern');
  readonly currencySymbol = input<string>('$');
  readonly decimals = input<number>(2);
  readonly emitMasked = input<boolean>(false);
  readonly label = input<string>('');
  readonly placeholder = input<string>('');
  readonly hint = input<string>('');
  readonly error = input<string>('');
  readonly status = input<'default' | 'success' | 'warning' | 'error'>('default');
  readonly disabled = input<boolean>(false);
  readonly readonly = input<boolean>(false);
  readonly required = input<boolean>(false);
  readonly clearable = input<boolean>(true);
  readonly compact = input<boolean>(false);

  readonly valueChange = output<string>();
  readonly unmaskedChange = output<string>();
  readonly maskedChange = output<string>();

  private readonly uid = ++nextMaskedInputId;
  readonly inputId = `ngx-masked-input-${this.uid}`;
  readonly hintId = `ngx-masked-hint-${this.uid}`;
  readonly errorId = `ngx-masked-err-${this.uid}`;

  readonly focused = signal(false);
  private readonly cvaValue = signal<string>('');
  private readonly cvaActive = signal(false);
  private readonly cvaDisabled = signal(false);

  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  readonly resolvedStatus = computed(() => (this.error() ? 'error' : this.status()));

  private readonly rawValue = computed(() => (this.cvaActive() ? this.cvaValue() : this.value()));

  readonly displayValue = computed(() => {
    const raw = this.rawValue() ?? '';
    if (!raw) return '';
    if (this.mode() === 'currency') {
      return this.formatCurrency(raw);
    }
    return applyMask(raw, this.mask()).masked;
  });

  readonly resolvedPlaceholder = computed(() => {
    if (this.placeholder()) return this.placeholder();
    if (this.mode() === 'currency') {
      return `0.${'0'.repeat(Math.max(0, this.decimals()))}`;
    }
    return getPresetMask(this.mask());
  });

  readonly isNumericPattern = computed(() => {
    const pattern = getPresetMask(this.mask());
    return !/[Aa*]/.test(pattern);
  });

  readonly describedById = computed(() => {
    if (this.error()) return this.errorId;
    if (this.hint()) return this.hintId;
    return null;
  });

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  onInput(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const rawText = inputEl.value;

    if (this.mode() === 'currency') {
      const normalized = this.sanitizeCurrencyInput(rawText);
      const formatted = normalized ? this.formatCurrency(normalized) : '';
      inputEl.value = formatted;
      this.commitValues(formatted, normalized);
      return;
    }

    const { masked, unmasked } = applyMask(rawText, this.mask());
    inputEl.value = masked;
    this.commitValues(masked, unmasked);
  }

  clear(): void {
    if (this.isDisabled() || this.readonly()) return;
    this.commitValues('', '');
    this.onTouched();
  }

  onFocus(): void {
    this.focused.set(true);
  }

  onBlur(): void {
    this.focused.set(false);
    this.onTouched();
  }

  writeValue(value: string | null): void {
    this.cvaActive.set(true);
    this.cvaValue.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  private commitValues(masked: string, unmasked: string): void {
    const emitted = this.emitMasked() ? masked : unmasked;
    this.cvaActive.set(true);
    this.cvaValue.set(emitted);
    this.onChange(emitted);
    this.valueChange.emit(emitted);
    this.unmaskedChange.emit(unmasked);
    this.maskedChange.emit(masked);
  }

  private sanitizeCurrencyInput(raw: string): string {
    const maxDec = Math.max(0, this.decimals());
    const cleaned = raw.replace(/[^\d.]/g, '');
    const parts = cleaned.split('.');
    if (parts.length === 1 || maxDec === 0) {
      return parts[0] ?? '';
    }
    return `${parts[0] || '0'}.${parts.slice(1).join('').slice(0, maxDec)}`;
  }

  private formatCurrency(raw: string): string {
    const normalized = this.sanitizeCurrencyInput(raw);
    if (!normalized) return '';
    const [intPart, decPart] = normalized.split('.');
    const formattedInt = (intPart || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
  }
}
