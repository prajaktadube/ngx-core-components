import { ChangeDetectionStrategy, Component, inject, input, model, output } from '@angular/core';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';
import type { SchedulerResource } from '../models';

@Component({
  selector: 'ngx-scheduler-toolbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="scheduler-toolbar">
      <div class="nav-controls">
        <div class="nav-buttons-group">
          <button class="tool-btn nav-arrow" type="button" (click)="navigate.emit(-1)" aria-label="Previous period">
            <svg class="icon-svg" viewBox="0 0 24 24">
              <path fill="currentColor" d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" />
            </svg>
          </button>
          <button class="tool-btn today-btn" type="button" (click)="goToToday.emit()">
            {{ i18n.scheduler.today }}
          </button>
          <button class="tool-btn nav-arrow" type="button" (click)="navigate.emit(1)" aria-label="Next period">
            <svg class="icon-svg" viewBox="0 0 24 24">
              <path fill="currentColor" d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" />
            </svg>
          </button>
        </div>
        <h2 class="current-period-label">{{ periodLabel() }}</h2>
      </div>

      <div class="toolbar-actions">
        @if (showSearch()) {
          <div class="search-box-container">
            <svg class="search-icon" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"
              />
            </svg>
            <input
              type="text"
              class="search-input"
              [placeholder]="i18n.common.search"
              [value]="searchQuery()"
              (input)="searchInput.emit($event)"
            />
          </div>
        }

        @if (resources().length > 0) {
          <div class="resource-filter-container">
            <select
              class="resource-select"
              [value]="selectedResourceId() || ''"
              (change)="resourceFilterChange.emit($event)"
            >
              <option value="">All Resources</option>
              @for (res of resources(); track res.id) {
                <option [value]="res.id">{{ res.name }}</option>
              }
            </select>
          </div>
        }

        <div class="export-dropdown-wrapper">
          <button class="tool-btn export-toggle-btn" type="button" (click)="exportMenuOpen.set(!exportMenuOpen())">
            <span>Export</span>
            <svg class="dropdown-arrow-svg" viewBox="0 0 24 24"><path fill="currentColor" d="M7 10l5 5 5-5z" /></svg>
          </button>

          @if (exportMenuOpen()) {
            <div class="export-menu-dropdown">
              <button class="export-item" type="button" (click)="exportIcs.emit(); exportMenuOpen.set(false)">
                <svg class="export-icon-svg" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"
                  />
                </svg>
                <span>iCalendar (.ics)</span>
              </button>
              <button class="export-item" type="button" (click)="exportJson.emit(); exportMenuOpen.set(false)">
                <svg class="export-icon-svg" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"
                  />
                </svg>
                <span>JSON format</span>
              </button>
              <button class="export-item" type="button" (click)="exportCsv.emit(); exportMenuOpen.set(false)">
                <svg class="export-icon-svg" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"
                  />
                </svg>
                <span>CSV document</span>
              </button>
            </div>
          }
        </div>

        <div class="view-switch-controls">
          @for (mode of viewModes(); track mode) {
            <button
              type="button"
              class="view-btn"
              [class.active]="activeMode() === mode"
              (click)="modeChange.emit(mode)"
            >
              {{ getViewModeLabel(mode) }}
            </button>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      *,
      *::before,
      *::after {
        box-sizing: border-box;
      }
      .scheduler-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 18px;
        background: var(--border-light, #f8fafc);
        border-bottom: 1px solid var(--border-color, #e2e8f0);
        gap: 12px 16px;
        flex-wrap: wrap;
      }
      .nav-controls {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
      }
      .nav-buttons-group {
        display: inline-flex;
        align-items: stretch;
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        overflow: hidden;
        background: var(--bg-secondary, #ffffff);
        box-shadow: var(--shadow-sm, 0 1px 2px rgba(15, 23, 42, 0.04));
        flex-shrink: 0;
      }
      .tool-btn {
        background: var(--bg-secondary, #ffffff);
        border: none;
        border-right: 1px solid var(--border-color, #e2e8f0);
        height: 32px;
        padding: 0 12px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        color: var(--text-primary, #0f172a);
        transition:
          background 0.15s,
          color 0.15s;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-family: inherit;
        white-space: nowrap;
      }
      .nav-buttons-group .tool-btn:last-child {
        border-right: none;
      }
      .tool-btn:hover,
      .tool-btn:focus-visible {
        background: var(--border-light, #f1f5f9);
        color: var(--primary-color, #4f46e5);
        outline: none;
      }
      .tool-btn.nav-arrow {
        width: 32px;
        padding: 0;
      }
      .today-btn {
        font-weight: 700;
      }
      .icon-svg,
      .dropdown-arrow-svg,
      .export-icon-svg {
        width: 15px;
        height: 15px;
        display: inline-block;
        vertical-align: middle;
        flex-shrink: 0;
      }
      .current-period-label {
        margin: 0;
        font-size: 15px;
        font-weight: 750;
        color: var(--text-primary, #0f172a);
        letter-spacing: -0.01em;
        min-width: 130px;
        white-space: nowrap;
      }
      .toolbar-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        min-width: 0;
      }
      .search-box-container {
        display: flex;
        align-items: center;
        height: 34px;
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        padding: 0 10px;
        min-width: 150px;
        flex: 1 1 160px;
        max-width: 220px;
        gap: 7px;
        box-shadow: var(--shadow-sm, 0 1px 2px rgba(15, 23, 42, 0.04));
        transition: border-color 0.15s;
      }
      .search-box-container:focus-within {
        border-color: var(--primary-color, #4f46e5);
      }
      .search-icon {
        width: 14px;
        height: 14px;
        flex-shrink: 0;
        color: var(--text-secondary, #64748b);
      }
      .search-input {
        border: none;
        background: transparent;
        font-size: 12px;
        color: var(--text-primary, #0f172a);
        outline: none;
        width: 100%;
        min-width: 0;
        font-family: inherit;
      }
      .search-input::placeholder {
        color: var(--text-secondary, #94a3b8);
      }
      .resource-filter-container {
        display: flex;
        align-items: center;
        height: 34px;
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        padding: 0 10px;
        box-shadow: var(--shadow-sm, 0 1px 2px rgba(15, 23, 42, 0.04));
      }
      .resource-select {
        border: none;
        background: transparent;
        font-size: 12px;
        font-weight: 600;
        color: var(--text-primary, #0f172a);
        outline: none;
        cursor: pointer;
        font-family: inherit;
      }
      .export-dropdown-wrapper {
        position: relative;
      }
      .tool-btn.export-toggle-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 34px;
        font-weight: 600;
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        box-shadow: var(--shadow-sm, 0 1px 2px rgba(15, 23, 42, 0.04));
      }
      .dropdown-arrow-svg {
        width: 14px;
        height: 14px;
        opacity: 0.7;
      }
      .export-menu-dropdown {
        position: absolute;
        top: calc(100% + 4px);
        right: 0;
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        box-shadow: var(--shadow-lg, 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1));
        z-index: 100;
        min-width: 170px;
        display: flex;
        flex-direction: column;
        padding: 4px;
        overflow: hidden;
        animation: slideDown 0.15s ease-out;
      }
      .export-item {
        display: flex;
        align-items: center;
        gap: 10px;
        border: none;
        background: none;
        padding: 8px 12px;
        font-size: 12px;
        text-align: left;
        cursor: pointer;
        color: var(--text-primary, #334155);
        border-radius: 6px;
        font-family: inherit;
        font-weight: 600;
        transition: background 0.15s;
      }
      .export-item:hover {
        background: var(--border-light, #f1f5f9);
        color: var(--primary-color, #4f46e5);
      }
      .export-icon-svg {
        width: 14px;
        height: 14px;
        color: var(--text-secondary, #64748b);
      }
      .view-switch-controls {
        display: inline-flex;
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        overflow: hidden;
        box-shadow: var(--shadow-sm, 0 1px 2px rgba(15, 23, 42, 0.04));
        flex-shrink: 0;
      }
      .view-btn {
        background: var(--bg-secondary, #ffffff);
        border: none;
        border-right: 1px solid var(--border-color, #e2e8f0);
        height: 32px;
        padding: 0 12px;
        font-size: 12px;
        font-weight: 600;
        color: var(--text-secondary, #475569);
        cursor: pointer;
        transition: all 0.15s;
        font-family: inherit;
        display: inline-flex;
        align-items: center;
      }
      .view-btn:last-child {
        border-right: none;
      }
      .view-btn:hover:not(.active) {
        background: var(--border-light, #f8fafc);
        color: var(--text-primary, #0f172a);
      }
      .view-btn.active {
        background: var(--primary-color, #4f46e5);
        color: #ffffff;
      }
      @keyframes slideDown {
        from {
          opacity: 0;
          transform: translateY(-4px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      :host-context(.ngx-scheduler-wrapper.dark) .scheduler-toolbar {
        background: #111827;
        border-color: #1f2937;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .current-period-label {
        color: #f8fafc;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .nav-buttons-group,
      :host-context(.ngx-scheduler-wrapper.dark) .search-box-container,
      :host-context(.ngx-scheduler-wrapper.dark) .resource-filter-container,
      :host-context(.ngx-scheduler-wrapper.dark) .export-menu-dropdown,
      :host-context(.ngx-scheduler-wrapper.dark) .view-switch-controls,
      :host-context(.ngx-scheduler-wrapper.dark) .tool-btn.export-toggle-btn {
        background: #0f172a;
        border-color: #334155;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .tool-btn,
      :host-context(.ngx-scheduler-wrapper.dark) .view-btn {
        background: #0f172a;
        border-color: #334155;
        color: #cbd5e1;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .tool-btn:hover,
      :host-context(.ngx-scheduler-wrapper.dark) .view-btn:hover:not(.active) {
        background: #1e293b;
        color: #ffffff;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .view-btn.active {
        background: var(--primary-color, #6366f1);
        color: #ffffff;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .search-input,
      :host-context(.ngx-scheduler-wrapper.dark) .resource-select {
        color: #f8fafc;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .resource-select option {
        background: #0f172a;
        color: #f8fafc;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .search-icon {
        color: #94a3b8;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .export-item {
        color: #cbd5e1;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .export-item:hover {
        background: #1e293b;
        color: #818cf8;
      }
    `,
  ],
})
export class SchedulerToolbarComponent {
  readonly i18n = inject(NGX_CORE_I18N);

  readonly periodLabel = input.required<string>();
  readonly showSearch = input<boolean>(true);
  readonly searchQuery = input<string>('');
  readonly resources = input<SchedulerResource[]>([]);
  readonly activeMode = input.required<'day' | 'week' | 'month'>();
  readonly selectedResourceId = input<string | null>(null);
  readonly viewModes = input<('day' | 'week' | 'month')[]>(['day', 'week', 'month']);
  readonly exportMenuOpen = model<boolean>(false);

  readonly navigate = output<number>();
  readonly goToToday = output<void>();
  readonly searchInput = output<Event>();
  readonly resourceFilterChange = output<Event>();
  readonly exportIcs = output<void>();
  readonly exportJson = output<void>();
  readonly exportCsv = output<void>();
  readonly modeChange = output<'day' | 'week' | 'month'>();

  getViewModeLabel(mode: string): string {
    if (mode === 'day') return this.i18n.scheduler.day;
    if (mode === 'week') return this.i18n.scheduler.week;
    if (mode === 'month') return this.i18n.scheduler.month;
    return mode;
  }
}
