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
import { DEFAULT_EN_I18N, NGX_CORE_I18N, isElementRtl } from 'ngx-core-components/i18n';
import { useFloatingPopup } from '../shared/floating-popup.util';

type PickerView = 'day' | 'month' | 'year';
type PickerTab = 'date' | 'time';

@Component({
  selector: 'ngx-datetime-picker',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => DateTimePickerComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ngx-dtp" [class.has-error]="status() === 'error'" [class.disabled]="disabled()">
      @if (label()) {
        <label class="dtp-label" [attr.for]="inputId">{{ label() }}</label>
      }
      <div
        class="dtp-wrap"
        [class.open]="isOpen()"
        [class.focused]="focused() || isOpen()"
        [class.disabled]="disabled()"
        (focusin)="focused.set(true)"
        (focusout)="onFocusOut($event)"
      >
        <input
          class="dtp-input"
          [id]="inputId"
          type="text"
          [value]="textValue()"
          [placeholder]="placeholder()"
          [readonly]="readonly()"
          [disabled]="disabled()"
          [attr.aria-label]="label() || placeholder()"
          [attr.aria-expanded]="isOpen()"
          (input)="onTextInput($event)"
          (keydown.enter)="commitTextAndClose()"
          (keydown.escape)="cancelPopup()"
        />
        @if (clearable() && resolvedValue() && !disabled() && !readonly()) {
          <button type="button" class="dtp-icon-btn" aria-label="Clear date and time" (click)="clearValue($event)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        }
        <button
          type="button"
          class="dtp-trigger-btn"
          [disabled]="disabled() || readonly()"
          aria-label="Open date and time picker"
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
            <rect x="3" y="4" width="18" height="17" rx="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <circle cx="16.5" cy="16.5" r="3.5" fill="var(--ngx-input-bg, #fff)" />
            <path d="M16.5 15v1.6l1.1.7" />
          </svg>
        </button>
      </div>

      @if (isOpen()) {
        <div
          class="dtp-popover"
          role="dialog"
          tabindex="-1"
          [attr.aria-label]="label() || 'Choose date and time'"
          [attr.data-placement]="floatingStyle().placement"
          [style.top]="floatingStyle().top"
          [style.bottom]="floatingStyle().bottom"
          [style.left]="floatingStyle().left"
          [style.max-height]="floatingStyle().maxHeight"
          [style.z-index]="floatingStyle().zIndex"
          (click)="$event.stopPropagation()"
          (keydown.escape)="cancelPopup()"
        >
          <!-- Kendo-style Date | Time segmented header tabs -->
          <div class="dtp-tabs" role="tablist" aria-label="Date and time selector">
            <button
              type="button"
              role="tab"
              class="dtp-tab"
              [class.active]="activeTab() === 'date'"
              [attr.aria-selected]="activeTab() === 'date'"
              (click)="switchTab('date')"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span>{{ i18n.datePicker.dateTab ?? 'Date' }}</span>
            </button>
            <button
              type="button"
              role="tab"
              class="dtp-tab"
              [class.active]="activeTab() === 'time'"
              [attr.aria-selected]="activeTab() === 'time'"
              (click)="switchTab('time')"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              <span>{{ i18n.datePicker.timeTab ?? 'Time' }}</span>
            </button>
          </div>

          <div class="dtp-body">
            @if (activeTab() === 'date') {
              <div class="dtp-cal-header">
                <button type="button" class="dtp-title-btn" (click)="drillUp()">
                  {{ headerTitle() }}
                  @if (view() !== 'year') {
                    <svg
                      width="12"
                      height="12"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.4"
                    >
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  }
                </button>
                <div class="dtp-nav-group">
                  <button type="button" class="dtp-today-link" (click)="jumpToToday()">
                    {{ i18n.datePicker.today }}
                  </button>
                  <button type="button" class="dtp-nav-btn" aria-label="Previous" (click)="navigate(-1)">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                    >
                      <path [attr.d]="isRtl() ? 'm9 18 6-6-6-6' : 'm15 18-6-6 6-6'" />
                    </svg>
                  </button>
                  <button type="button" class="dtp-nav-btn" aria-label="Next" (click)="navigate(1)">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.2"
                    >
                      <path [attr.d]="isRtl() ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'" />
                    </svg>
                  </button>
                </div>
              </div>

              @if (view() === 'day') {
                <div class="dtp-day-grid">
                  @for (d of shortWeekdays(); track $index) {
                    <span class="dtp-weekday">{{ d }}</span>
                  }
                  @for (cell of calendarDays(); track $index) {
                    <button
                      type="button"
                      class="dtp-day-cell"
                      [class.other-month]="!cell.inMonth"
                      [class.selected]="isDraftDate(cell.date)"
                      [class.today]="isToday(cell.date)"
                      [class.disabled]="cell.disabled"
                      [disabled]="cell.disabled"
                      (click)="selectDraftDate(cell.date)"
                    >
                      {{ cell.date.getDate() }}
                    </button>
                  }
                </div>
              } @else if (view() === 'month') {
                <div class="dtp-period-grid">
                  @for (m of monthsShort(); track m.index) {
                    <button
                      type="button"
                      class="dtp-period-cell"
                      [class.selected]="draftMonth() === m.index && draftYear() === viewYear()"
                      (click)="selectMonth(m.index)"
                    >
                      {{ m.label }}
                    </button>
                  }
                </div>
              } @else {
                <div class="dtp-period-grid">
                  @for (y of decadeYears(); track y) {
                    <button
                      type="button"
                      class="dtp-period-cell"
                      [class.selected]="draftYear() === y"
                      [class.other-month]="y < decadeStart() || y > decadeStart() + 9"
                      (click)="selectYear(y)"
                    >
                      {{ y }}
                    </button>
                  }
                </div>
              }
            } @else {
              <div class="dtp-time-meta">
                <span class="dtp-time-preview">{{ formattedDraftTime() }}</span>
                @if (showNow()) {
                  <button type="button" class="dtp-today-link" (click)="setDraftNow()">
                    {{ i18n.datePicker.now ?? 'Now' }}
                  </button>
                }
              </div>
              <div class="dtp-time-cols" [class.has-ampm]="use12h()">
                <div class="dtp-col">
                  <div class="dtp-col-head">{{ i18n.datePicker.hour ?? 'Hour' }}</div>
                  <div class="dtp-col-list" role="listbox" aria-label="Hours">
                    @for (h of hours(); track h) {
                      <button
                        type="button"
                        role="option"
                        class="dtp-opt"
                        [class.active]="draftDisplayHour() === h"
                        [attr.aria-selected]="draftDisplayHour() === h"
                        (click)="selectDraftHour(h)"
                      >
                        {{ pad(h) }}
                      </button>
                    }
                  </div>
                </div>
                <div class="dtp-col">
                  <div class="dtp-col-head">{{ i18n.datePicker.minute ?? 'Min' }}</div>
                  <div class="dtp-col-list" role="listbox" aria-label="Minutes">
                    @for (m of minutes(); track m) {
                      <button
                        type="button"
                        role="option"
                        class="dtp-opt"
                        [class.active]="draftMinute() === m"
                        [attr.aria-selected]="draftMinute() === m"
                        (click)="selectDraftMinute(m)"
                      >
                        {{ pad(m) }}
                      </button>
                    }
                  </div>
                </div>
                @if (use12h()) {
                  <div class="dtp-col">
                    <div class="dtp-col-head">AM/PM</div>
                    <div class="dtp-col-list" role="listbox" aria-label="Period">
                      <button
                        type="button"
                        role="option"
                        class="dtp-opt"
                        [class.active]="draftPeriod() === 'AM'"
                        [attr.aria-selected]="draftPeriod() === 'AM'"
                        (click)="selectDraftPeriod('AM')"
                      >
                        AM
                      </button>
                      <button
                        type="button"
                        role="option"
                        class="dtp-opt"
                        [class.active]="draftPeriod() === 'PM'"
                        [attr.aria-selected]="draftPeriod() === 'PM'"
                        (click)="selectDraftPeriod('PM')"
                      >
                        PM
                      </button>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <div class="dtp-footer">
            <button type="button" class="dtp-footer-btn ghost" (click)="cancelPopup()">
              {{ i18n.datePicker.cancel }}
            </button>
            <button type="button" class="dtp-footer-btn primary" (click)="commitDraft()">
              {{ i18n.datePicker.set ?? 'Set' }}
            </button>
          </div>
        </div>
      }

      @if (error()) {
        <div class="dtp-error">{{ error() }}</div>
      } @else if (hint()) {
        <div class="dtp-hint">{{ hint() }}</div>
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
      .dtp-label {
        display: block;
        font-size: 12px;
        font-weight: 600;
        color: var(--ngx-input-label, var(--ngx-color-text, #334155));
        margin-bottom: 6px;
      }
      .dtp-wrap {
        display: flex;
        align-items: center;
        height: var(--ngx-input-height, 38px);
        border: 1px solid var(--ngx-input-border, var(--ngx-color-border, #cbd5e1));
        border-radius: var(--ngx-input-radius, 8px);
        background: var(--ngx-input-bg, var(--ngx-color-surface, #ffffff));
        padding-inline: 12px 4px;
        gap: 2px;
        transition:
          border-color 0.15s,
          box-shadow 0.15s;
      }
      .dtp-wrap:hover:not(.disabled) {
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
      }
      .dtp-wrap.focused {
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        box-shadow: 0 0 0 3px var(--ngx-color-primary-light, rgba(79, 70, 229, 0.16));
      }
      .dtp-wrap.disabled {
        opacity: 0.6;
        cursor: not-allowed;
        background: var(--ngx-color-surface-alt, #f8fafc);
      }
      .has-error .dtp-wrap {
        border-color: var(--ngx-color-danger, #ef4444);
      }
      .dtp-input {
        flex: 1;
        min-width: 0;
        border: none;
        background: transparent;
        outline: none;
        font-size: 13px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        color: var(--ngx-input-text, var(--ngx-color-text, #0f172a));
        font-family: inherit;
      }
      .dtp-input::placeholder {
        color: var(--ngx-color-text-disabled, #94a3b8);
      }
      .dtp-icon-btn,
      .dtp-trigger-btn {
        width: 28px;
        height: 28px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
        transition:
          background 0.12s,
          color 0.12s;
      }
      .dtp-icon-btn:hover,
      .dtp-trigger-btn:hover:not(:disabled) {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
      }
      .dtp-trigger-btn:disabled {
        cursor: not-allowed;
      }
      .dtp-popover {
        position: fixed;
        width: min(308px, calc(100vw - 16px));
        background: var(--ngx-color-surface, #ffffff);
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 12px;
        box-shadow: 0 14px 36px rgba(15, 23, 42, 0.16);
        z-index: 1100;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .dtp-tabs {
        display: grid;
        grid-template-columns: 1fr 1fr;
        background: var(--ngx-color-surface-alt, #f8fafc);
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
      }
      .dtp-tab {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 38px;
        border: none;
        border-bottom: 2px solid transparent;
        background: transparent;
        color: var(--ngx-color-text-secondary, #64748b);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        transition:
          color 0.12s,
          border-color 0.12s,
          background 0.12s;
      }
      .dtp-tab:hover {
        color: var(--ngx-color-text, #0f172a);
      }
      .dtp-tab.active {
        color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        border-bottom-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        background: var(--ngx-color-surface, #ffffff);
      }
      .dtp-body {
        padding: 12px;
        overflow-y: auto;
      }
      .dtp-cal-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
        gap: 8px;
      }
      .dtp-title-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 8px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: var(--ngx-color-text, #0f172a);
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        font-family: inherit;
      }
      .dtp-title-btn:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .dtp-nav-group {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .dtp-today-link {
        border: none;
        background: transparent;
        color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        padding: 4px 6px;
        border-radius: 6px;
        font-family: inherit;
      }
      .dtp-today-link:hover {
        background: var(--ngx-color-primary-light, #e0e7ff);
      }
      .dtp-nav-btn {
        width: 28px;
        height: 28px;
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 7px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text-secondary, #475569);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
      }
      .dtp-nav-btn:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
        color: var(--ngx-color-text, #0f172a);
      }
      .dtp-day-grid {
        display: grid;
        grid-template-columns: repeat(7, 1fr);
        gap: 2px;
        text-align: center;
      }
      .dtp-weekday {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--ngx-color-text-secondary, #94a3b8);
        padding: 4px 0 6px;
      }
      .dtp-day-cell {
        height: 32px;
        border: 1px solid transparent;
        border-radius: 8px;
        background: transparent;
        color: var(--ngx-color-text, #0f172a);
        font-size: 12px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        cursor: pointer;
        font-family: inherit;
      }
      .dtp-day-cell:hover:not(.selected):not(.disabled) {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .dtp-day-cell.other-month {
        color: var(--ngx-color-text-disabled, #cbd5e1);
      }
      .dtp-day-cell.disabled {
        color: var(--ngx-color-text-disabled, #cbd5e1);
        cursor: not-allowed;
        text-decoration: line-through;
      }
      .dtp-day-cell.today:not(.selected) {
        font-weight: 700;
        color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        border-color: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
      }
      .dtp-day-cell.selected {
        background: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        color: #ffffff;
        font-weight: 700;
      }
      .dtp-period-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 6px;
        padding: 4px 0;
      }
      .dtp-period-cell {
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
      .dtp-period-cell:hover:not(.selected) {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .dtp-period-cell.other-month {
        color: var(--ngx-color-text-disabled, #cbd5e1);
      }
      .dtp-period-cell.selected {
        background: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        color: #ffffff;
      }
      .dtp-time-meta {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 2px 4px 8px;
      }
      .dtp-time-preview {
        font-size: 15px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        color: var(--ngx-color-text, #0f172a);
      }
      .dtp-time-cols {
        display: grid;
        grid-template-columns: 1fr 1fr;
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 10px;
        overflow: hidden;
      }
      .dtp-time-cols.has-ampm {
        grid-template-columns: 1fr 1fr 0.9fr;
      }
      .dtp-col + .dtp-col {
        border-inline-start: 1px solid var(--ngx-color-border, #f1f5f9);
      }
      .dtp-col-head {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        text-align: center;
        padding: 7px 4px;
        color: var(--ngx-color-text-secondary, #64748b);
        background: var(--ngx-color-surface-alt, #f8fafc);
        border-bottom: 1px solid var(--ngx-color-border, #f1f5f9);
      }
      .dtp-col-list {
        position: relative;
        max-height: 196px;
        overflow-y: auto;
        padding: 4px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .dtp-opt {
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
      }
      .dtp-opt:hover {
        background: var(--ngx-color-surface-alt, #f1f5f9);
      }
      .dtp-opt.active {
        background: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        color: #ffffff;
        font-weight: 700;
      }
      .dtp-footer {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 8px;
        padding: 10px 12px;
        border-top: 1px solid var(--ngx-color-border, #e2e8f0);
        background: var(--ngx-color-surface-alt, #f8fafc);
      }
      .dtp-footer-btn {
        height: 30px;
        padding: 0 14px;
        border-radius: 7px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        border: 1px solid transparent;
      }
      .dtp-footer-btn.ghost {
        background: transparent;
        border-color: var(--ngx-color-border, #cbd5e1);
        color: var(--ngx-color-text-secondary, #475569);
      }
      .dtp-footer-btn.ghost:hover {
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
      }
      .dtp-footer-btn.primary {
        background: var(--ngx-input-focus, var(--ngx-color-primary, #4f46e5));
        color: #ffffff;
      }
      .dtp-footer-btn.primary:hover {
        filter: brightness(0.94);
      }
      .dtp-error {
        font-size: 11px;
        color: var(--ngx-color-danger, #ef4444);
        margin-top: 4px;
      }
      .dtp-hint {
        font-size: 11px;
        color: var(--ngx-color-text-secondary, #64748b);
        margin-top: 4px;
      }
    `,
  ],
})
export class DateTimePickerComponent implements ControlValueAccessor {
  private static nextId = 0;
  readonly inputId = `ngx-dtp-input-${DateTimePickerComponent.nextId++}`;
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;
  private readonly hostEl = inject(ElementRef<HTMLElement>);

  value = input<Date | string | null>(null);
  label = input('');
  placeholder = input('Select date & time...');
  disabled = input(false);
  readonly = input(false);
  clearable = input(true);
  use12h = input(false);
  minuteStep = input(1);
  showNow = input(true);
  min = input<Date | string | null>(null);
  max = input<Date | string | null>(null);
  status = input<'normal' | 'success' | 'warning' | 'error'>('normal');
  error = input('');
  hint = input('');

  valueChange = output<Date | null>();

  isOpen = signal(false);
  focused = signal(false);
  activeTab = signal<PickerTab>('date');
  view = signal<PickerView>('day');

  private _cvaActive = signal(false);
  private _cvaValue = signal<Date | null>(null);
  private _typingText = signal<string | null>(null);

  draft = signal<Date>(new Date());
  viewMonth = signal(new Date().getMonth());
  viewYear = signal(new Date().getFullYear());

  readonly floatingStyle = useFloatingPopup(this.hostEl, this.isOpen, {
    anchorSelector: '.dtp-wrap',
    preferredWidth: 308,
    estimatedHeight: 420,
    maxHeightCap: 500,
    onClose: () => this.cancelPopup(),
  });

  resolvedValue = computed<Date | null>(() => {
    const raw = this._cvaActive() ? this._cvaValue() : this.value();
    if (!raw) return null;
    const d = raw instanceof Date ? new Date(raw.getTime()) : new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
  });

  textValue = computed(() => {
    const typing = this._typingText();
    if (typing !== null) return typing;
    const v = this.resolvedValue();
    return v ? this.formatDateTime(v) : '';
  });

  shortWeekdays = computed(() => this.i18n.datePicker.shortWeekdays.map(d => d.slice(0, 2)));
  monthsShort = computed(() => this.i18n.datePicker.months.map((m, index) => ({ index, label: m.slice(0, 3) })));
  decadeStart = computed(() => Math.floor(this.viewYear() / 10) * 10);
  decadeYears = computed(() => {
    const start = this.decadeStart() - 1;
    return Array.from({ length: 12 }, (_, i) => start + i);
  });

  headerTitle = computed(() => {
    if (this.view() === 'year') return `${this.decadeStart()} – ${this.decadeStart() + 9}`;
    if (this.view() === 'month') return `${this.viewYear()}`;
    return `${this.i18n.datePicker.months[this.viewMonth()] ?? ''} ${this.viewYear()}`;
  });

  hours = computed(() =>
    this.use12h() ? Array.from({ length: 12 }, (_, i) => i + 1) : Array.from({ length: 24 }, (_, i) => i)
  );
  minutes = computed(() => {
    const step = Math.max(1, Math.min(30, Math.round(this.minuteStep())));
    const list: number[] = [];
    for (let m = 0; m < 60; m += step) list.push(m);
    const currentMin = this.isOpen() ? this.draftMinute() : (this.resolvedValue()?.getMinutes() ?? 0);
    if (!list.includes(currentMin)) {
      list.push(currentMin);
      list.sort((a, b) => a - b);
    }
    return list;
  });

  draftYear = computed(() => this.draft().getFullYear());
  draftMonth = computed(() => this.draft().getMonth());
  draftHour24 = computed(() => this.draft().getHours());
  draftMinute = computed(() => this.draft().getMinutes());
  draftPeriod = computed<'AM' | 'PM'>(() => (this.draftHour24() >= 12 ? 'PM' : 'AM'));
  draftDisplayHour = computed(() => (this.use12h() ? this.draftHour24() % 12 || 12 : this.draftHour24()));

  formattedDraftTime = computed(() => {
    if (this.use12h()) {
      return `${this.pad(this.draftDisplayHour())}:${this.pad(this.draftMinute())} ${this.draftPeriod()}`;
    }
    return `${this.pad(this.draftHour24())}:${this.pad(this.draftMinute())}`;
  });

  calendarDays = computed(() => {
    const m = this.viewMonth();
    const y = this.viewYear();
    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const daysInPrev = new Date(y, m, 0).getDate();

    const cells: { date: Date; inMonth: boolean; disabled: boolean }[] = [];
    for (let i = firstDay - 1; i >= 0; i--) {
      const date = new Date(y, m - 1, daysInPrev - i);
      cells.push({ date, inMonth: false, disabled: this.isDayDisabled(date) });
    }
    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(y, m, i);
      cells.push({ date, inMonth: true, disabled: this.isDayDisabled(date) });
    }
    const remaining = 42 - cells.length;
    for (let i = 1; i <= remaining; i++) {
      const date = new Date(y, m + 1, i);
      cells.push({ date, inMonth: false, disabled: this.isDayDisabled(date) });
    }
    return cells;
  });

  pad = (n: number) => n.toString().padStart(2, '0');

  private onChange: (val: Date | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  writeValue(val: Date | string | null): void {
    this._cvaActive.set(true);
    if (!val) {
      this._cvaValue.set(null);
      return;
    }
    const d = val instanceof Date ? new Date(val.getTime()) : new Date(val);
    this._cvaValue.set(Number.isNaN(d.getTime()) ? null : d);
  }

  registerOnChange(fn: (val: Date | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  isRtl(): boolean {
    return isElementRtl(this.hostEl.nativeElement, this.i18n);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen() && !this.hostEl.nativeElement.contains(event.target as Node)) {
      this.cancelPopup();
    }
  }

  togglePopup(event: MouseEvent): void {
    event.stopPropagation();
    if (this.disabled() || this.readonly()) return;
    if (this.isOpen()) {
      this.cancelPopup();
      return;
    }
    const seed = this.resolvedValue() ? new Date(this.resolvedValue()!.getTime()) : new Date();
    this.draft.set(seed);
    this.viewMonth.set(seed.getMonth());
    this.viewYear.set(seed.getFullYear());
    this.view.set('day');
    this.activeTab.set('date');
    this.isOpen.set(true);
  }

  switchTab(tab: PickerTab): void {
    this.activeTab.set(tab);
    if (tab === 'time') {
      this.scrollActiveTimeOptions();
    }
  }

  drillUp(): void {
    if (this.view() === 'day') this.view.set('month');
    else if (this.view() === 'month') this.view.set('year');
  }

  navigate(dir: -1 | 1): void {
    if (this.view() === 'year') {
      this.viewYear.update(y => y + dir * 10);
      return;
    }
    if (this.view() === 'month') {
      this.viewYear.update(y => y + dir);
      return;
    }
    let m = this.viewMonth() + dir;
    let y = this.viewYear();
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    this.viewMonth.set(m);
    this.viewYear.set(y);
  }

  selectMonth(month: number): void {
    this.viewMonth.set(month);
    this.view.set('day');
  }

  selectYear(year: number): void {
    this.viewYear.set(year);
    this.view.set('month');
  }

  selectDraftDate(date: Date): void {
    if (this.isDayDisabled(date)) return;
    const next = new Date(this.draft().getTime());
    next.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
    this.draft.set(next);
    this.viewMonth.set(date.getMonth());
    this.viewYear.set(date.getFullYear());
    // Kendo flow: picking a date advances cleanly to the Time tab
    this.switchTab('time');
  }

  jumpToToday(): void {
    const now = new Date();
    this.viewMonth.set(now.getMonth());
    this.viewYear.set(now.getFullYear());
    this.view.set('day');
    if (!this.isDayDisabled(now)) {
      const next = new Date(this.draft().getTime());
      next.setFullYear(now.getFullYear(), now.getMonth(), now.getDate());
      this.draft.set(next);
    }
  }

  selectDraftHour(selectedHour: number): void {
    const next = new Date(this.draft().getTime());
    const h24 = this.use12h() ? this.to24Hour(selectedHour, this.draftPeriod()) : selectedHour;
    next.setHours(h24);
    this.draft.set(next);
  }

  selectDraftMinute(min: number): void {
    const next = new Date(this.draft().getTime());
    next.setMinutes(min);
    this.draft.set(next);
  }

  selectDraftPeriod(period: 'AM' | 'PM'): void {
    const next = new Date(this.draft().getTime());
    next.setHours(this.to24Hour(this.draftDisplayHour(), period));
    this.draft.set(next);
  }

  setDraftNow(): void {
    const now = new Date();
    this.draft.set(now);
    this.viewMonth.set(now.getMonth());
    this.viewYear.set(now.getFullYear());
    this.scrollActiveTimeOptions();
  }

  commitDraft(): void {
    const committed = new Date(this.draft().getTime());
    committed.setSeconds(0, 0);
    this._typingText.set(null);
    this._cvaActive.set(true);
    this._cvaValue.set(committed);
    this.onChange(committed);
    this.onTouched();
    this.valueChange.emit(committed);
    this.isOpen.set(false);
  }

  cancelPopup(): void {
    this._typingText.set(null);
    this.isOpen.set(false);
  }

  clearValue(event: MouseEvent): void {
    event.stopPropagation();
    this._typingText.set(null);
    this._cvaActive.set(true);
    this._cvaValue.set(null);
    this.onChange(null);
    this.onTouched();
    this.valueChange.emit(null);
    this.isOpen.set(false);
  }

  onTextInput(event: Event): void {
    const raw = (event.target as HTMLInputElement).value;
    this._typingText.set(raw);
    if (!raw.trim()) {
      this._cvaActive.set(true);
      this._cvaValue.set(null);
      this.onChange(null);
      this.valueChange.emit(null);
      return;
    }
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      this.draft.set(parsed);
      this._cvaActive.set(true);
      this._cvaValue.set(parsed);
      this.onChange(parsed);
      this.valueChange.emit(parsed);
    }
  }

  commitTextAndClose(): void {
    this._typingText.set(null);
    this.isOpen.set(false);
  }

  onFocusOut(event: FocusEvent): void {
    const host = event.currentTarget as HTMLElement | null;
    const next = event.relatedTarget as Node | null;
    if (!host?.contains(next)) {
      this.focused.set(false);
      this._typingText.set(null);
      this.onTouched();
    }
  }

  isDraftDate(d: Date): boolean {
    return this.draft().toDateString() === d.toDateString();
  }

  isToday(d: Date): boolean {
    return new Date().toDateString() === d.toDateString();
  }

  private isDayDisabled(date: Date): boolean {
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
    const minDate = this.toValidDate(this.min());
    const maxDate = this.toValidDate(this.max());
    if (minDate) {
      const minStart = new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()).getTime();
      if (dayStart < minStart) return true;
    }
    if (maxDate) {
      const maxStart = new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate()).getTime();
      if (dayStart > maxStart) return true;
    }
    return false;
  }

  private toValidDate(val: Date | string | null): Date | null {
    if (!val) return null;
    const d = val instanceof Date ? val : new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  private to24Hour(displayHour: number, period: 'AM' | 'PM'): number {
    if (period === 'AM') return displayHour === 12 ? 0 : displayHour;
    return displayHour === 12 ? 12 : displayHour + 12;
  }

  private formatDateTime(date: Date): string {
    const datePart = date.toLocaleDateString();
    if (this.use12h()) {
      const h24 = date.getHours();
      const period = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 || 12;
      return `${datePart} ${this.pad(h12)}:${this.pad(date.getMinutes())} ${period}`;
    }
    return `${datePart} ${this.pad(date.getHours())}:${this.pad(date.getMinutes())}`;
  }

  private scrollActiveTimeOptions(): void {
    setTimeout(() => {
      const lists = this.hostEl.nativeElement.querySelectorAll('.dtp-col-list');
      lists.forEach((list: Element) => {
        const active = list.querySelector('.dtp-opt.active') as HTMLElement | null;
        if (active) {
          const container = list as HTMLElement;
          container.scrollTop = active.offsetTop - container.clientHeight / 2 + active.clientHeight / 2;
        }
      });
    }, 0);
  }
}
