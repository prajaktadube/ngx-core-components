import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

let nextOtpId = 0;

/**
 * Multi-cell OTP / PIN verification input supporting paste distribution,
 * RTL-aware arrow navigation, masking, and ControlValueAccessor.
 */
@Component({
  selector: 'ngx-otp-input',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => OtpInputComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ngx-otp-wrapper" [class.disabled]="isDisabled()">
      @if (label()) {
        <span class="ngx-otp-label" [id]="labelId">{{ label() }}</span>
      }

      <div
        class="ngx-otp-cells"
        role="group"
        [attr.aria-labelledby]="label() ? labelId : null"
        [attr.aria-label]="!label() ? ariaLabel() : null"
        [attr.aria-describedby]="describedById()"
      >
        @for (slot of cellIndices(); track slot) {
          <input
            #otpCell
            class="ngx-otp-cell"
            [class.filled]="!!cells()[slot]"
            [class.invalid]="resolvedStatus() === 'error'"
            [type]="masked() ? 'password' : 'text'"
            [attr.inputmode]="inputType() === 'numeric' ? 'numeric' : 'text'"
            [attr.autocomplete]="slot === 0 ? 'one-time-code' : 'off'"
            maxlength="1"
            [value]="cells()[slot] || ''"
            [disabled]="isDisabled()"
            [readOnly]="readonly()"
            [attr.aria-label]="'Digit ' + (slot + 1) + ' of ' + length()"
            [attr.aria-invalid]="resolvedStatus() === 'error' ? 'true' : null"
            (input)="onCellInput(slot, $event)"
            (keydown)="onCellKeydown(slot, $event)"
            (paste)="onCellPaste(slot, $event)"
            (focus)="onCellFocus($event)"
            (blur)="onCellBlur()"
          />
        }
      </div>

      @if (error()) {
        <div class="ngx-otp-error" [id]="errorId" role="alert">{{ error() }}</div>
      } @else if (hint()) {
        <div class="ngx-otp-hint" [id]="hintId">{{ hint() }}</div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        font-family: var(--ngx-font-family, system-ui, sans-serif);
      }
      .ngx-otp-wrapper {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .ngx-otp-label {
        font-size: 13px;
        font-weight: 500;
        color: var(--ngx-input-label, #374151);
      }
      .ngx-otp-cells {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .ngx-otp-cell {
        width: 44px;
        height: 48px;
        min-width: 40px;
        min-height: 40px;
        border: 1px solid var(--ngx-input-border, #d1d5db);
        border-radius: var(--ngx-input-radius, 8px);
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-input-text, #111827);
        text-align: center;
        font-size: 18px;
        font-weight: 600;
        outline: none;
        transition:
          border-color 0.15s ease,
          box-shadow 0.15s ease;
      }
      .ngx-otp-cell:focus {
        border-color: var(--ngx-input-focus-border, #4f46e5);
        box-shadow: 0 0 0 3px var(--ngx-input-focus-ring, rgba(79, 70, 229, 0.15));
      }
      .ngx-otp-cell.invalid {
        border-color: var(--ngx-color-danger, #ef4444);
      }
      .disabled .ngx-otp-cell {
        background: var(--ngx-input-disabled-bg, #f3f4f6);
        opacity: 0.7;
        cursor: not-allowed;
      }
      .ngx-otp-hint {
        font-size: 12px;
        color: var(--ngx-text-muted, #6b7280);
      }
      .ngx-otp-error {
        font-size: 12px;
        color: var(--ngx-color-danger, #ef4444);
      }
      :host-context(body.dark),
      :host-context([data-theme='dark']),
      :host-context(.dark) {
        .ngx-otp-label {
          color: var(--ngx-input-label, #e5e7eb);
        }
        .ngx-otp-cell {
          background: var(--ngx-input-bg, #1f2937);
          color: var(--ngx-input-text, #f9fafb);
          border-color: var(--ngx-input-border, #374151);
        }
      }
    `,
  ],
})
export class OtpInputComponent implements ControlValueAccessor {
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  readonly length = input<number>(6);
  readonly value = input<string>('');
  readonly masked = input<boolean>(false);
  readonly inputType = input<'numeric' | 'alphanumeric'>('numeric');
  readonly label = input<string>('');
  readonly ariaLabel = input<string>('One-time verification code');
  readonly hint = input<string>('');
  readonly error = input<string>('');
  readonly status = input<'default' | 'error'>('default');
  readonly disabled = input<boolean>(false);
  readonly readonly = input<boolean>(false);

  readonly valueChange = output<string>();
  readonly completed = output<string>();

  readonly cellInputs = viewChildren<ElementRef<HTMLInputElement>>('otpCell');

  private readonly uid = ++nextOtpId;
  readonly labelId = `ngx-otp-label-${this.uid}`;
  readonly hintId = `ngx-otp-hint-${this.uid}`;
  readonly errorId = `ngx-otp-err-${this.uid}`;

  private readonly cvaValue = signal<string>('');
  private readonly cvaActive = signal(false);
  private readonly cvaDisabled = signal(false);

  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  readonly resolvedStatus = computed(() => (this.error() ? 'error' : this.status()));
  readonly cellIndices = computed(() => Array.from({ length: Math.max(1, this.length()) }, (_, i) => i));

  readonly cells = computed(() => {
    const len = Math.max(1, this.length());
    const raw = this.sanitize(this.cvaActive() ? this.cvaValue() : this.value()).slice(0, len);
    return Array.from({ length: len }, (_, i) => raw[i] ?? '');
  });

  readonly describedById = computed(() => {
    if (this.error()) return this.errorId;
    if (this.hint()) return this.hintId;
    return null;
  });

  private onChange: (val: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  onCellInput(index: number, event: Event): void {
    if (this.isDisabled() || this.readonly()) return;
    const inputEl = event.target as HTMLInputElement;
    const sanitized = this.sanitize(inputEl.value);

    if (!sanitized) {
      inputEl.value = '';
      const next = [...this.cells()];
      next[index] = '';
      this.commitCells(next);
      return;
    }

    const next = [...this.cells()];
    for (let i = 0; i < sanitized.length && index + i < next.length; i++) {
      next[index + i] = sanitized[i];
    }
    inputEl.value = next[index] ?? '';
    this.commitCells(next);

    const nextFocusIdx = Math.min(next.length - 1, index + sanitized.length);
    this.focusCell(nextFocusIdx);
  }

  onCellKeydown(index: number, event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const isRtl = this.isRtl();
    const prevKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';

    if (event.key === prevKey) {
      event.preventDefault();
      this.focusCell(Math.max(0, index - 1));
      return;
    }
    if (event.key === nextKey) {
      event.preventDefault();
      this.focusCell(Math.min(this.cells().length - 1, index + 1));
      return;
    }
    if (event.key === 'Home') {
      event.preventDefault();
      this.focusCell(0);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      this.focusCell(this.cells().length - 1);
      return;
    }
    if (event.key === 'Backspace' && !this.readonly()) {
      const current = [...this.cells()];
      if (current[index]) {
        current[index] = '';
        this.commitCells(current);
      } else if (index > 0) {
        current[index - 1] = '';
        this.commitCells(current);
        this.focusCell(index - 1);
      }
      event.preventDefault();
    }
  }

  onCellPaste(index: number, event: ClipboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    const text = event.clipboardData?.getData('text') ?? '';
    const sanitized = this.sanitize(text);
    if (!sanitized) return;

    event.preventDefault();
    const next = [...this.cells()];
    for (let i = 0; i < sanitized.length && index + i < next.length; i++) {
      next[index + i] = sanitized[i];
    }
    this.commitCells(next);
    this.focusCell(Math.min(next.length - 1, index + sanitized.length));
  }

  onCellFocus(event: FocusEvent): void {
    (event.target as HTMLInputElement).select();
  }

  onCellBlur(): void {
    this.onTouched();
  }

  writeValue(value: string | null): void {
    this.cvaActive.set(true);
    this.cvaValue.set(value ?? '');
  }

  registerOnChange(fn: (val: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  private commitCells(next: string[]): void {
    const joined = next.join('');
    this.cvaActive.set(true);
    this.cvaValue.set(joined);
    this.onChange(joined);
    this.valueChange.emit(joined);
    if (next.every(cell => cell.length === 1) && joined.length === Math.max(1, this.length())) {
      this.completed.emit(joined);
    }
  }

  private sanitize(raw: string): string {
    if (!raw) return '';
    return this.inputType() === 'numeric' ? raw.replace(/\D/g, '') : raw.replace(/[^a-zA-Z0-9]/g, '');
  }

  private focusCell(index: number): void {
    this.cellInputs()[index]?.nativeElement.focus();
  }

  private isRtl(): boolean {
    const el = this.hostEl.nativeElement;
    return el.closest('[dir="rtl"]') !== null || getComputedStyle(el).direction === 'rtl';
  }
}
