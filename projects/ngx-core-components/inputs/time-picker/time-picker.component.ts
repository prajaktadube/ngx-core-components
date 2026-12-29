import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DEFAULT_EN_I18N, NGX_CORE_I18N } from 'ngx-core-components/i18n';
import { useFloatingPopup } from '../shared/floating-popup.util';

@Component({
  selector: 'ngx-time-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => TimePickerComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ngx-time-picker">
      @if (label()) {
        <label class="tp-label" [attr.for]="inputId">{{ label() }}</label>
      }
      <div
        class="tp-input-wrap"
        [class.focused]="focused() || isOpen()"
        (focusin)="focused.set(true)"
        (focusout)="onFocusOut($event)"
      >
        <input
          class="tp-text-input"
          [id]="inputId"
          type="text"
          [value]="textValue()"
          [placeholder]="inputPlaceholder()"
          [attr.aria-label]="label() || 'Time value'"
          (input)="onTextInput($event)"
          (keydown)="onInputKeydown($event)"
          (keydown.escape)="cancelPopup()"
        />
        <button
          type="button"
          class="tp-clock-btn"
          aria-label="Open time picker"
          [attr.aria-expanded]="isOpen()"
          (click)="togglePopup($event)"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        </button>
      </div>

      @if (isOpen()) {
        <div
          class="tp-popover"
          role="dialog"
          tabindex="-1"
          aria-label="Choose time"
          [style.top]="floatingStyle().top"
          [style.bottom]="floatingStyle().bottom"
          [style.left]="floatingStyle().left"
          [style.z-index]="floatingStyle().zIndex"
          (click)="$event.stopPropagation()"
          (keydown.escape)="isOpen.set(false)"
        >
          <div class="tp-columns" [class.has-ampm]="use12h()">
            <div class="tp-col">
              <div class="tp-col-header">{{ i18n.datePicker.hour ?? 'Hour' }}</div>
              <div class="tp-col-list" role="listbox" aria-label="Hours">
                @for (h of hours(); track h) {
                  <button
                    type="button"
                    role="option"
                    class="tp-opt"
                    [class.active]="draftDisplayHour() === h"
                    [attr.aria-selected]="draftDisplayHour() === h"
                    (click)="selectHour(h)"
                  >
                    {{ pad(h) }}
                  </button>
                }
              </div>
            </div>

            <div class="tp-col">
              <div class="tp-col-header">{{ i18n.datePicker.minute ?? 'Min' }}</div>
              <div class="tp-col-list" role="listbox" aria-label="Minutes">
                @for (m of minutes(); track m) {
                  <button
                    type="button"
                    role="option"
                    class="tp-opt"
                    [class.active]="draftMinute() === m"
                    [attr.aria-selected]="draftMinute() === m"
                    (click)="selectMinute(m)"
                  >
                    {{ pad(m) }}
                  </button>
                }
              </div>
            </div>

            @if (use12h()) {
              <div class="tp-col tp-col-ampm">
                <div class="tp-col-header">AM/PM</div>
                <div class="tp-col-list" role="listbox" aria-label="Period">
                  <button
                    type="button"
                    role="option"
                    class="tp-opt"
                    [class.active]="draftPeriod() === 'AM'"
                    [attr.aria-selected]="draftPeriod() === 'AM'"
                    (click)="selectPeriod('AM')"
                  >
                    AM
                  </button>
                  <button
                    type="button"
                    role="option"
                    class="tp-opt"
                    [class.active]="draftPeriod() === 'PM'"
                    [attr.aria-selected]="draftPeriod() === 'PM'"
                    (click)="selectPeriod('PM')"
                  >
                    PM
                  </button>
                </div>
              </div>
            }
          </div>

          <div class="tp-footer">
            <button type="button" class="tp-footer-btn ghost" (click)="setNow()">
              {{ i18n.datePicker.now ?? 'Now' }}
            </button>
            <div class="tp-footer-actions">
              <button type="button" class="tp-footer-btn cancel" (click)="cancelPopup()">
                {{ i18n.datePicker.cancel }}
              </button>
              <button type="button" class="tp-footer-btn primary" (click)="commitDraft()">
                {{ i18n.datePicker.set ?? 'Set' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        position: relative;
        font-family: var(--ngx-font-family, inherit);
      }
      .tp-label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        color: var(--ngx-input-label, var(--ngx-color-text, #334155));
        margin-bottom: 6px;
      }
      .tp-input-wrap {
        display: inline-flex;
        align-items: center;
        height: var(--ngx-input-height, 38px);
        border: 1px solid var(--ngx-input-border, var(--ngx-color-border, #cbd5e1));
        border-radius: var(--ngx-input-radius, 8px);
        background: var(--ngx-input-bg, var(--ngx-color-surface, #ffffff));
        padding-inline: 12px 4px;
        min-width: 170px;
        transition:
          border-color 0.15s,
          box-shadow 0.15s;
      }
      .tp-input-wrap:hover {
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
      }
      .tp-input-wrap.focused {
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        box-shadow: 0 0 0 3px var(--ngx-color-primary-light, rgba(79, 70, 229, 0.16));
      }
      .tp-text-input {
        flex: 1;
        min-width: 96px;
        border: none;
        background: transparent;
        font-size: 13px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        color: var(--ngx-input-text, var(--ngx-color-text, #0f172a));
        outline: none;
        font-family: inherit;
      }
      .tp-text-input::placeholder {
        color: var(--ngx-color-text-disabled, #94a3b8);
      }
      .tp-clock-btn {
        width: 30px;
        height: 30px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition:
          background 0.12s,
          color 0.12s;
      }
      .tp-clock-btn:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
      }
      .tp-popover {
        position: fixed;
        width: 236px;
        background: var(--ngx-color-surface, #ffffff);
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 12px;
        box-shadow: 0 14px 36px rgba(15, 23, 42, 0.14);
        overflow: hidden;
        z-index: 1100;
      }
      .tp-columns {
        display: grid;
        grid-template-columns: 1fr 1fr;
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
      }
      .tp-columns.has-ampm {
        grid-template-columns: 1fr 1fr 0.9fr;
      }
      .tp-col + .tp-col {
        border-inline-start: 1px solid var(--ngx-color-border, #f1f5f9);
      }
      .tp-col-header {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        text-align: center;
        padding: 8px 4px 6px;
        color: var(--ngx-color-text-secondary, #64748b);
        background: var(--ngx-color-surface-alt, #f8fafc);
        border-bottom: 1px solid var(--ngx-color-border, #f1f5f9);
      }
      .tp-col-list {
        position: relative;
        max-height: 204px;
        overflow-y: auto;
        padding: 4px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .tp-opt {
        height: 30px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-color-text, #1e293b);
        font-size: 12px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        cursor: pointer;
        font-family: inherit;
        transition:
          background 0.1s,
          color 0.1s;
      }
      .tp-opt:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .tp-opt.active {
        background: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        color: #ffffff;
        font-weight: 700;
      }
      .tp-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 10px;
        background: var(--ngx-color-surface-alt, #f8fafc);
        gap: 6px;
      }
      .tp-footer-actions {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .tp-footer-btn {
        height: 28px;
        padding: 0 10px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        border: 1px solid transparent;
      }
      .tp-footer-btn.ghost {
        background: transparent;
        color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
      }
      .tp-footer-btn.ghost:hover {
        background: var(--ngx-color-primary-light, #e0e7ff);
      }
      .tp-footer-btn.cancel {
        background: transparent;
        border-color: var(--ngx-color-border, #cbd5e1);
        color: var(--ngx-color-text-secondary, #475569);
      }
      .tp-footer-btn.cancel:hover {
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
      }
      .tp-footer-btn.primary {
        background: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        color: #ffffff;
      }
      .tp-footer-btn.primary:hover {
        filter: brightness(0.94);
      }
    `,
  ],
})
export class TimePickerComponent implements ControlValueAccessor {
  private static nextId = 0;
  readonly inputId = `ngx-tp-input-${TimePickerComponent.nextId++}`;
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  label = input('');
  use12h = input(false);
  minuteStep = input(1);
  value = input('09:00');
  hour24 = signal(9);
  minute = signal(0);
  draftHour24 = signal(9);
  draftMinute = signal(0);
  focused = signal(false);
  isOpen = signal(false);
  textValue = signal('09:00');
  timeChange = output<string>();

  private onChange: (val: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  readonly floatingStyle = useFloatingPopup(this.hostEl, this.isOpen, {
    anchorSelector: '.tp-input-wrap',
    preferredWidth: 236,
    estimatedHeight: 280,
    onClose: () => this.cancelPopup(),
  });

  hours = computed(() =>
    this.use12h() ? Array.from({ length: 12 }, (_, i) => i + 1) : Array.from({ length: 24 }, (_, i) => i)
  );
  period = computed<'AM' | 'PM'>(() => (this.hour24() >= 12 ? 'PM' : 'AM'));
  displayHour = computed(() => (this.use12h() ? this.hour24() % 12 || 12 : this.hour24()));
  draftPeriod = computed<'AM' | 'PM'>(() => (this.draftHour24() >= 12 ? 'PM' : 'AM'));
  draftDisplayHour = computed(() => (this.use12h() ? this.draftHour24() % 12 || 12 : this.draftHour24()));
  inputPlaceholder = computed(() => (this.use12h() ? 'hh:mm AM' : 'HH:mm'));
  minutes = computed(() => {
    const step = Math.max(1, Math.min(30, Math.round(this.minuteStep())));
    const list: number[] = [];
    for (let m = 0; m < 60; m += step) list.push(m);
    const active = this.draftMinute();
    if (!list.includes(active)) {
      list.push(active);
      list.sort((a, b) => a - b);
    }
    return list;
  });

  pad = (n: number) => n.toString().padStart(2, '0');

  constructor() {
    effect(() => {
      const parsed = this.parseTime(this.value());
      if (parsed) {
        this.applyTime(parsed.hour24, parsed.minute);
      }
    });
  }

  writeValue(val: string | null): void {
    const parsed = val ? this.parseTime(val) : null;
    if (parsed) this.applyTime(parsed.hour24, parsed.minute);
  }

  registerOnChange(fn: (val: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen() && !this.hostEl.nativeElement.contains(event.target as Node)) {
      this.cancelPopup();
    }
  }

  togglePopup(event: MouseEvent): void {
    event.stopPropagation();
    if (this.isOpen()) {
      this.cancelPopup();
      return;
    }
    this.draftHour24.set(this.hour24());
    this.draftMinute.set(this.minute());
    this.isOpen.set(true);
    setTimeout(() => {
      const lists = this.hostEl.nativeElement.querySelectorAll('.tp-col-list');
      lists.forEach((list: Element) => {
        const active = list.querySelector('.tp-opt.active') as HTMLElement | null;
        if (active) {
          const container = list as HTMLElement;
          container.scrollTop = active.offsetTop - container.clientHeight / 2 + active.clientHeight / 2;
        }
      });
    }, 0);
  }

  selectHour(selectedHour: number): void {
    const hour24 = this.use12h() ? this.to24Hour(selectedHour, this.draftPeriod()) : selectedHour;
    this.draftHour24.set(Math.max(0, Math.min(23, hour24)));
  }

  selectMinute(min: number): void {
    this.draftMinute.set(Math.max(0, Math.min(59, min)));
  }

  selectPeriod(p: 'AM' | 'PM'): void {
    this.draftHour24.set(this.to24Hour(this.draftDisplayHour(), p));
  }

  setNow(): void {
    const now = new Date();
    this.applyTime(now.getHours(), now.getMinutes(), true);
    this.isOpen.set(false);
  }

  commitDraft(): void {
    this.applyTime(this.draftHour24(), this.draftMinute(), true);
    this.isOpen.set(false);
  }

  cancelPopup(): void {
    this.draftHour24.set(this.hour24());
    this.draftMinute.set(this.minute());
    this.isOpen.set(false);
  }

  onInputKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    const dir = event.key === 'ArrowUp' ? 1 : -1;
    if (event.shiftKey) {
      this.applyTime((this.hour24() + dir + 24) % 24, this.minute(), true);
    } else {
      const step = Math.max(1, Math.min(30, Math.round(this.minuteStep())));
      const total = (this.hour24() * 60 + this.minute() + dir * step + 1440) % 1440;
      this.applyTime(Math.floor(total / 60), total % 60, true);
    }
  }

  onHour(e: Event): void {
    const h = +(e.target as HTMLSelectElement).value;
    const hour24 = this.use12h() ? this.to24Hour(h, this.period()) : h;
    this.applyTime(hour24, this.minute(), true);
  }

  onMin(e: Event): void {
    this.applyTime(this.hour24(), +(e.target as HTMLSelectElement).value, true);
  }

  onAmPm(e: Event): void {
    this.applyTime(
      this.to24Hour(this.displayHour(), (e.target as HTMLSelectElement).value as 'AM' | 'PM'),
      this.minute(),
      true
    );
  }

  onTextInput(e: Event): void {
    const nextValue = (e.target as HTMLInputElement).value;
    this.textValue.set(nextValue);
    const parsed = this.parseTime(nextValue);
    if (parsed) {
      this.applyTime(parsed.hour24, parsed.minute, true);
    }
  }

  onFocusOut(event: FocusEvent): void {
    const host = event.currentTarget as HTMLElement | null;
    const nextTarget = event.relatedTarget as Node | null;
    if (!host?.contains(nextTarget)) {
      this.focused.set(false);
      this.syncTextValue();
      this.onTouched();
    }
  }

  private applyTime(hour24: number, minute: number, emit = false): void {
    const safeHour = Math.max(0, Math.min(23, hour24));
    const safeMinute = Math.max(0, Math.min(59, minute));
    this.hour24.set(safeHour);
    this.minute.set(safeMinute);
    this.draftHour24.set(safeHour);
    this.draftMinute.set(safeMinute);
    this.syncTextValue();
    if (emit) {
      const formatted = this.formatOutput(safeHour, safeMinute);
      this.onChange(formatted);
      this.timeChange.emit(formatted);
    }
  }

  private syncTextValue(): void {
    const display = this.use12h()
      ? `${this.pad(this.displayHour())}:${this.pad(this.minute())} ${this.period()}`
      : this.formatOutput(this.hour24(), this.minute());
    this.textValue.set(display);
  }

  private parseTime(value: string): { hour24: number; minute: number } | null {
    const match = value.trim().match(/^(\d{1,2}):(\d{2})(?:\s*([AaPp][Mm]))?$/);
    if (!match) return null;

    const hour = Number(match[1]);
    const minute = Number(match[2]);
    const meridiem = match[3]?.toUpperCase() as 'AM' | 'PM' | undefined;

    if (!Number.isInteger(hour) || !Number.isInteger(minute) || minute < 0 || minute > 59) return null;
    if (meridiem) {
      if (hour < 1 || hour > 12) return null;
      return { hour24: this.to24Hour(hour, meridiem), minute };
    }
    if (hour < 0 || hour > 23) return null;
    return { hour24: hour, minute };
  }

  private to24Hour(displayHour: number, period: 'AM' | 'PM'): number {
    if (period === 'AM') return displayHour === 12 ? 0 : displayHour;
    return displayHour === 12 ? 12 : displayHour + 12;
  }

  private formatOutput(hour24: number, minute: number): string {
    return `${this.pad(hour24)}:${this.pad(minute)}`;
  }
}
