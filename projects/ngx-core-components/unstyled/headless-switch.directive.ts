import { Directive, computed, forwardRef, input, model, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

/**
 * Headless switch behavior directive providing ARIA switch semantics,
 * keyboard toggling (Space/Enter), and Reactive/Template Forms support
 * without imposing any CSS styles.
 */
@Directive({
  selector: '[ngxHeadlessSwitch]',
  exportAs: 'ngxHeadlessSwitch',
  standalone: true,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NgxHeadlessSwitchDirective),
      multi: true,
    },
  ],
  host: {
    role: 'switch',
    '[attr.tabindex]': 'isDisabled() ? -1 : 0',
    '[attr.aria-checked]': 'checked()',
    '[attr.aria-disabled]': 'isDisabled() ? "true" : null',
    '[attr.aria-readonly]': 'readonly() ? "true" : null',
    '[attr.data-state]': 'checked() ? "checked" : "unchecked"',
    '[attr.data-disabled]': 'isDisabled() ? "" : null',
    '(click)': 'onHostClick($event)',
    '(keydown)': 'onHostKeydown($event)',
    '(blur)': 'onHostBlur()',
  },
})
export class NgxHeadlessSwitchDirective implements ControlValueAccessor {
  checked = model<boolean>(false);
  disabled = input<boolean>(false);
  readonly = input<boolean>(false);

  private readonly cvaDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  private onChange: (val: boolean) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  onHostClick(event: Event): void {
    if (this.isDisabled()) {
      event.preventDefault();
      return;
    }
    this.toggle();
  }

  onHostKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      this.toggle();
    }
  }

  onHostBlur(): void {
    this.onTouched();
  }

  toggle(): void {
    if (this.isDisabled() || this.readonly()) return;
    const next = !this.checked();
    this.checked.set(next);
    this.onChange(next);
    this.onTouched();
  }

  writeValue(value: boolean): void {
    this.checked.set(Boolean(value));
  }

  registerOnChange(fn: (val: boolean) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }
}
