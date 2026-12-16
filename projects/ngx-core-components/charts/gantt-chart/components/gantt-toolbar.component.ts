import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';
import type { ZoomLevel } from '../models';

@Component({
  selector: 'ngx-gantt-toolbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="k-gantt-toolbar" [class.k-gantt-dark]="dark()">
      <div class="k-toolbar-group k-toolbar-views">
        @for (vt of viewTypes(); track vt) {
          <button
            type="button"
            class="k-toolbar-btn"
            [class.k-active]="zoomLevel() === vt"
            (click)="viewChange.emit(vt)"
          >
            {{ getViewLabel(vt) }}
          </button>
        }
      </div>
      <div class="k-toolbar-group">
        <button type="button" class="k-toolbar-btn" (click)="scrollToToday.emit()" [title]="i18n.gantt.today">
          {{ i18n.gantt.today }}
        </button>
        @if (collapsible()) {
          <button type="button" class="k-toolbar-btn" (click)="expandAll.emit()">Expand</button>
          <button type="button" class="k-toolbar-btn" (click)="collapseAll.emit()">Collapse</button>
        }
      </div>
      <div class="k-toolbar-group">
        <button
          type="button"
          class="k-toolbar-btn"
          [class.k-active]="showCriticalPath()"
          (click)="toggleCriticalPath.emit()"
          [title]="i18n.gantt.criticalPath"
        >
          📌 {{ i18n.gantt.criticalPath }}
        </button>
      </div>
      @if (isDragToZoomEnabled()) {
        <div class="k-toolbar-group k-toolbar-zoom" style="margin-left: auto;">
          <button
            type="button"
            class="k-toolbar-btn k-zoom-mode-btn"
            [class.k-active]="isAreaZoomMode()"
            (click)="toggleAreaZoom.emit()"
            title="Toggle Area Selection Zoom"
          >
            🔍 Area Zoom
          </button>
          @if (isZoomed()) {
            <button
              type="button"
              class="k-toolbar-btn k-zoom-reset-btn"
              (click)="resetZoom.emit()"
              title="Reset to full timeline"
            >
              Reset Zoom
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .k-gantt-toolbar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 8px 12px;
        border-bottom: 1px solid var(--ngx-gantt-border, #dee2e6);
        background: var(--ngx-gantt-header-bg, #f1f3f5);
        flex-shrink: 0;
      }
      .k-toolbar-group {
        display: flex;
        gap: 4px;
      }
      .k-toolbar-btn {
        padding: 4px 12px;
        border: 1px solid var(--ngx-gantt-border, #dee2e6);
        border-radius: 4px;
        background: var(--ngx-gantt-bg, #fff);
        color: var(--ngx-gantt-text, #212529);
        font-size: 12px;
        cursor: pointer;
        font-family: inherit;
        transition: all 0.12s;
      }
      .k-toolbar-btn:hover {
        background: var(--ngx-gantt-hover-bg, #e8f0fe);
      }
      .k-toolbar-btn.k-active {
        background: var(--k-primary, #4a90d9);
        color: #fff;
        border-color: var(--k-primary, #4a90d9);
      }
      :host-context(.dark-theme) .k-toolbar-btn,
      .k-gantt-dark .k-toolbar-btn {
        background: #1f2937;
        color: #e5e7eb;
        border-color: #374151;
      }
      :host-context(.dark-theme) .k-toolbar-btn:hover,
      .k-gantt-dark .k-toolbar-btn:hover {
        background: #374151;
      }
      :host-context(.dark-theme) .k-toolbar-btn.k-active,
      .k-gantt-dark .k-toolbar-btn.k-active {
        background: var(--k-primary, #4a90d9);
        color: #fff;
        border-color: var(--k-primary, #4a90d9);
      }
    `,
  ],
})
export class GanttToolbarComponent {
  readonly i18n = inject(NGX_CORE_I18N);

  readonly viewTypes = input<ZoomLevel[]>([]);
  readonly zoomLevel = input.required<ZoomLevel>();
  readonly collapsible = input<boolean>(false);
  readonly showCriticalPath = input<boolean>(false);
  readonly isDragToZoomEnabled = input<boolean>(false);
  readonly isAreaZoomMode = input<boolean>(false);
  readonly isZoomed = input<boolean>(false);
  readonly dark = input<boolean>(false);

  readonly viewChange = output<ZoomLevel>();
  readonly scrollToToday = output<void>();
  readonly expandAll = output<void>();
  readonly collapseAll = output<void>();
  readonly toggleCriticalPath = output<void>();
  readonly toggleAreaZoom = output<void>();
  readonly resetZoom = output<void>();

  getViewLabel(vt: ZoomLevel): string {
    const labels: Record<string, string> = {
      hour: 'Hour',
      day: 'Day',
      week: 'Week',
      month: 'Month',
      quarter: 'Quarter',
      year: 'Year',
    };
    return labels[vt] || vt;
  }
}
