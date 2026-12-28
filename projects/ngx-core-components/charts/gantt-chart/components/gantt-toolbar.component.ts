import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { NgxCoreI18nService } from 'ngx-core-components/i18n';
import type { GanttExportFormat, GanttFilterMode, ZoomLevel } from '../models';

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
        <button type="button" class="k-toolbar-btn" (click)="scrollToToday.emit()" [title]="i18n().gantt.today">
          {{ i18n().gantt.today }}
        </button>
        @if (showFitToProject()) {
          <button type="button" class="k-toolbar-btn" (click)="fitToProject.emit()" title="Fit entire project in view">
            ⤢ Fit
          </button>
        }
        @if (collapsible()) {
          <button type="button" class="k-toolbar-btn" (click)="expandAll.emit()">
            {{ i18n().treeView?.expandAll ?? 'Expand' }}
          </button>
          <button type="button" class="k-toolbar-btn" (click)="collapseAll.emit()">
            {{ i18n().treeView?.collapseAll ?? 'Collapse' }}
          </button>
        }
      </div>

      <div class="k-toolbar-group">
        <button
          type="button"
          class="k-toolbar-btn"
          [class.k-active]="showCriticalPath()"
          (click)="toggleCriticalPath.emit()"
          [title]="i18n().gantt.criticalPath"
        >
          📌 {{ i18n().gantt.criticalPath }}
        </button>
        @if (showEnterpriseToggles()) {
          <button
            type="button"
            class="k-toolbar-btn"
            [class.k-active]="autoSchedule()"
            (click)="toggleAutoSchedule.emit()"
            title="Auto-cascade dependent successor tasks"
          >
            ⚡ Auto-Schedule
          </button>
          <button
            type="button"
            class="k-toolbar-btn"
            [class.k-active]="showWbs()"
            (click)="toggleWbs.emit()"
            title="Toggle WBS numbering column"
          >
            WBS
          </button>
          <button
            type="button"
            class="k-toolbar-btn"
            [class.k-active]="showResourceHistogram()"
            (click)="toggleResourceHistogram.emit()"
            title="Toggle Resource Workload panel"
          >
            👥 Resources
          </button>
        }
      </div>

      @if (showUndoRedo()) {
        <div class="k-toolbar-group">
          <button
            type="button"
            class="k-toolbar-btn"
            [disabled]="!canUndo()"
            (click)="undo.emit()"
            [title]="(i18n().dashboard?.undo ?? 'Undo') + ' (Ctrl+Z)'"
          >
            ↶
          </button>
          <button
            type="button"
            class="k-toolbar-btn"
            [disabled]="!canRedo()"
            (click)="redo.emit()"
            [title]="(i18n().dashboard?.redo ?? 'Redo') + ' (Ctrl+Y)'"
          >
            ↷
          </button>
        </div>
      }

      @if (showSearch()) {
        <div class="k-toolbar-group k-toolbar-search">
          <input
            type="search"
            class="k-toolbar-input"
            [value]="searchText()"
            [placeholder]="i18n().grid.filterPlaceholder"
            aria-label="Filter Gantt tasks"
            (input)="searchChange.emit($any($event.target).value)"
          />
          <select
            class="k-toolbar-select"
            [value]="filterMode()"
            aria-label="Quick task filter"
            (change)="filterModeChange.emit($any($event.target).value)"
          >
            <option value="all">All</option>
            <option value="critical">Critical</option>
            <option value="milestones">Milestones</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
      }

      <div class="k-toolbar-group k-toolbar-right">
        @if (showAddTask()) {
          <button type="button" class="k-toolbar-btn k-primary" (click)="addTask.emit()">
            + {{ i18n().gantt.addTask }}
          </button>
        }
        @if (showExport()) {
          <div class="k-export-wrap">
            <button type="button" class="k-toolbar-btn" (click)="exportOpen.set(!exportOpen())">
              ⬇ {{ i18n().views?.exportSchedule ?? 'Export' }} ▾
            </button>
            @if (exportOpen()) {
              <div class="k-export-menu" role="menu">
                <button type="button" role="menuitem" (click)="onExport('csv')">CSV</button>
                <button type="button" role="menuitem" (click)="onExport('json')">JSON</button>
                <button type="button" role="menuitem" (click)="onExport('xml')">MS Project XML</button>
                <button type="button" role="menuitem" (click)="onExport('print')">Print / PDF</button>
              </div>
            }
          </div>
        }
        @if (isDragToZoomEnabled()) {
          <button
            type="button"
            class="k-toolbar-btn k-zoom-mode-btn"
            [class.k-active]="isAreaZoomMode()"
            (click)="toggleAreaZoom.emit()"
            title="Toggle Area Selection Zoom"
          >
            🔍 {{ i18n().gantt.zoomIn }}
          </button>
          @if (isZoomed()) {
            <button
              type="button"
              class="k-toolbar-btn k-zoom-reset-btn"
              (click)="resetZoom.emit()"
              title="Reset to full timeline"
            >
              ↺ {{ i18n().gantt.zoomOut }}
            </button>
          }
        }
      </div>
    </div>
  `,
  styles: [
    `
      .k-gantt-toolbar {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px 10px;
        padding: 8px 12px;
        border-bottom: 1px solid var(--ngx-gantt-border, #e2e8f0);
        background: var(--ngx-gantt-header-bg, #f8fafc);
        flex-shrink: 0;
      }
      .k-toolbar-group {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .k-toolbar-right {
        margin-left: auto;
      }
      .k-toolbar-btn {
        height: 28px;
        padding: 0 10px;
        border: 1px solid var(--ngx-gantt-border, #cbd5e1);
        border-radius: 6px;
        background: var(--ngx-gantt-bg, #fff);
        color: var(--ngx-gantt-text, #1e293b);
        font-size: 12px;
        font-weight: 500;
        cursor: pointer;
        font-family: inherit;
        transition: all 0.14s ease;
        white-space: nowrap;
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .k-toolbar-btn:hover:not(:disabled) {
        background: rgba(79, 70, 229, 0.08);
        border-color: #94a3b8;
      }
      .k-toolbar-btn:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      .k-toolbar-btn.k-active,
      .k-toolbar-btn.k-primary {
        background: var(--k-primary, #4f46e5);
        color: #fff;
        border-color: var(--k-primary, #4f46e5);
      }
      .k-toolbar-input,
      .k-toolbar-select {
        height: 27px;
        padding: 0 8px;
        border: 1px solid var(--ngx-gantt-border, #cbd5e1);
        border-radius: 5px;
        background: var(--ngx-gantt-bg, #fff);
        color: var(--ngx-gantt-text, #212529);
        font-size: 12px;
      }
      .k-toolbar-input {
        width: 140px;
      }
      .k-export-wrap {
        position: relative;
      }
      .k-export-menu {
        position: absolute;
        top: calc(100% + 4px);
        right: 0;
        min-width: 145px;
        background: var(--ngx-gantt-bg, #fff);
        border: 1px solid var(--ngx-gantt-border, #cbd5e1);
        border-radius: 8px;
        box-shadow: 0 12px 28px rgba(15, 23, 42, 0.16);
        padding: 4px;
        z-index: 60;
        display: flex;
        flex-direction: column;
      }
      .k-export-menu button {
        text-align: left;
        padding: 6px 10px;
        border: none;
        background: transparent;
        color: var(--ngx-gantt-text, #212529);
        font-size: 12px;
        border-radius: 5px;
        cursor: pointer;
      }
      .k-export-menu button:hover {
        background: rgba(74, 144, 217, 0.14);
      }
      :host-context(.dark-theme) .k-toolbar-btn,
      :host-context(.dark-theme) .k-toolbar-input,
      :host-context(.dark-theme) .k-toolbar-select,
      :host-context(.dark-theme) .k-export-menu,
      .k-gantt-dark .k-toolbar-btn,
      .k-gantt-dark .k-toolbar-input,
      .k-gantt-dark .k-toolbar-select,
      .k-gantt-dark .k-export-menu {
        background: #1f2937;
        color: #e5e7eb;
        border-color: #374151;
      }
      :host-context(.dark-theme) .k-export-menu button,
      .k-gantt-dark .k-export-menu button {
        color: #e5e7eb;
      }
      :host-context(.dark-theme) .k-toolbar-btn:hover:not(:disabled),
      .k-gantt-dark .k-toolbar-btn:hover:not(:disabled) {
        background: #374151;
      }
      :host-context(.dark-theme) .k-toolbar-btn.k-active,
      :host-context(.dark-theme) .k-toolbar-btn.k-primary,
      .k-gantt-dark .k-toolbar-btn.k-active,
      .k-gantt-dark .k-toolbar-btn.k-primary {
        background: var(--k-primary, #4a90d9);
        color: #fff;
        border-color: var(--k-primary, #4a90d9);
      }
    `,
  ],
})
export class GanttToolbarComponent {
  private readonly i18nService = inject(NgxCoreI18nService);
  protected readonly i18n = computed(() => this.i18nService.translations());
  readonly exportOpen = signal(false);

  readonly viewTypes = input<ZoomLevel[]>([]);
  readonly zoomLevel = input.required<ZoomLevel>();
  readonly collapsible = input<boolean>(false);
  readonly showCriticalPath = input<boolean>(false);
  readonly isDragToZoomEnabled = input<boolean>(false);
  readonly isAreaZoomMode = input<boolean>(false);
  readonly isZoomed = input<boolean>(false);
  readonly dark = input<boolean>(false);
  readonly showSearch = input<boolean>(false);
  readonly searchText = input<string>('');
  readonly filterMode = input<GanttFilterMode>('all');
  readonly showUndoRedo = input<boolean>(false);
  readonly canUndo = input<boolean>(false);
  readonly canRedo = input<boolean>(false);
  readonly showFitToProject = input<boolean>(false);
  readonly showAddTask = input<boolean>(false);
  readonly showExport = input<boolean>(false);
  readonly showEnterpriseToggles = input<boolean>(false);
  readonly autoSchedule = input<boolean>(false);
  readonly showWbs = input<boolean>(false);
  readonly showResourceHistogram = input<boolean>(false);

  readonly viewChange = output<ZoomLevel>();
  readonly scrollToToday = output<void>();
  readonly expandAll = output<void>();
  readonly collapseAll = output<void>();
  readonly toggleCriticalPath = output<void>();
  readonly toggleAreaZoom = output<void>();
  readonly resetZoom = output<void>();
  readonly searchChange = output<string>();
  readonly filterModeChange = output<GanttFilterMode>();
  readonly undo = output<void>();
  readonly redo = output<void>();
  readonly fitToProject = output<void>();
  readonly addTask = output<void>();
  readonly exportRequested = output<GanttExportFormat>();
  readonly toggleAutoSchedule = output<void>();
  readonly toggleWbs = output<void>();
  readonly toggleResourceHistogram = output<void>();

  onExport(format: GanttExportFormat): void {
    this.exportOpen.set(false);
    this.exportRequested.emit(format);
  }

  getViewLabel(vt: ZoomLevel): string {
    const t = this.i18n().scheduler;
    const labels: Record<string, string> = {
      hour: 'Hour',
      day: t.day,
      week: t.week,
      month: t.month,
      quarter: 'Quarter',
      year: 'Year',
    };
    return labels[vt] || vt;
  }
}
