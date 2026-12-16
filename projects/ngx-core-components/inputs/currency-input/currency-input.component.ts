import { ChangeDetectionStrategy, Component, computed, effect, forwardRef, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Locale-aware currency input supporting raw numeric editing on focus
 * and `Intl.NumberFormat` currency formatting on blur.
 */
@Component({
  selector: 'ngx-currency-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => CurrencyInputComponent),
      multi: true,
    },
  ],
  template: `
    <div
      class="ngx-currency-field"
      [class.focused]="focused()"
      [class.has-error]="status() === 'error'"
      [class.disabled]="isDisabled()"
    >
      @if (label()) {
        <label class="ngx-currency-label" [attr.for]="inputId">{{ label() }}</label>
      }
      <div class="ngx-currency-wrap">
        <span class="ngx-currency-code" aria-hidden="true">{{ currency() }}</span>
        <input
          [id]="inputId"
          type="text"
          inputmode="decimal"
          class="ngx-currency-input"
          [value]="displayValue()"
          [placeholder]="placeholder()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [required]="required()"
          [attr.aria-label]="ariaLabel() || label() || currency()"
          [attr.aria-invalid]="status() === 'error' ? 'true' : null"
          (focus)="onFocus()"
          (input)="onInput($event)"
          (blur)="onBlur()"
        />
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .ngx-currency-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-family: var(--ngx-font-family, inherit);
      }
      .ngx-currency-label {
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--ngx-color-text, #0f172a);
      }
      .ngx-currency-wrap {
        display: flex;
        align-items: center;
        border: 1px solid var(--ngx-input-border, var(--ngx-color-border, #cbd5e1));
        border-radius: var(--ngx-input-radius, 6px);
        background: var(--ngx-input-bg, var(--ngx-color-surface, #ffffff));
        min-height: var(--ngx-input-height, 40px);
        overflow: hidden;
      }
      .ngx-currency-field.focused .ngx-currency-wrap {
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        box-shadow: 0 0 0 3px var(--ngx-focus-ring-color, rgba(79, 70, 229, 0.16));
      }
      .ngx-currency-field.has-error .ngx-currency-wrap {
        border-color: var(--ngx-color-danger, #ef4444);
      }
      .ngx-currency-field.disabled .ngx-currency-wrap {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .ngx-currency-code {
        padding: 0 10px;
        font-size: 0.78rem;
        font-weight: 700;
        color: var(--ngx-color-text-secondary, #64748b);
        background: var(--ngx-color-surface-alt, #f8fafc);
        border-inline-end: 1px solid var(--ngx-color-border, #e2e8f0);
        align-self: stretch;
        display: flex;
        align-items: center;
      }
      .ngx-currency-input {
        flex: 1;
        min-width: 0;
        border: none;
        outline: none;
        background: transparent;
        color: var(--ngx-color-text, #0f172a);
        padding: 8px 12px;
        font-size: 0.92rem;
        text-align: end;
        font-variant-numeric: tabular-nums;
      }
    `,
  ],
})
export class CurrencyInputComponent implements ControlValueAccessor {
  private static nextId = 0;
  readonly inputId = `ngx-currency-${++CurrencyInputComponent.nextId}`;

  readonly label = input<string>('');
  readonly ariaLabel = input<string>('');
  readonly placeholder = input<string>('0.00');
  readonly currency = input<string>('USD');
  readonly locale = input<string>('en-US');
  readonly decimals = input<number>(2);
  readonly min = input<number | null>(null);
  readonly max = input<number | null>(null);
  readonly allowNegative = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly readonly = input<boolean>(false);
  readonly required = input<boolean>(false);
  readonly status = input<'default' | 'success' | 'warning' | 'error'>('default');
  readonly value = input<number | null | undefined>(undefined);

  readonly valueChange = output<number | null>();

  readonly numericValue = signal<number | null>(null);
  readonly rawText = signal<string>('');
  readonly focused = signal(false);
  private readonly cvaDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  readonly displayValue = computed(() => {
    if (this.focused()) {
      return this.rawText();
    }
    const val = this.numericValue();
    if (val === null || Number.isNaN(val)) {
      return '';
    }
    return this.formatCurrency(val);
  });

  private onChange: (value: number | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    effect(() => {
      const ext = this.value();
      if (ext !== undefined) {
        this.numericValue.set(ext);
        if (!this.focused()) {
          this.rawText.set(ext !== null ? String(ext) : '');
        }
      }
    });
  }

  writeValue(value: number | null): void {
    const parsed = value === undefined || value === null || value === ('' as unknown) ? null : Number(value);
    const valid = parsed !== null && Number.isFinite(parsed) ? parsed : null;
    this.numericValue.set(valid);
    this.rawText.set(valid !== null ? String(valid) : '');
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  onFocus(): void {
    if (this.isDisabled() || this.readonly()) return;
    this.focused.set(true);
    const val = this.numericValue();
    this.rawText.set(val !== null ? String(val) : '');
  }

  onInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    const sanitized = this.sanitizeRaw(raw);
    this.rawText.set(sanitized);
    (event.target as HTMLInputElement).value = sanitized;

    if (!sanitized || sanitized === '-' || sanitized === '.') {
      this.numericValue.set(null);
      this.onChange(null);
      this.valueChange.emit(null);
      return;
    }

    const parsed = Number(sanitized);
    if (Number.isFinite(parsed)) {
      this.numericValue.set(parsed);
      this.onChange(parsed);
      this.valueChange.emit(parsed);
    }
  }

  onBlur(): void {
    this.focused.set(false);
    this.onTouched();
    const current = this.numericValue();
    if (current === null) {
      this.rawText.set('');
      return;
    }
    const normalized = this.clampAndRound(current);
    this.numericValue.set(normalized);
    this.rawText.set(String(normalized));
    this.onChange(normalized);
    this.valueChange.emit(normalized);
  }

  private sanitizeRaw(raw: string): string {
    let text = raw.replace(/[^0-9.-]/g, '');
    if (!this.allowNegative()) {
      text = text.replace(/-/g, '');
    } else if (text.indexOf('-') > 0) {
      text = text.replace(/-/g, '');
    }
    const dotIndex = text.indexOf('.');
    if (dotIndex !== -1) {
      const whole = text.slice(0, dotIndex + 1);
      const frac = text
        .slice(dotIndex + 1)
        .replace(/\./g, '')
        .slice(0, Math.max(0, this.decimals()));
      text = whole + frac;
    }
    return text;
  }

  private clampAndRound(value: number): number {
    let next = value;
    const min = this.min();
    const max = this.max();
    if (min !== null && next < min) next = min;
    if (max !== null && next > max) next = max;
    const factor = Math.pow(10, Math.max(0, this.decimals()));
    return Math.round(next * factor) / factor;
  }

  private formatCurrency(value: number): string {
    const digits = Math.max(0, this.decimals());
    try {
      return new Intl.NumberFormat(this.locale(), {
        style: 'currency',
        currency: this.currency(),
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }).format(value);
    } catch {
      return `${this.currency()} ${value.toFixed(digits)}`;
    }
  }
}
