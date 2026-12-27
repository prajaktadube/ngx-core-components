import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

export interface GridFilterChip {
  key: string;
  label: string;
  value: string;
}

@Component({
  selector: 'ngx-grid-toolbar-bars',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (errorMessage(); as err) {
      <div class="gtb-bar gtb-error" role="alert">
        <span>⚠ {{ err }}</span>
        <div class="gtb-actions">
          @if (showRetry()) {
            <button type="button" class="gtb-btn primary" (click)="retry.emit()">↻ Retry</button>
          }
          <button type="button" class="gtb-close" aria-label="Dismiss error" (click)="dismissError.emit()">×</button>
        </div>
      </div>
    }

    @if (batchDirtyCount() > 0 || validationErrorCount() > 0) {
      <div class="gtb-bar gtb-batch" role="status" aria-live="polite">
        <span>
          <strong>{{ batchDirtyCount() }}</strong> unsaved change{{ batchDirtyCount() === 1 ? '' : 's' }}
          @if (validationErrorCount() > 0) {
            · <strong class="gtb-err-text">{{ validationErrorCount() }} validation error(s)</strong>
          }
        </span>
        <div class="gtb-actions">
          <button
            type="button"
            class="gtb-btn primary"
            [disabled]="validationErrorCount() > 0"
            (click)="batchSave.emit()"
          >
            Save All
          </button>
          <button type="button" class="gtb-btn" (click)="batchDiscard.emit()">Discard</button>
        </div>
      </div>
    }

    @if (selectedCount() > 0 && showBulkBar()) {
      <div class="gtb-bar gtb-bulk" role="region" aria-label="Bulk row actions">
        <span>
          <strong>{{ selectedCount() }}</strong> row{{ selectedCount() === 1 ? '' : 's' }} selected
        </span>
        <div class="gtb-actions">
          <button type="button" class="gtb-btn" (click)="bulkAction.emit('export-csv')">↓ Export CSV</button>
          <button type="button" class="gtb-btn" (click)="bulkAction.emit('export-json')">↓ Export JSON</button>
          <button type="button" class="gtb-btn danger" (click)="bulkAction.emit('delete')">Delete Selected</button>
          <button type="button" class="gtb-btn" (click)="bulkAction.emit('clear')">Clear</button>
        </div>
      </div>
    }

    @if (filterChips().length > 0) {
      <div class="gtb-chips" role="region" aria-label="Active filters">
        <span class="gtb-chips-lbl">Filters:</span>
        @for (chip of filterChips(); track chip.key) {
          <span class="gtb-chip">
            <strong>{{ chip.label }}:</strong> {{ chip.value }}
            <button
              type="button"
              class="gtb-chip-x"
              [attr.aria-label]="'Remove filter ' + chip.label"
              (click)="removeFilter.emit(chip.key)"
            >
              ×
            </button>
          </span>
        }
        <button type="button" class="gtb-clear-all" (click)="clearAllFilters.emit()">Clear All</button>
      </div>
    }
  `,
  styles: [
    `
      .gtb-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 7px 14px;
        font-size: 12px;
        font-weight: 600;
        border-bottom: 1px solid var(--border-color, #e2e8f0);
      }
      .gtb-error {
        background: rgba(239, 68, 68, 0.1);
        color: #b91c1c;
        border-bottom-color: rgba(239, 68, 68, 0.3);
      }
      .gtb-batch {
        background: rgba(245, 158, 11, 0.12);
        color: #92400e;
        border-bottom-color: rgba(245, 158, 11, 0.3);
      }
      .gtb-bulk {
        background: rgba(79, 70, 229, 0.08);
        color: var(--primary-color, #4338ca);
        border-bottom-color: rgba(79, 70, 229, 0.25);
      }
      .gtb-err-text {
        color: #dc2626;
      }
      .gtb-actions {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .gtb-btn {
        border: 1px solid var(--border-color, #cbd5e1);
        background: var(--bg-secondary, #ffffff);
        color: var(--text-primary, #1e293b);
        border-radius: 6px;
        padding: 3px 10px;
        font-size: 11.5px;
        font-weight: 650;
        cursor: pointer;
      }
      .gtb-btn.primary {
        background: var(--primary-color, #4f46e5);
        border-color: var(--primary-color, #4f46e5);
        color: #ffffff;
      }
      .gtb-btn.danger {
        color: #dc2626;
        border-color: rgba(239, 68, 68, 0.4);
      }
      .gtb-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .gtb-close {
        border: none;
        background: transparent;
        color: inherit;
        font-size: 16px;
        cursor: pointer;
        padding: 0 4px;
      }
      .gtb-chips {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        padding: 6px 14px;
        background: var(--border-light, #f8fafc);
        border-bottom: 1px solid var(--border-color, #e2e8f0);
        font-size: 11.5px;
      }
      .gtb-chips-lbl {
        font-weight: 700;
        color: var(--text-secondary, #64748b);
      }
      .gtb-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 2px 8px;
        border-radius: 999px;
        background: rgba(79, 70, 229, 0.1);
        color: var(--primary-color, #4338ca);
      }
      .gtb-chip-x {
        border: none;
        background: transparent;
        color: inherit;
        font-size: 13px;
        line-height: 1;
        cursor: pointer;
        padding: 0 2px;
      }
      .gtb-clear-all {
        border: none;
        background: transparent;
        color: var(--text-secondary, #64748b);
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        text-decoration: underline;
      }
    `,
  ],
})
export class GridToolbarBarsComponent {
  errorMessage = input<string | null>(null);
  showRetry = input(true);
  batchDirtyCount = input(0);
  validationErrorCount = input(0);
  selectedCount = input(0);
  showBulkBar = input(true);
  filterChips = input<GridFilterChip[]>([]);

  retry = output<void>();
  dismissError = output<void>();
  batchSave = output<void>();
  batchDiscard = output<void>();
  bulkAction = output<'export-csv' | 'export-json' | 'delete' | 'clear'>();
  removeFilter = output<string>();
  clearAllFilters = output<void>();
}
