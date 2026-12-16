import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  forwardRef,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface PhoneCountryCode {
  code: string;
  name: string;
  dialCode: string;
}

export const DEFAULT_PHONE_COUNTRIES: PhoneCountryCode[] = [
  { code: 'US', name: 'United States', dialCode: '+1' },
  { code: 'CA', name: 'Canada', dialCode: '+1' },
  { code: 'GB', name: 'United Kingdom', dialCode: '+44' },
  { code: 'IN', name: 'India', dialCode: '+91' },
  { code: 'DE', name: 'Germany', dialCode: '+49' },
  { code: 'FR', name: 'France', dialCode: '+33' },
  { code: 'AE', name: 'United Arab Emirates', dialCode: '+971' },
  { code: 'SG', name: 'Singapore', dialCode: '+65' },
  { code: 'JP', name: 'Japan', dialCode: '+81' },
  { code: 'AU', name: 'Australia', dialCode: '+61' },
];

/**
 * International phone input with country dial-code selector and E.164 normalization.
 */
@Component({
  selector: 'ngx-phone-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => PhoneInputComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ngx-phone-field" [class.has-error]="status() === 'error'" [class.disabled]="isDisabled()">
      @if (label()) {
        <label class="ngx-phone-label" [attr.for]="inputId">{{ label() }}</label>
      }
      <div class="ngx-phone-wrap">
        <select
          class="ngx-phone-country"
          aria-label="Country calling code"
          [value]="selectedCountryCode()"
          [disabled]="isDisabled() || readonly()"
          (change)="onCountryChange($event)"
        >
          @for (c of countries(); track c.code) {
            <option [value]="c.code" [selected]="c.code === selectedCountryCode()">
              {{ c.code }} ({{ c.dialCode }})
            </option>
          }
        </select>
        <input
          [id]="inputId"
          type="tel"
          class="ngx-phone-input"
          [value]="nationalNumber()"
          [placeholder]="placeholder()"
          [disabled]="isDisabled()"
          [readOnly]="readonly()"
          [required]="required()"
          [attr.aria-label]="label() || placeholder()"
          [attr.aria-invalid]="status() === 'error' ? 'true' : null"
          (input)="onNumberInput($event)"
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
      .ngx-phone-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-family: var(--ngx-font-family, inherit);
      }
      .ngx-phone-label {
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--ngx-color-text, #0f172a);
      }
      .ngx-phone-wrap {
        display: flex;
        align-items: center;
        border: 1px solid var(--ngx-input-border, var(--ngx-color-border, #cbd5e1));
        border-radius: var(--ngx-input-radius, 6px);
        background: var(--ngx-input-bg, var(--ngx-color-surface, #ffffff));
        min-height: var(--ngx-input-height, 40px);
        overflow: hidden;
      }
      .ngx-phone-field.has-error .ngx-phone-wrap {
        border-color: var(--ngx-color-danger, #ef4444);
      }
      .ngx-phone-field.disabled .ngx-phone-wrap {
        opacity: 0.6;
      }
      .ngx-phone-country {
        border: none;
        border-inline-end: 1px solid var(--ngx-color-border, #e2e8f0);
        background: var(--ngx-color-surface-alt, #f8fafc);
        color: var(--ngx-color-text, #0f172a);
        padding: 8px 8px;
        font-size: 0.82rem;
        font-weight: 600;
        align-self: stretch;
        cursor: pointer;
      }
      .ngx-phone-input {
        flex: 1;
        min-width: 0;
        border: none;
        outline: none;
        background: transparent;
        color: var(--ngx-color-text, #0f172a);
        padding: 8px 12px;
        font-size: 0.92rem;
      }
    `,
  ],
})
export class PhoneInputComponent implements ControlValueAccessor {
  private static nextId = 0;
  readonly inputId = `ngx-phone-${++PhoneInputComponent.nextId}`;

  readonly label = input<string>('');
  readonly placeholder = input<string>('555 010 9900');
  readonly countries = input<PhoneCountryCode[]>(DEFAULT_PHONE_COUNTRIES);
  readonly defaultCountry = input<string>('US');
  readonly disabled = input<boolean>(false);
  readonly readonly = input<boolean>(false);
  readonly required = input<boolean>(false);
  readonly status = input<'default' | 'success' | 'warning' | 'error'>('default');
  readonly value = input<string | undefined>(undefined);

  readonly valueChange = output<string>();
  readonly countryChange = output<PhoneCountryCode>();

  readonly selectedCountryCode = signal<string>('US');
  readonly nationalNumber = signal<string>('');
  private readonly cvaDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  readonly activeCountry = computed(() => {
    const list = this.countries();
    return list.find(c => c.code === this.selectedCountryCode()) ?? list[0] ?? DEFAULT_PHONE_COUNTRIES[0];
  });

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  constructor() {
    effect(() => {
      const def = this.defaultCountry();
      if (!untracked(() => this.nationalNumber()) && def) {
        this.selectedCountryCode.set(def);
      }
    });
    effect(() => {
      const ext = this.value();
      if (ext !== undefined) {
        this.writeValue(ext);
      }
    });
  }

  writeValue(value: string | null): void {
    const raw = (value ?? '').trim();
    if (!raw) {
      this.nationalNumber.set('');
      return;
    }

    if (raw.startsWith('+')) {
      const sorted = [...this.countries()].sort((a, b) => b.dialCode.length - a.dialCode.length);
      const matched = sorted.find(c => raw.startsWith(c.dialCode));
      if (matched) {
        this.selectedCountryCode.set(matched.code);
        this.nationalNumber.set(raw.slice(matched.dialCode.length).trim());
        return;
      }
    }
    this.nationalNumber.set(raw);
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

  onCountryChange(event: Event): void {
    const code = (event.target as HTMLSelectElement).value;
    this.selectedCountryCode.set(code);
    this.countryChange.emit(this.activeCountry());
    this.emitNormalized();
  }

  onNumberInput(event: Event): void {
    const sanitized = (event.target as HTMLInputElement).value.replace(/[^0-9()\-\s]/g, '');
    this.nationalNumber.set(sanitized);
    (event.target as HTMLInputElement).value = sanitized;
    this.emitNormalized();
  }

  onBlur(): void {
    this.onTouched();
  }

  private emitNormalized(): void {
    const digits = this.nationalNumber().replace(/\D/g, '');
    const e164 = digits ? `${this.activeCountry().dialCode}${digits}` : '';
    this.onChange(e164);
    this.valueChange.emit(e164);
  }
}
