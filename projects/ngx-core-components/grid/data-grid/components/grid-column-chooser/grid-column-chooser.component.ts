import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';
import type { GridColumnDef } from '../../models';

@Component({
  selector: 'ngx-grid-column-chooser',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      [id]="chooserId()"
      class="grid-column-chooser-popover"
      role="region"
      [attr.aria-label]="i18n.grid.chooseColumns"
      [style.top.px]="top()"
      [style.left.px]="left()"
      (click)="$event.stopPropagation()"
      (keydown)="onPopoverKeydown($event)"
    >
      <div class="popover-section checklist-section">
        <span class="popover-label">{{ i18n.grid.visibleColumns }}</span>
        <div class="checklist-scroll">
          @for (col of columns(); track col.field) {
            <div class="column-config-item">
              <label class="checklist-item">
                <input
                  type="checkbox"
                  [checked]="!hiddenColumns().has(col.field)"
                  [disabled]="!hiddenColumns().has(col.field) && visibleColumnsCount() === 1"
                  (change)="toggleVisibility.emit(col.field)"
                />
                <span>{{ col.title }}</span>
              </label>
              <div class="column-config-actions">
                <button
                  class="column-config-btn"
                  type="button"
                  [attr.aria-label]="i18n.grid.pinLeft + ': ' + col.title"
                  [attr.aria-pressed]="pinnedState()(col.field) === 'left'"
                  [title]="i18n.grid.pinLeft"
                  (click)="pinColumn.emit({ field: col.field, pin: 'left' })"
                >
                  ⇤
                </button>
                <button
                  class="column-config-btn"
                  type="button"
                  [attr.aria-label]="i18n.grid.pinRight + ': ' + col.title"
                  [attr.aria-pressed]="pinnedState()(col.field) === 'right'"
                  [title]="i18n.grid.pinRight"
                  (click)="pinColumn.emit({ field: col.field, pin: 'right' })"
                >
                  ⇥
                </button>
                <button
                  class="column-config-btn"
                  type="button"
                  [attr.aria-label]="i18n.grid.noPin + ': ' + col.title"
                  [attr.aria-pressed]="pinnedState()(col.field) === null"
                  [title]="i18n.grid.noPin"
                  (click)="pinColumn.emit({ field: col.field, pin: null })"
                >
                  ×
                </button>
                <button
                  class="column-config-btn"
                  type="button"
                  [attr.aria-label]="i18n.grid.moveColumnLeft(col.title)"
                  [title]="i18n.grid.moveColumnLeft(col.title)"
                  [disabled]="columnIndex()(col.field) === 0"
                  (click)="moveColumn.emit({ field: col.field, direction: -1 })"
                >
                  ←
                </button>
                <button
                  class="column-config-btn"
                  type="button"
                  [attr.aria-label]="i18n.grid.moveColumnRight(col.title)"
                  [title]="i18n.grid.moveColumnRight(col.title)"
                  [disabled]="columnIndex()(col.field) === columns().length - 1"
                  (click)="moveColumn.emit({ field: col.field, direction: 1 })"
                >
                  →
                </button>
              </div>
            </div>
          }
        </div>
      </div>
      <div class="popover-footer">
        <button class="popover-btn apply" type="button" (click)="closePopover.emit()">
          {{ i18n.grid.closeColumnChooser }}
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .grid-column-chooser-popover {
        position: fixed;
        width: min(360px, calc(100% - 16px));
        background: var(--ngx-grid-bg-glass, rgba(255, 255, 255, 0.94));
        backdrop-filter: blur(12px);
        border: 1px solid var(--ngx-grid-border, #e2e8f0);
        border-radius: 14px;
        box-shadow: 0 18px 25px -5px rgba(0, 0, 0, 0.1);
        z-index: 1000;
        padding: 12px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        max-height: calc(100vh - 16px);
        overflow-y: auto;
        gap: 12px;
      }
      .popover-label {
        font-size: 10px;
        font-weight: 800;
        color: var(--ngx-grid-text-secondary, #64748b);
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      .checklist-scroll {
        max-height: 200px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 4px;
        border: 1px solid var(--ngx-grid-border, #e2e8f0);
        border-radius: 8px;
        padding: 8px;
        background: var(--ngx-grid-bg, #ffffff);
      }
      .checklist-item,
      .column-config-item,
      .column-config-actions {
        display: flex;
        align-items: center;
      }
      .column-config-item {
        justify-content: space-between;
        gap: 8px;
        border-bottom: 1px solid var(--ngx-grid-border, #e2e8f0);
      }
      .checklist-item {
        gap: 8px;
        font-size: 12px;
        color: var(--ngx-grid-text, #0f172a);
        cursor: pointer;
      }
      .column-config-actions {
        gap: 2px;
      }
      .column-config-btn {
        width: 44px;
        min-width: 44px;
        min-height: 44px;
        padding: 0;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: var(--ngx-grid-text, #0f172a);
        cursor: pointer;
      }
      .column-config-btn:hover:not(:disabled),
      .column-config-btn[aria-pressed='true'] {
        background: var(--ngx-grid-hover-bg, #e2e8f0);
        color: var(--ngx-input-focus, #4f46e5);
      }
      .column-config-btn:disabled {
        cursor: not-allowed;
        opacity: 0.45;
      }
      .popover-footer {
        display: flex;
        justify-content: flex-end;
        border-top: 1px solid var(--ngx-grid-border, #e2e8f0);
        padding-top: 10px;
      }
      .popover-btn.apply {
        min-height: 36px;
        padding: 6px 14px;
        font-size: 12px;
        font-weight: 600;
        border-radius: 6px;
        border: 1px solid var(--ngx-btn-primary-bg, #4f46e5);
        background: var(--ngx-btn-primary-bg, #4f46e5);
        color: #fff;
        cursor: pointer;
      }
    `,
  ],
})
export class GridColumnChooserComponent<T = unknown> {
  readonly i18n = inject(NGX_CORE_I18N);
  readonly chooserId = input.required<string>();
  readonly top = input.required<number>();
  readonly left = input.required<number>();
  readonly columns = input.required<GridColumnDef<T>[]>();
  readonly hiddenColumns = input.required<Set<string>>();
  readonly visibleColumnsCount = input.required<number>();
  readonly pinnedState = input.required<(field: string) => 'left' | 'right' | null>();
  readonly columnIndex = input.required<(field: string) => number>();

  readonly toggleVisibility = output<string>();
  readonly pinColumn = output<{ field: string; pin: 'left' | 'right' | null }>();
  readonly moveColumn = output<{ field: string; direction: -1 | 1 }>();
  readonly closePopover = output<void>();

  onPopoverKeydown(event: KeyboardEvent): void {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.stopPropagation();
    }
  }
}
