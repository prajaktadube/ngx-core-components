import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { DEFAULT_EN_I18N, NGX_CORE_I18N, isElementRtl } from 'ngx-core-components/i18n';
import { useFloatingPopup } from '../shared/floating-popup.util';

export interface DatePreset {
  label: string;
  getValue: () => Date;
}

@Component({
  selector: 'ngx-date-picker',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DatePickerComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ngx-date-picker" [class.has-error]="status() === 'error'" [class.disabled]="disabled()">
      @if (label()) {
        <label class="ngx-date-label" [attr.for]="inputId">{{ label() }}</label>
      }
      <div
        class="ngx-date-wrap"
        [class.open]="isOpen()"
        [class.disabled]="disabled()"
        role="button"
        tabindex="0"
        (click)="toggleCalendar()"
        (keydown.enter)="toggleCalendar()"
        (keydown.space)="toggleCalendar(); $event.preventDefault()"
        (keydown.escape)="isOpen.set(false)"
      >
        <input
          class="ngx-date-input"
          [id]="inputId"
          type="text"
          readonly
          [value]="displayValue()"
          [placeholder]="placeholder()"
          [disabled]="disabled()"
          [attr.aria-label]="label() || placeholder()"
          [attr.aria-expanded]="isOpen()"
        />
        @if (clearable() && _resolvedValue() && !disabled()) {
          <button
            type="button"
            class="ngx-date-icon-btn"
            [attr.aria-label]="i18n.datePicker.clear"
            (click)="clearValue($event)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        }
        <span class="ngx-date-icon" aria-hidden="true">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
        </span>
      </div>

      @if (isOpen()) {
        <div
          class="ngx-date-popover"
          role="dialog"
          tabindex="-1"
          [attr.aria-label]="label() || placeholder()"
          [attr.data-placement]="floatingStyle().placement"
          [style.top]="floatingStyle().top"
          [style.bottom]="floatingStyle().bottom"
          [style.left]="floatingStyle().left"
          [style.max-height]="floatingStyle().maxHeight"
          [style.z-index]="floatingStyle().zIndex"
          (click)="$event.stopPropagation()"
          (keydown.escape)="isOpen.set(false)"
        >
          @if (showPresets()) {
            <div class="ngx-date-presets">
              @for (preset of activePresets(); track preset.label) {
                <button type="button" class="preset-chip" (click)="selectPreset(preset)">{{ preset.label }}</button>
              }
            </div>
          }

          <div class="calendar-header">
            <button
              type="button"
              class="cal-nav"
              [attr.aria-label]="i18n.views?.previousMonth ?? 'Previous Month'"
              (click)="navigate(-1)"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path [attr.d]="isRtl() ? 'm9 18 6-6-6-6' : 'm15 18-6-6 6-6'" />
              </svg>
            </button>
            <button type="button" class="cal-title cal-title-btn" (click)="drillUp()">
              {{ headerTitle() }}
              @if (view() !== 'year') {
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              }
            </button>
            <button
              type="button"
              class="cal-nav"
              [attr.aria-label]="i18n.views?.nextMonth ?? 'Next Month'"
              (click)="navigate(1)"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path [attr.d]="isRtl() ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'" />
              </svg>
            </button>
          </div>

          @if (view() === 'day') {
            <div class="calendar-grid">
              @for (d of shortWeekdays(); track $index) {
                <span class="day-header">{{ d }}</span>
              }
              @for (cell of calendarDays(); track $index) {
                <button
                  type="button"
                  class="day-cell"
                  [class.other-month]="!cell.inMonth"
                  [class.selected]="isSelected(cell.date)"
                  [class.today]="isToday(cell.date)"
                  [class.disabled]="cell.disabled"
                  [disabled]="cell.disabled"
                  (click)="selectDate(cell.date)"
                >
                  {{ cell.date.getDate() }}
                </button>
              }
            </div>
          } @else if (view() === 'month') {
            <div class="period-grid">
              @for (m of monthsShort(); track m.index) {
                <button
                  type="button"
                  class="period-cell"
                  [class.selected]="isSelectedMonth(m.index)"
                  (click)="selectMonth(m.index)"
                >
                  {{ m.label }}
                </button>
              }
            </div>
          } @else {
            <div class="period-grid">
              @for (y of decadeYears(); track y) {
                <button
                  type="button"
                  class="period-cell"
                  [class.selected]="isSelectedYear(y)"
                  [class.other-month]="y < decadeStart() || y > decadeStart() + 9"
                  (click)="selectYear(y)"
                >
                  {{ y }}
                </button>
              }
            </div>
          }

          <div class="calendar-footer">
            <button type="button" class="footer-btn ghost" (click)="clearValue($event)">
              {{ i18n.datePicker.clear }}
            </button>
            <button type="button" class="footer-btn primary" (click)="selectDate(todayDate())">
              {{ i18n.datePicker.today }}
            </button>
          </div>
        </div>
      }

      @if (error()) {
        <div class="ngx-date-error">{{ error() }}</div>
      } @else if (hint()) {
        <div class="ngx-date-hint">{{ hint() }}</div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        position: relative;
      }
      .ngx-date-picker {
        font-family: var(--ngx-font-family, inherit);
      }
      .ngx-date-label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        color: var(--ngx-input-label, var(--ngx-color-text, #334155));
        margin-bottom: 6px;
      }
      .ngx-date-wrap {
        display: flex;
        align-items: center;
        height: var(--ngx-input-height, 38px);
        border: 1px solid var(--ngx-input-border, var(--ngx-color-border, #cbd5e1));
        border-radius: var(--ngx-input-radius, 8px);
        background: var(--ngx-input-bg, var(--ngx-color-surface, #ffffff));
        padding-inline: 12px 6px;
        cursor: pointer;
        gap: 4px;
        transition:
          border-color 0.15s,
          box-shadow 0.15s;
      }
      .ngx-date-wrap:hover:not(.disabled) {
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
      }
      .ngx-date-wrap.open,
      .ngx-date-wrap:focus-visible {
        outline: none;
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        box-shadow: 0 0 0 3px var(--ngx-color-primary-light, rgba(79, 70, 229, 0.16));
      }
      .ngx-date-wrap.disabled {
        cursor: not-allowed;
        opacity: 0.6;
        background: var(--ngx-color-surface-alt, #f8fafc);
      }
      .has-error .ngx-date-wrap {
        border-color: var(--ngx-color-danger, #ef4444);
      }
      .ngx-date-input {
        border: none;
        background: transparent;
        outline: none;
        flex: 1;
        min-width: 0;
        font-size: 13px;
        font-weight: 500;
        color: var(--ngx-input-text, var(--ngx-color-text, #0f172a));
        cursor: inherit;
        font-family: inherit;
      }
      .ngx-date-input::placeholder {
        color: var(--ngx-color-text-disabled, #94a3b8);
      }
      .ngx-date-icon,
      .ngx-date-icon-btn {
        width: 28px;
        height: 28px;
        border: none;
        background: transparent;
        border-radius: 6px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--ngx-color-text-secondary, #64748b);
        flex-shrink: 0;
      }
      .ngx-date-icon-btn {
        cursor: pointer;
      }
      .ngx-date-icon-btn:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-color-text, #0f172a);
      }
      .ngx-date-popover {
        position: fixed;
        background: var(--ngx-color-surface, #ffffff);
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 12px;
        box-shadow: 0 14px 36px rgba(15, 23, 42, 0.14);
        padding: 14px;
        z-index: 1100;
        width: min(296px, calc(100vw - 16px));
        overflow-y: auto;
      }
      .ngx-date-presets {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-bottom: 12px;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--ngx-color-border, #f1f5f9);
      }
      .preset-chip {
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        background: var(--ngx-color-surface-alt, #f8fafc);
        border-radius: 999px;
        padding: 3px 10px;
        min-height: 24px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        color: var(--ngx-color-text-secondary, #475569);
        font-family: inherit;
        transition: all 0.12s;
      }
      .preset-chip:hover {
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
        background: var(--ngx-color-primary-light, #eef2ff);
      }
      .calendar-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 10px;
      }
      .cal-title-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        border: none;
        background: transparent;
        border-radius: 6px;
        padding: 4px 10px;
        font-weight: 700;
        font-size: 13px;
        color: var(--ngx-color-text, #0f172a);
        cursor: pointer;
        font-family: inherit;
      }
      .cal-title-btn:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .period-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
        padding: 4px 0;
      }
      .period-cell {
        height: 44px;
        border: 1px solid transparent;
        border-radius: 8px;
        background: transparent;
        color: var(--ngx-color-text, #0f172a);
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
      }
      .period-cell:hover:not(.selected) {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .period-cell.other-month {
        color: var(--ngx-color-text-disabled, #cbd5e1);
      }
      .period-cell.selected {
        background: var(--ngx-color-primary, #4f46e5);
        color: #ffffff;
      }
      .cal-nav {
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text-secondary, #475569);
        border-radius: 8px;
        width: 30px;
        height: 30px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        transition: all 0.12s;
      }
      .cal-nav:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-color-text, #0f172a);
      }
      .calendar-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 2px;
        text-align: center;
      }
      .day-header {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: var(--ngx-color-text-secondary, #94a3b8);
        padding: 4px 0 6px;
      }
      .day-cell {
        border: 1px solid transparent;
        background: transparent;
        height: 34px;
        font-size: 12px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        border-radius: 8px;
        cursor: pointer;
        color: var(--ngx-color-text, #0f172a);
        font-family: inherit;
        transition:
          background 0.1s,
          color 0.1s;
      }
      .day-cell:hover:not(.selected) {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .day-cell.other-month {
        color: var(--ngx-color-text-disabled, #cbd5e1);
      }
      .day-cell.disabled {
        color: var(--ngx-color-text-disabled, #cbd5e1);
        cursor: not-allowed;
        text-decoration: line-through;
      }
      .day-cell.today:not(.selected) {
        font-weight: 700;
        color: var(--ngx-color-primary, #4f46e5);
        border-color: var(--ngx-color-primary, #4f46e5);
      }
      .day-cell.selected {
        background: var(--ngx-color-primary, #4f46e5);
        color: #ffffff;
        font-weight: 700;
      }
      .calendar-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid var(--ngx-color-border, #f1f5f9);
      }
      .footer-btn {
        height: 28px;
        padding: 0 12px;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        border: 1px solid transparent;
      }
      .footer-btn.ghost {
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
      }
      .footer-btn.ghost:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-color-text, #0f172a);
      }
      .footer-btn.primary {
        background: var(--ngx-color-primary-light, #e0e7ff);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .footer-btn.primary:hover {
        background: var(--ngx-color-primary, #4f46e5);
        color: #ffffff;
      }
      .ngx-date-error {
        font-size: 11px;
        color: var(--ngx-color-danger, #ef4444);
        margin-top: 4px;
      }
      .ngx-date-hint {
        font-size: 11px;
        color: var(--ngx-color-text-secondary, #64748b);
        margin-top: 4px;
      }
    `,
  ],
})
export class DatePickerComponent implements ControlValueAccessor {
  private static nextId = 0;
  readonly inputId = `ngx-dp-input-${DatePickerComponent.nextId++}`;
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  value = input<Date | string | null>(null);
  label = input<string>('');
  placeholder = input<string>('Select date...');
  disabled = input<boolean>(false);
  status = input<'normal' | 'success' | 'warning' | 'error'>('normal');
  error = input<string>('');
  hint = input<string>('');
  clearable = input<boolean>(true);
  showPresets = input<boolean>(true);
  min = input<Date | string | null>(null);
  max = input<Date | string | null>(null);

  valueChange = output<any>();

  isOpen = signal<boolean>(false);
  readonly floatingStyle = useFloatingPopup(this.hostEl, this.isOpen, {
    anchorSelector: '.ngx-date-wrap',
    preferredWidth: 296,
    estimatedHeight: 380,
    maxHeightCap: 460,
    onClose: () => {
      if (!this.isOpen()) return;
      this.isOpen.set(false);
      (this.hostEl.nativeElement.querySelector('.ngx-date-wrap') as HTMLElement | null)?.focus();
    },
  });
  view = signal<'day' | 'month' | 'year'>('day');
  currentMonth = signal<number>(new Date().getMonth());
  currentYear = signal<number>(new Date().getFullYear());
  monthsShort = computed(() => this.i18n.datePicker.months.map((m, index) => ({ index, label: m.slice(0, 3) })));
  decadeStart = computed(() => Math.floor(this.currentYear() / 10) * 10);
  decadeYears = computed(() => {
    const start = this.decadeStart() - 1;
    return Array.from({ length: 12 }, (_, i) => start + i);
  });
  headerTitle = computed(() => {
    if (this.view() === 'year') return `${this.decadeStart()} – ${this.decadeStart() + 9}`;
    if (this.view() === 'month') return `${this.currentYear()}`;
    return `${this.monthName()} ${this.currentYear()}`;
  });

  private _cvaValue = signal<Date | null>(null);
  private _cvaActive = signal(false);

  _resolvedValue = computed<Date | null>(() => {
    const raw = this._cvaActive() ? this._cvaValue() : this.value();
    if (!raw) return null;
    return raw instanceof Date ? raw : new Date(raw);
  });

  activePresets = computed<DatePreset[]>(() => [
    { label: this.i18n.datePicker.today, getValue: () => new Date() },
    {
      label: this.i18n.datePicker.yesterday ?? 'Yesterday',
      getValue: () => {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        return d;
      },
    },
    {
      label: this.i18n.datePicker.last7Days ?? 'Last 7 Days',
      getValue: () => {
        const d = new Date();
        d.setDate(d.getDate() - 7);
        return d;
      },
    },
    {
      label: this.i18n.datePicker.firstOfMonth ?? '1st of Month',
      getValue: () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    },
  ]);

  displayValue = computed(() => {
    const val = this._resolvedValue();
    if (!val) return '';
    return val.toLocaleDateString();
  });

  shortWeekdays = computed(() => this.i18n.datePicker.shortWeekdays.map(day => day.slice(0, 2)));
  monthName = computed(() => this.i18n.datePicker.months[this.currentMonth()] ?? '');

  isRtl(): boolean {
    return isElementRtl(this.hostEl.nativeElement, this.i18n);
  }

  todayDate(): Date {
    return new Date();
  }

  @HostListener('keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
    }
  }

  calendarDays = computed(() => {
    const m = this.currentMonth();
    const y = this.currentYear();
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const daysInPrevMonth = new Date(y, m, 0).getDate();

    const cells: { date: Date; inMonth: boolean; disabled: boolean }[] = [];
    for (let i = firstDay - 1; i >= 0; i--) {
      const date = new Date(y, m - 1, daysInPrevMonth - i);
      cells.push({ date, inMonth: false, disabled: this.isDateDisabled(date) });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(y, m, i);
      cells.push({ date, inMonth: true, disabled: this.isDateDisabled(date) });
    }
    const remaining = 42 - cells.length;
    for (let i = 1; i <= remaining; i++) {
      const date = new Date(y, m + 1, i);
      cells.push({ date, inMonth: false, disabled: this.isDateDisabled(date) });
    }
    return cells;
  });

  isDateDisabled(d: Date): boolean {
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const minVal = this.toValidDate(this.min());
    const maxVal = this.toValidDate(this.max());
    if (minVal && dayStart < new Date(minVal.getFullYear(), minVal.getMonth(), minVal.getDate()).getTime()) {
      return true;
    }
    if (maxVal && dayStart > new Date(maxVal.getFullYear(), maxVal.getMonth(), maxVal.getDate()).getTime()) {
      return true;
    }
    return false;
  }

  private toValidDate(raw: Date | string | null): Date | null {
    if (!raw) return null;
    const d = raw instanceof Date ? raw : new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  private onChange: (val: Date | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(val: Date | string | null): void {
    this._cvaActive.set(true);
    this._cvaValue.set(val ? (val instanceof Date ? val : new Date(val)) : null);
  }

  registerOnChange(fn: (val: Date | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  toggleCalendar(): void {
    if (this.disabled()) return;
    const next = !this.isOpen();
    if (next) {
      this.view.set('day');
      const selected = this._resolvedValue();
      if (selected) {
        this.currentMonth.set(selected.getMonth());
        this.currentYear.set(selected.getFullYear());
      }
    }
    this.isOpen.set(next);
  }

  drillUp(): void {
    if (this.view() === 'day') this.view.set('month');
    else if (this.view() === 'month') this.view.set('year');
  }

  navigate(dir: -1 | 1): void {
    if (this.view() === 'year') {
      this.currentYear.update(y => y + dir * 10);
      return;
    }
    if (this.view() === 'month') {
      this.currentYear.update(y => y + dir);
      return;
    }
    if (dir < 0) this.prevMonth();
    else this.nextMonth();
  }

  selectMonth(month: number): void {
    this.currentMonth.set(month);
    this.view.set('day');
  }

  selectYear(year: number): void {
    this.currentYear.set(year);
    this.view.set('month');
  }

  isSelectedMonth(month: number): boolean {
    const val = this._resolvedValue();
    return !!val && val.getFullYear() === this.currentYear() && val.getMonth() === month;
  }

  isSelectedYear(year: number): boolean {
    const val = this._resolvedValue();
    return !!val && val.getFullYear() === year;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen() && !this.hostEl.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  }

  selectDate(d: Date): void {
    if (this.isDateDisabled(d)) return;
    this._cvaActive.set(true);
    this._cvaValue.set(d);
    this.onChange(d);
    this.valueChange.emit(d);
    this.isOpen.set(false);
  }

  selectPreset(preset: DatePreset): void {
    const date = preset.getValue();
    this.currentMonth.set(date.getMonth());
    this.currentYear.set(date.getFullYear());
    this.selectDate(date);
  }

  clearValue(e: MouseEvent): void {
    e.stopPropagation();
    this._cvaActive.set(true);
    this._cvaValue.set(null);
    this.onChange(null);
    this.valueChange.emit(null);
    this.isOpen.set(false);
  }

  prevMonth(): void {
    if (this.currentMonth() === 0) {
      this.currentMonth.set(11);
      this.currentYear.update(y => y - 1);
    } else {
      this.currentMonth.update(m => m - 1);
    }
  }

  nextMonth(): void {
    if (this.currentMonth() === 11) {
      this.currentMonth.set(0);
      this.currentYear.update(y => y + 1);
    } else {
      this.currentMonth.update(m => m + 1);
    }
  }

  isSelected(d: Date): boolean {
    const val = this._resolvedValue();
    return val ? val.toDateString() === d.toDateString() : false;
  }

  isToday(d: Date): boolean {
    return new Date().toDateString() === d.toDateString();
  }
}
