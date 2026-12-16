import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';
import type { GridGroupState } from '../../models';

@Component({
  selector: 'ngx-grid-grouping-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="grid-grouping-panel"
      (dragover)="panelDragOver.emit($event)"
      (dragleave)="panelDragLeave.emit($event)"
      (drop)="panelDrop.emit($event)"
      [class.drag-over]="dragOver()"
    >
      <div class="grouping-panel-label">
        @if (groupBy(); as gb) {
          <span>{{ i18n.grid.groupedBy }}</span>
          <span class="group-chip">
            {{ columnTitle() }}
            <button type="button" class="remove-group-btn" (click)="clearGrouping.emit()">×</button>
          </span>
        } @else {
          <span>{{ i18n.grid.groupColumnsHint }}</span>
        }
      </div>
    </div>
  `,
  styles: [
    `
      .grid-grouping-panel {
        display: flex;
        align-items: center;
        padding: 10px 16px;
        background: var(--ngx-grid-header-bg, #f8fafc);
        border: 1.5px dashed var(--ngx-grid-border, #cbd5e1);
        border-radius: 10px;
        margin-bottom: 12px;
        font-size: 12px;
        color: var(--ngx-grid-text-secondary, #64748b);
        min-height: 44px;
        box-sizing: border-box;
      }
      .grid-grouping-panel.drag-over {
        background: var(--ngx-grid-hover-bg, rgba(79, 70, 229, 0.05));
        border-color: var(--ngx-input-focus, #4f46e5);
        border-style: solid;
        color: var(--ngx-input-focus, #4f46e5);
      }
      .grouping-panel-label {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .group-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: var(--ngx-btn-primary-bg, #4f46e5);
        color: #ffffff;
        padding: 3px 10px;
        border-radius: 99px;
        font-size: 11px;
        font-weight: 700;
      }
      .remove-group-btn {
        background: transparent;
        border: none;
        color: #ffffff;
        font-size: 14px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0;
        line-height: 1;
      }
    `,
  ],
})
export class GridGroupingPanelComponent {
  readonly i18n = inject(NGX_CORE_I18N);
  readonly groupBy = input<GridGroupState | null>(null);
  readonly columnTitle = input<string>('');
  readonly dragOver = input<boolean>(false);

  readonly panelDragOver = output<DragEvent>();
  readonly panelDragLeave = output<DragEvent>();
  readonly panelDrop = output<DragEvent>();
  readonly clearGrouping = output<void>();
}
