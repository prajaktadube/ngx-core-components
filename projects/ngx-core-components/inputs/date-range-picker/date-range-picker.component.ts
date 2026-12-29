import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DEFAULT_EN_I18N, NGX_CORE_I18N } from 'ngx-core-components/i18n';
import { useFloatingPopup } from '../shared/floating-popup.util';

export interface DateRangePreset {
  label: string;
  start: Date | string;
  end: Date | string;
}

interface CalendarDay {
  key: string;
  date: Date;
  inMonth: boolean;
  isToday: boolean;
  isStart: boolean;
  isEnd: boolean;
  inRange: boolean;
  inPreview: boolean;
  disabled: boolean;
}

@Component({
  selector: 'ngx-date-range-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-date-range-picker">
      @if (label()) {
        <span [id]="labelId" class="drp-label">{{ label() }}</span>
      }
      <div
        class="drp-inputs"
        [class.open]="open()"
        [class.disabled]="disabled()"
        role="button"
        tabindex="0"
        [attr.aria-expanded]="open()"
        [attr.aria-labelledby]="label() ? labelId : null"
        (click)="toggleOpen()"
        (keydown.enter)="toggleOpen()"
        (keydown.space)="toggleOpen(); $event.preventDefault()"
        (keydown.escape)="open.set(false)"
      >
        <input
          class="drp-input"
          type="text"
          readonly
          [value]="startDate()"
          placeholder="Start date"
          [disabled]="disabled()"
        />
        <span class="drp-sep" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M5 12h14m-4-4 4 4-4 4" />
          </svg>
        </span>
        <input
          class="drp-input"
          type="text"
          readonly
          [value]="endDate()"
          placeholder="End date"
          [disabled]="disabled()"
        />
        @if ((startDate() || endDate()) && !disabled()) {
          <button type="button" class="drp-icon-btn" aria-label="Clear range" (click)="clearRange($event)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        }
        <span class="drp-icon" aria-hidden="true">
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
      @if (open()) {
        <div
          class="drp-calendar-wrap"
          role="dialog"
          tabindex="-1"
          [style.top]="floatingStyle().top"
          [style.bottom]="floatingStyle().bottom"
          [style.left]="floatingStyle().left"
          [style.z-index]="floatingStyle().zIndex"
          (click)="$event.stopPropagation()"
          (keydown.escape)="open.set(false); openChange.emit(false)"
        >
          @if (presets().length > 0) {
            <div class="drp-presets">
              <span class="presets-heading">{{ i18n.datePicker.quickRange ?? 'Quick Range' }}</span>
              @for (preset of presets(); track preset.label) {
                <button class="preset-btn" type="button" (click)="applyPreset(preset)">
                  {{ preset.label }}
                </button>
              }
            </div>
          }

          <div class="drp-calendar">
            <div class="drp-months" [class.dual]="calendars() === 2" (mouseleave)="hoverDate.set('')">
              @for (panel of calendarPanels(); track panel.id; let idx = $index) {
                <div class="drp-month-panel">
                  <div class="cal-header">
                    @if (idx === 0) {
                      <button class="cal-nav" type="button" (click)="prevMonth($event)" aria-label="Previous month">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2.2"
                        >
                          <path d="m15 18-6-6 6-6" />
                        </svg>
                      </button>
                    } @else {
                      <span class="cal-nav-spacer"></span>
                    }
                    <span class="cal-title">{{ monthName(panel.month) }} {{ panel.year }}</span>
                    @if (idx === calendarPanels().length - 1) {
                      <button class="cal-nav" type="button" (click)="nextMonth($event)" aria-label="Next month">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2.2"
                        >
                          <path d="m9 18 6-6-6-6" />
                        </svg>
                      </button>
                    } @else {
                      <span class="cal-nav-spacer"></span>
                    }
                  </div>
                  <div class="cal-grid" role="grid">
                    @for (day of weekDays(); track day) {
                      <div class="cal-weekday">{{ day }}</div>
                    }
                    @for (cell of panel.days; track cell.key) {
                      <button
                        type="button"
                        class="cal-day"
                        role="gridcell"
                        [class.other-month]="!cell.inMonth"
                        [class.in-range]="cell.inRange"
                        [class.in-preview]="cell.inPreview"
                        [class.range-start]="cell.isStart"
                        [class.range-end]="cell.isEnd"
                        [class.range-single]="cell.isStart && cell.isEnd"
                        [class.today]="cell.isToday"
                        [class.disabled]="cell.disabled"
                        [attr.data-date]="cell.key"
                        [attr.aria-selected]="cell.isStart || cell.isEnd"
                        [disabled]="cell.disabled"
                        (mouseenter)="onDayHover(cell)"
                        (click)="selectDay(cell.date, $event)"
                        (keydown)="onDayKeydown($event, cell.date)"
                      >
                        {{ cell.date.getDate() }}
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
            <div class="drp-footer">
              <button type="button" class="footer-btn ghost" (click)="clearRange($event)">
                {{ i18n.datePicker.clear }}
              </button>
              <span class="footer-status">
                @if (startDate() && !endDate()) {
                  {{ i18n.datePicker.pickEndDate ?? 'Pick end date' }}
                } @else if (startDate() && endDate()) {
                  {{ startDate() }} → {{ endDate() }}
                }
              </span>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        position: relative;
        font-family: var(--ngx-font-family, inherit);
      }
      .drp-label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        color: var(--ngx-input-label, var(--ngx-color-text, #334155));
        margin-bottom: 6px;
      }
      .drp-inputs {
        display: flex;
        align-items: center;
        height: var(--ngx-input-height, 38px);
        gap: 6px;
        padding-inline: 12px 6px;
        border: 1px solid var(--ngx-input-border, var(--ngx-color-border, #cbd5e1));
        border-radius: var(--ngx-input-radius, 8px);
        cursor: pointer;
        background: var(--ngx-input-bg, var(--ngx-color-surface, #fff));
        transition:
          border-color 0.15s,
          box-shadow 0.15s;
      }
      .drp-inputs:hover:not(.disabled) {
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
      }
      .drp-inputs.open,
      .drp-inputs:focus-visible {
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        outline: none;
        box-shadow: 0 0 0 3px var(--ngx-color-primary-light, rgba(79, 70, 229, 0.16));
      }
      .drp-inputs.disabled {
        cursor: not-allowed;
        opacity: 0.6;
        background: var(--ngx-color-surface-alt, #f8fafc);
      }
      .drp-input {
        border: none;
        background: transparent;
        font-size: 13px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        color: var(--ngx-input-text, var(--ngx-color-text, #0f172a));
        outline: none;
        cursor: inherit;
        width: 96px;
        font-family: inherit;
      }
      .drp-input::placeholder {
        color: var(--ngx-color-text-disabled, #94a3b8);
      }
      .drp-sep {
        display: inline-flex;
        color: var(--ngx-color-text-secondary, #94a3b8);
        flex-shrink: 0;
      }
      .drp-icon,
      .drp-icon-btn {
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
      .drp-icon {
        margin-inline-start: auto;
      }
      .drp-icon-btn {
        cursor: pointer;
        margin-inline-start: auto;
      }
      .drp-icon-btn + .drp-icon {
        margin-inline-start: 0;
      }
      .drp-icon-btn:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-color-text, #0f172a);
      }
      .drp-calendar-wrap {
        position: fixed;
        display: flex;
        gap: 14px;
        background: var(--ngx-color-surface, #fff);
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 12px;
        box-shadow: 0 14px 36px rgba(15, 23, 42, 0.14);
        z-index: 1100;
        padding: 14px;
      }
      .drp-presets {
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 122px;
        padding-inline-end: 12px;
        border-inline-end: 1px solid var(--ngx-color-border, #e2e8f0);
      }
      .presets-heading {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        color: var(--ngx-color-text-secondary, #94a3b8);
        padding: 2px 8px 6px;
      }
      .preset-btn {
        border: none;
        border-radius: 7px;
        background: transparent;
        color: var(--ngx-color-text-secondary, #475569);
        cursor: pointer;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        padding: 7px 10px;
        text-align: start;
        transition: all 0.12s;
      }
      .preset-btn:hover,
      .preset-btn:focus-visible {
        background: var(--ngx-color-primary-light, #e0e7ff);
        color: var(--ngx-color-primary, #4f46e5);
        outline: none;
      }
      .drp-months {
        display: flex;
        gap: 18px;
      }
      .drp-month-panel {
        flex-shrink: 0;
      }
      .cal-nav-spacer {
        width: 30px;
        height: 30px;
        display: inline-block;
      }
      .cal-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
      }
      .cal-nav {
        background: var(--ngx-color-surface, #fff);
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 8px;
        cursor: pointer;
        width: 30px;
        height: 30px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        color: var(--ngx-color-text-secondary, #475569);
        transition: all 0.12s;
      }
      .cal-nav:hover,
      .cal-nav:focus-visible {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-color-text, #0f172a);
        outline: none;
      }
      .cal-title {
        font-weight: 700;
        font-size: 13px;
        color: var(--ngx-color-text, #0f172a);
      }
      .cal-grid {
        display: grid;
        grid-template-columns: repeat(7, 36px);
        row-gap: 3px;
        column-gap: 0;
      }
      .cal-weekday {
        text-align: center;
        font-size: 10px;
        font-weight: 700;
        color: var(--ngx-color-text-secondary, #94a3b8);
        padding: 4px 0 6px;
        text-transform: uppercase;
        letter-spacing: 0.4px;
      }
      .cal-day {
        width: 36px;
        height: 34px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        border-radius: 8px;
        cursor: pointer;
        transition:
          background 0.1s,
          color 0.1s;
        color: var(--ngx-color-text, #0f172a);
        border: 1px solid transparent;
        background: transparent;
        font-family: inherit;
      }
      .cal-day:hover:not(.range-start):not(.range-end):not(.disabled),
      .cal-day:focus-visible:not(.range-start):not(.range-end):not(.disabled) {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        outline: none;
      }
      .cal-day.other-month {
        color: var(--ngx-color-text-disabled, #cbd5e1);
      }
      .cal-day.disabled {
        color: var(--ngx-color-text-disabled, #cbd5e1);
        cursor: not-allowed;
        text-decoration: line-through;
      }
      .cal-day.in-range {
        background: var(--ngx-color-primary-light, #e0e7ff);
        color: var(--ngx-color-primary, #4f46e5);
        border-radius: 0;
      }
      .cal-day.in-preview:not(.range-start):not(.range-end) {
        background: var(--ngx-color-primary-light, rgba(79, 70, 229, 0.12));
        color: var(--ngx-color-primary, #4f46e5);
        border-radius: 0;
      }
      .cal-day.range-start,
      .cal-day.range-end {
        background: var(--ngx-color-primary, #4f46e5);
        color: #fff;
        font-weight: 700;
      }
      .cal-day.range-start {
        border-radius: 8px 0 0 8px;
      }
      .cal-day.range-end {
        border-radius: 0 8px 8px 0;
      }
      .cal-day.range-single {
        border-radius: 8px;
      }
      .cal-day.today:not(.range-start):not(.range-end) {
        font-weight: 700;
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .drp-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid var(--ngx-color-border, #f1f5f9);
        gap: 8px;
      }
      .footer-btn {
        height: 26px;
        padding: 0 10px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        border: none;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
      }
      .footer-btn:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-color-text, #0f172a);
      }
      .footer-status {
        font-size: 11px;
        color: var(--ngx-color-text-secondary, #64748b);
        font-variant-numeric: tabular-nums;
      }
      @media (max-width: 720px) {
        .drp-calendar-wrap {
          flex-direction: column;
          width: max-content;
          max-width: calc(100vw - 24px);
        }
        .drp-months.dual {
          flex-direction: column;
          gap: 12px;
        }
        .drp-presets {
          flex-direction: row;
          flex-wrap: wrap;
          min-width: 0;
          padding: 0 0 10px;
          border-inline-end: 0;
          border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
        }
      }
    `,
  ],
})
export class DateRangePickerComponent {
  private static nextId = 0;
  readonly labelId = `ngx-drp-label-${DateRangePickerComponent.nextId++}`;
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  label = input('');
  start = input<Date | string | null>(null);
  end = input<Date | string | null>(null);
  min = input<Date | string | null>(null);
  max = input<Date | string | null>(null);
  disabledDates = input<(Date | string)[]>([]);
  presets = input<DateRangePreset[]>(DateRangePickerComponent.createDefaultPresets());
  weekStartsOn = input<0 | 1 | 2 | 3 | 4 | 5 | 6>(0);
  calendars = input<1 | 2>(2);
  disabled = input(false);

  startDate = signal<string>('');
  endDate = signal<string>('');
  hoverDate = signal<string>('');
  open = signal(false);
  private picking = signal<'start' | 'end'>('start');
  viewMonth = signal(new Date().getMonth());
  viewYear = signal(new Date().getFullYear());

  rangeChange = output<{ start: string; end: string }>();
  openChange = output<boolean>();

  readonly floatingStyle = useFloatingPopup(this.hostEl, this.open, {
    anchorSelector: '.drp-inputs',
    preferredWidth: 690,
    estimatedHeight: 360,
    onClose: () => {
      this.open.set(false);
      this.hoverDate.set('');
      this.openChange.emit(false);
    },
  });

  private monthNames = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  private baseWeekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  private syncInputs = effect(() => {
    const start = this.toDateString(this.start());
    const end = this.toDateString(this.end());
    this.startDate.set(start);
    this.endDate.set(end);
    const initialView = this.parseLocalDate(start || end);
    if (initialView) {
      this.viewMonth.set(initialView.getMonth());
      this.viewYear.set(initialView.getFullYear());
    }
  });

  weekDays = computed(() => {
    const start = this.weekStartsOn();
    return [...this.baseWeekDays.slice(start), ...this.baseWeekDays.slice(0, start)];
  });

  calendarDays = computed<CalendarDay[]>(() => this.buildMonthDays(this.viewYear(), this.viewMonth()));

  calendarPanels = computed(() => {
    const y = this.viewYear();
    const m = this.viewMonth();
    const panels = [{ id: `${y}-${m}`, year: y, month: m, days: this.buildMonthDays(y, m) }];
    if (this.calendars() === 2) {
      const ny = m === 11 ? y + 1 : y;
      const nm = m === 11 ? 0 : m + 1;
      panels.push({ id: `${ny}-${nm}`, year: ny, month: nm, days: this.buildMonthDays(ny, nm) });
    }
    return panels;
  });

  private buildMonthDays(y: number, m: number): CalendarDay[] {
    const firstDay = new Date(y, m, 1).getDay();
    const offset = (firstDay - this.weekStartsOn() + 7) % 7;
    const days: CalendarDay[] = [];
    const today = this.startOfDay(new Date());
    const s = this.parseLocalDate(this.startDate());
    const e = this.parseLocalDate(this.endDate());
    const h = this.picking() === 'end' && s && !e ? this.parseLocalDate(this.hoverDate()) : null;
    const pStart = h && s ? (h < s ? h : s) : null;
    const pEnd = h && s ? (h < s ? s : h) : null;

    for (let i = 0; i < 42; i++) {
      const date = this.startOfDay(new Date(y, m, i - offset + 1));
      const key = this.formatLocalDate(date);
      days.push({
        key,
        date,
        inMonth: date.getMonth() === m,
        isToday: date.getTime() === today.getTime(),
        isStart: s ? date.getTime() === s.getTime() : false,
        isEnd: e ? date.getTime() === e.getTime() : false,
        inRange: !!(s && e && date > s && date < e),
        inPreview: !!(pStart && pEnd && date >= pStart && date <= pEnd),
        disabled: this.isDateDisabled(date),
      });
    }
    return days;
  }

  onDayHover(cell: CalendarDay): void {
    if (this.picking() === 'end' && this.startDate() && !cell.disabled) {
      this.hoverDate.set(cell.key);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.hostEl.nativeElement.contains(event.target as Node)) {
      this.open.set(false);
      this.openChange.emit(false);
    }
  }

  monthName(m: number): string {
    return this.monthNames[m] ?? '';
  }

  toggleOpen(): void {
    if (this.disabled()) return;
    this.open.update(v => {
      const next = !v;
      this.openChange.emit(next);
      return next;
    });
  }

  clearRange(event: Event): void {
    event.stopPropagation();
    this.startDate.set('');
    this.endDate.set('');
    this.picking.set('start');
    this.rangeChange.emit({ start: '', end: '' });
  }

  prevMonth(e: Event): void {
    e.stopPropagation();
    if (this.viewMonth() === 0) {
      this.viewMonth.set(11);
      this.viewYear.update(y => y - 1);
    } else {
      this.viewMonth.update(m => m - 1);
    }
  }

  nextMonth(e: Event): void {
    e.stopPropagation();
    if (this.viewMonth() === 11) {
      this.viewMonth.set(0);
      this.viewYear.update(y => y + 1);
    } else {
      this.viewMonth.update(m => m + 1);
    }
  }

  selectDay(date: Date, e?: Event): void {
    e?.stopPropagation();
    if (this.disabled() || this.isDateDisabled(date)) return;

    const ds = this.formatLocalDate(date);
    if (this.picking() === 'start' || !this.startDate()) {
      this.startDate.set(ds);
      this.endDate.set('');
      this.picking.set('end');
      return;
    }

    if (ds >= this.startDate()) {
      this.endDate.set(ds);
      this.hoverDate.set('');
      this.picking.set('start');
      this.emitRange(ds);
      this.open.set(false);
      this.openChange.emit(false);
    } else {
      this.startDate.set(ds);
      this.endDate.set('');
      this.hoverDate.set('');
    }
  }

  applyPreset(preset: DateRangePreset): void {
    const start = this.toDateString(preset.start);
    const end = this.toDateString(preset.end);
    if (!start || !end) return;

    this.startDate.set(start);
    this.endDate.set(end);
    this.picking.set('start');
    const view = this.parseLocalDate(start);
    if (view) {
      this.viewMonth.set(view.getMonth());
      this.viewYear.set(view.getFullYear());
    }
    this.rangeChange.emit({ start, end });
    this.open.set(false);
    this.openChange.emit(false);
  }

  onDayKeydown(event: KeyboardEvent, date: Date): void {
    const currentTarget = event.currentTarget;
    const isRtl = currentTarget instanceof HTMLElement && currentTarget.closest('[dir="rtl"]') !== null;
    const horizontalDirection = isRtl ? -1 : 1;
    const deltas: Record<string, number> = {
      ArrowLeft: -horizontalDirection,
      ArrowRight: horizontalDirection,
      ArrowUp: -7,
      ArrowDown: 7,
    };

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.selectDay(date, event);
      return;
    }

    const delta = deltas[event.key];
    if (!delta) return;

    event.preventDefault();
    const next = new Date(date);
    next.setDate(date.getDate() + delta);
    this.viewMonth.set(next.getMonth());
    this.viewYear.set(next.getFullYear());
    queueMicrotask(() => {
      const target = document.querySelector<HTMLButtonElement>(
        `.cal-day[data-date="${this.formatLocalDate(next)}"]:not(:disabled)`
      );
      target?.focus();
    });
  }

  private emitRange(end: string): void {
    this.rangeChange.emit({ start: this.startDate(), end });
  }

  private isDateDisabled(date: Date): boolean {
    const min = this.parseLocalDate(this.toDateString(this.min()));
    const max = this.parseLocalDate(this.toDateString(this.max()));
    const key = this.formatLocalDate(date);
    const disabledSet = new Set(
      this.disabledDates()
        .map(item => this.toDateString(item))
        .filter(Boolean)
    );

    return !!((min && date < min) || (max && date > max) || disabledSet.has(key));
  }

  private parseLocalDate(value: string): Date | null {
    if (!value) return null;
    const [year, month, day] = value.split('-').map(Number);
    if (!year || !month || !day) return null;
    return this.startOfDay(new Date(year, month - 1, day));
  }

  private toDateString(value: Date | string | null): string {
    if (!value) return '';
    if (value instanceof Date) return this.formatLocalDate(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? '' : this.formatLocalDate(parsed);
  }

  private formatLocalDate(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private startOfDay(date: Date): Date {
    const next = new Date(date);
    next.setHours(0, 0, 0, 0);
    return next;
  }

  private static createDefaultPresets(): DateRangePreset[] {
    const today = new Date();
    const lastSevenStart = new Date(today);
    lastSevenStart.setDate(today.getDate() - 6);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

    return [
      { label: 'Today', start: today, end: today },
      { label: 'Last 7 days', start: lastSevenStart, end: today },
      { label: 'This month', start: monthStart, end: monthEnd },
    ];
  }
}
