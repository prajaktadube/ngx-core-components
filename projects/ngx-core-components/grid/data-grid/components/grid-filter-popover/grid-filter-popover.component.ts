import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';

export type GridTextFilterOperator = 'contains' | 'eq' | 'startsWith' | 'endsWith';

@Component({
  selector: 'ngx-grid-filter-popover',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="grid-filter-popover"
      role="dialog"
      tabindex="-1"
      [attr.aria-label]="i18n.grid.filterColumn + ': ' + columnTitle()"
      [style.top.px]="top()"
      [style.left.px]="left()"
      (click)="$event.stopPropagation()"
      (keydown)="onPopoverKeydown($event)"
    >
      <div class="popover-section pinning-section">
        <span class="popover-label">{{ i18n.grid.pinColumn }}</span>
        <div class="pinning-actions">
          <button
            class="pin-btn"
            [class.active]="pinnedState() === 'left'"
            [attr.aria-pressed]="pinnedState() === 'left'"
            (click)="pinColumn.emit('left')"
            type="button"
          >
            {{ i18n.grid.pinLeft }}
          </button>
          <button
            class="pin-btn"
            [class.active]="pinnedState() === 'right'"
            [attr.aria-pressed]="pinnedState() === 'right'"
            (click)="pinColumn.emit('right')"
            type="button"
          >
            {{ i18n.grid.pinRight }}
          </button>
          <button
            class="pin-btn"
            [class.active]="pinnedState() === null"
            [attr.aria-pressed]="pinnedState() === null"
            (click)="pinColumn.emit(null)"
            type="button"
          >
            {{ i18n.grid.noPin }}
          </button>
        </div>
      </div>

      <div class="popover-section text-filter-section">
        <label class="popover-label" [attr.for]="uid + '-op'">{{ i18n.grid.textFilter }}</label>
        <div class="text-filter-row">
          <select
            [id]="uid + '-op'"
            class="popover-select"
            [value]="filterOperator()"
            (change)="filterOperatorChange.emit($any($event.target).value)"
          >
            <option value="contains">{{ i18n.grid.contains }}</option>
            <option value="eq">{{ i18n.grid.equals }}</option>
            <option value="startsWith">{{ i18n.grid.startsWith }}</option>
            <option value="endsWith">{{ i18n.grid.endsWith }}</option>
          </select>
          <input
            class="popover-input"
            type="text"
            [value]="filterValue()"
            (input)="filterValueChange.emit($any($event.target).value)"
            [placeholder]="i18n.grid.filterPlaceholder"
          />
        </div>
      </div>

      <div class="popover-section checklist-section">
        <label class="popover-label" [attr.for]="uid + '-search'">{{ i18n.grid.checklistFilter }}</label>
        <input
          [id]="uid + '-search'"
          class="checklist-search"
          type="text"
          [value]="searchQuery()"
          (input)="searchQueryChange.emit($any($event.target).value)"
          [placeholder]="i18n.common.search"
        />
        <div class="checklist-actions">
          <label class="checklist-item select-all">
            <input
              type="checkbox"
              [checked]="allSelected()"
              [indeterminate]="indeterminate()"
              (change)="toggleSelectAll.emit()"
            />
            <span>({{ i18n.grid.selectAll }})</span>
          </label>
        </div>
        <div class="checklist-scroll">
          @for (val of distinctValues(); track val) {
            <label class="checklist-item">
              <input type="checkbox" [checked]="selectedValues().has(val)" (change)="toggleItem.emit(val)" />
              <span class="checklist-val">{{ val }}</span>
              @if (valueCounts().get(val); as count) {
                <span class="checklist-count">({{ count }})</span>
              }
            </label>
          }
        </div>
      </div>

      <div class="popover-footer">
        <button class="popover-btn clear" type="button" (click)="clearFilter.emit()">
          {{ i18n.datePicker.clear }}
        </button>
        <div class="footer-actions">
          <button class="popover-btn cancel" type="button" (click)="cancelFilter.emit()">
            {{ i18n.common.cancel }}
          </button>
          <button class="popover-btn apply" type="button" (click)="applyFilter.emit()">{{ i18n.grid.apply }}</button>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .grid-filter-popover {
        position: fixed;
        width: 250px;
        background: var(--ngx-grid-bg-glass, rgba(255, 255, 255, 0.8));
        backdrop-filter: blur(16px) saturate(180%);
        border: 1px solid var(--ngx-grid-border, #e2e8f0);
        border-radius: 14px;
        box-shadow:
          0 20px 25px -5px rgba(0, 0, 0, 0.08),
          0 10px 10px -5px rgba(0, 0, 0, 0.04),
          0 0 0 1px rgba(0, 0, 0, 0.02);
        z-index: 1000;
        padding: 12px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        max-height: calc(100vh - 16px);
        overflow-y: auto;
        gap: 12px;
        font-family: inherit;
        animation: popoverFadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        transform-origin: top center;
      }
      @media (max-width: 600px) {
        .grid-filter-popover {
          max-width: calc(100% - 16px);
        }
      }
      @keyframes popoverFadeIn {
        from {
          opacity: 0;
          transform: scale(0.95) translateY(-5px);
        }
        to {
          opacity: 1;
          transform: scale(1) translateY(0);
        }
      }
      .checklist-search {
        padding: 8px 12px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        border-radius: 8px;
        font-size: 12px;
        font-family: inherit;
        outline: none;
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
        width: 100%;
        box-sizing: border-box;
        margin-bottom: 4px;
      }
      .checklist-search:focus {
        border-color: var(--ngx-input-focus, #4f46e5);
        box-shadow: 0 0 0 3px var(--primary-glow, rgba(79, 70, 229, 0.15));
      }
      .pinning-section {
        border-bottom: 1px solid var(--ngx-grid-border, #e2e8f0);
        padding-bottom: 10px;
      }
      .pinning-actions {
        display: flex;
        gap: 6px;
      }
      .pin-btn {
        flex: 1;
        padding: 6px 4px;
        min-height: 44px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        border-radius: 6px;
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        text-align: center;
        outline: none;
      }
      .pin-btn:hover {
        border-color: var(--ngx-input-focus, #4f46e5);
        color: var(--ngx-input-focus, #4f46e5);
        background: rgba(79, 70, 229, 0.02);
      }
      .pin-btn.active {
        border-color: var(--ngx-btn-primary-bg, #4f46e5);
        background: var(--ngx-btn-primary-bg, #4f46e5);
        color: #ffffff;
        box-shadow: 0 2px 4px rgba(79, 70, 229, 0.15);
      }
      .pin-btn:focus-visible,
      .popover-btn:focus-visible,
      .checklist-item input:focus-visible {
        outline: 3px solid var(--ngx-input-focus, #4f46e5);
        outline-offset: 2px;
        z-index: 1;
      }
      .popover-section {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .popover-label {
        font-size: 10px;
        font-weight: 800;
        color: var(--ngx-grid-text-secondary, #64748b);
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      .text-filter-row {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .popover-select {
        padding: 6px 10px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        border-radius: 8px;
        font-size: 12px;
        font-family: inherit;
        outline: none;
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
        cursor: pointer;
      }
      .popover-input {
        padding: 6px 10px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        border-radius: 8px;
        font-size: 12px;
        font-family: inherit;
        outline: none;
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
      }
      .popover-input:focus {
        border-color: var(--ngx-input-focus, #4f46e5);
        box-shadow: 0 0 0 3px var(--primary-glow, rgba(79, 70, 229, 0.15));
      }
      .checklist-section {
        border-top: 1px solid var(--ngx-grid-border, #e2e8f0);
        padding-top: 10px;
      }
      .checklist-scroll {
        max-height: 140px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 4px;
        border: 1px solid var(--ngx-grid-border, #e2e8f0);
        border-radius: 8px;
        padding: 8px;
        background: var(--ngx-grid-bg, #ffffff);
      }
      .checklist-scroll::-webkit-scrollbar {
        width: 6px;
        height: 6px;
      }
      .checklist-scroll::-webkit-scrollbar-track {
        background: transparent;
      }
      .checklist-scroll::-webkit-scrollbar-thumb {
        background: rgba(100, 116, 139, 0.2);
        border-radius: 99px;
      }
      .checklist-scroll::-webkit-scrollbar-thumb:hover {
        background: rgba(100, 116, 139, 0.4);
      }
      .checklist-item {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: var(--ngx-grid-text, #0f172a);
        cursor: pointer;
        user-select: none;
      }
      .checklist-item input[type='checkbox'] {
        appearance: none;
        width: 16px;
        height: 16px;
        border: 1.5px solid var(--ngx-grid-border, #cbd5e1);
        border-radius: 4px;
        outline: none;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: var(--ngx-grid-bg, #ffffff);
        margin: 0;
        position: relative;
      }
      .checklist-item input[type='checkbox']:hover {
        border-color: var(--ngx-input-focus, #4f46e5);
        box-shadow: 0 0 0 2.5px rgba(79, 70, 229, 0.15);
      }
      .checklist-item input[type='checkbox']:checked {
        background: var(--ngx-btn-primary-bg, #4f46e5);
        border-color: var(--ngx-btn-primary-bg, #4f46e5);
      }
      .checklist-item input[type='checkbox']:checked::after {
        content: '';
        display: block;
        width: 4px;
        height: 8px;
        border: solid #ffffff;
        border-width: 0 2px 2px 0;
        transform: rotate(45deg);
        margin-bottom: 2px;
      }
      .popover-footer {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-top: 1px solid var(--ngx-grid-border, #e2e8f0);
        padding-top: 10px;
        margin-top: 4px;
      }
      .footer-actions {
        display: flex;
        gap: 6px;
      }
      .popover-btn {
        min-height: 44px;
        padding: 5px 12px;
        font-size: 11px;
        font-weight: 600;
        border-radius: 6px;
        cursor: pointer;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        background: var(--ngx-grid-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
        font-family: inherit;
      }
      .popover-btn:hover {
        background: var(--ngx-grid-hover-bg, #f8fafc);
        border-color: var(--ngx-input-border, #cbd5e1);
      }
      .popover-btn.apply {
        background: var(--ngx-btn-primary-bg, #4f46e5);
        color: #ffffff;
        border-color: var(--ngx-btn-primary-bg, #4f46e5);
      }
      .popover-btn.apply:hover {
        background: var(--ngx-btn-primary-hover, #4338ca);
        border-color: var(--ngx-btn-primary-hover, #4338ca);
        box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.2);
      }
      .popover-btn.clear {
        color: #ef4444;
        border-color: transparent;
        background: transparent;
      }
      .popover-btn.clear:hover {
        background: #fef2f2;
      }
      .checklist-val {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .checklist-count {
        font-size: 10.5px;
        font-weight: 700;
        color: var(--ngx-grid-text-secondary, #94a3b8);
        font-variant-numeric: tabular-nums;
      }
    `,
  ],
})
export class GridFilterPopoverComponent {
  private static nextId = 0;
  readonly uid = `ngx-gfp-${GridFilterPopoverComponent.nextId++}`;
  readonly i18n = inject(NGX_CORE_I18N);

  readonly field = input.required<string>();
  readonly columnTitle = input.required<string>();
  readonly top = input<number>(0);
  readonly left = input<number>(0);
  readonly pinnedState = input<'left' | 'right' | null>(null);
  readonly filterOperator = input<GridTextFilterOperator>('contains');
  readonly filterValue = input<string>('');
  readonly searchQuery = input<string>('');
  readonly allSelected = input<boolean>(false);
  readonly indeterminate = input<boolean>(false);
  readonly distinctValues = input<string[]>([]);
  readonly valueCounts = input<ReadonlyMap<string, number>>(new Map());
  readonly selectedValues = input<ReadonlySet<string>>(new Set());

  readonly pinColumn = output<'left' | 'right' | null>();
  readonly filterOperatorChange = output<GridTextFilterOperator>();
  readonly filterValueChange = output<string>();
  readonly searchQueryChange = output<string>();
  readonly toggleSelectAll = output<void>();
  readonly toggleItem = output<string>();
  readonly clearFilter = output<void>();
  readonly cancelFilter = output<void>();
  readonly applyFilter = output<void>();

  onPopoverKeydown(event: KeyboardEvent): void {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.stopPropagation();
    }
  }
}
