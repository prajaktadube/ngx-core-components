import {
  Component,
  ChangeDetectionStrategy,
  effect,
  input,
  output,
  computed,
  signal,
  viewChild,
  inject,
  ElementRef,
  TemplateRef,
} from '@angular/core';
import { NgxCoreI18nService } from 'ngx-core-components/i18n';
import {
  GanttTask,
  GanttSubtask,
  GanttDependency,
  DependencyType,
  GanttConfig,
  GanttColumnDef,
  GanttLinkLineType,
  DEFAULT_GANTT_CONFIG,
  ZoomLevel,
  GanttGroup,
  GanttBaselineItem,
  GanttTaskChangeEvent,
  GanttTaskClickEvent,
  GanttDependencyClickEvent,
  GanttScrollEvent,
  GanttDragEvent,
  GanttLinkDragEvent,
  GanttLineClickEvent,
  GanttBarClickEvent,
  GanttSelectedEvent,
  GanttTableDragStartedEvent,
  GanttTableDragEndedEvent,
  GanttTableDragDroppedEvent,
  GanttLoadOnScrollEvent,
  GanttVirtualScrolledIndexChangeEvent,
  GanttViewChangeEvent,
  GanttExpandChangeEvent,
  GanttTooltipContext,
  GanttFilterMode,
  GanttCrudAction,
  GanttCrudEvent,
  GanttExportFormat,
} from './models';
import { GanttScaleService } from './services/gantt-scale.service';
import { GanttLayoutService, FlatRow } from './services/gantt-layout.service';
import { GanttKeyboardService } from './services/gantt-keyboard.service';
import { GanttPrintService } from './services/gantt-print.service';
import { getDateRange, getColumnDates, isWeekend, startOfDay, addDays, addHours } from './utils/date-utils';
import { Rect, computeDependencyPath } from './utils/svg-utils';
import {
  addWorkingDays,
  applyAutoSchedule,
  computeResourceWorkload,
  computeWbsMap,
  diffWorkingDays,
  ganttToCsv,
  ganttToJson,
  ganttToMsProjectXml,
  rollupSummaryTasks,
  wouldCreateDependencyCycle,
} from './utils/gantt-schedule.util';
import { GanttToolbarComponent } from './components/gantt-toolbar.component';
import { GanttTooltipComponent } from './components/gantt-tooltip.component';
import { GanttTaskEditorComponent } from './components/gantt-task-editor.component';
import { GanttResourcePanelComponent } from './components/gantt-resource-panel.component';
import { GanttContextMenuAction, GanttContextMenuComponent } from './components/gantt-context-menu.component';

@Component({
  selector: 'ngx-gantt-chart',
  standalone: true,
  imports: [
    GanttToolbarComponent,
    GanttTooltipComponent,
    GanttTaskEditorComponent,
    GanttResourcePanelComponent,
    GanttContextMenuComponent,
  ],
  providers: [GanttScaleService, GanttLayoutService, GanttKeyboardService, GanttPrintService],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="k-gantt"
      tabindex="-1"
      [class.k-gantt-dark]="mergedConfig().styleOptions.defaultTheme === 'dark'"
      [class.k-no-grid]="!mergedConfig().showGrid"
      [style]="themeVars()"
      (keydown)="onKeyDown($event)"
    >
      @if (mergedConfig().showToolbar) {
        <ngx-gantt-toolbar
          [viewTypes]="mergedConfig().toolbarOptions.viewTypes ?? []"
          [zoomLevel]="mergedConfig().zoomLevel"
          [collapsible]="mergedConfig().collapsible"
          [showCriticalPath]="showCriticalPath()"
          [isDragToZoomEnabled]="isDragToZoomEnabled()"
          [isAreaZoomMode]="isAreaZoomMode()"
          [isZoomed]="isZoomed()"
          [dark]="mergedConfig().styleOptions.defaultTheme === 'dark'"
          [showSearch]="!!mergedConfig().showSearch"
          [searchText]="searchText()"
          [filterMode]="filterMode()"
          [showUndoRedo]="!!mergedConfig().showUndoRedo"
          [canUndo]="canUndo()"
          [canRedo]="canRedo()"
          [showFitToProject]="!!mergedConfig().showFitToProject"
          [showAddTask]="!!mergedConfig().showAddTask"
          [showExport]="!!mergedConfig().showExport"
          [showEnterpriseToggles]="!!mergedConfig().showEnterpriseToggles"
          [autoSchedule]="effectiveAutoSchedule()"
          [showWbs]="effectiveShowWbs()"
          [showResourceHistogram]="effectiveShowResources()"
          (viewChange)="onToolbarViewChange($event)"
          (scrollToToday)="scrollToToday()"
          (expandAll)="expandAll()"
          (collapseAll)="collapseAll()"
          (toggleCriticalPath)="toggleCriticalPath()"
          (toggleAreaZoom)="toggleAreaZoomMode()"
          (resetZoom)="resetZoom()"
          (searchChange)="searchText.set($event)"
          (filterModeChange)="filterMode.set($event)"
          (undo)="undo()"
          (redo)="redo()"
          (fitToProject)="zoomToFit()"
          (addTask)="openNewTaskEditor(null)"
          (exportRequested)="onExportRequested($event)"
          (toggleAutoSchedule)="toggleAutoSchedule()"
          (toggleWbs)="toggleWbs()"
          (toggleResourceHistogram)="toggleResourceHistogram()"
        />
      }

      <div class="k-gantt-body">
        <div class="k-gantt-treelist" [style.width.px]="mergedConfig().sidebarWidth">
          <div class="k-treelist-header" [style.height.px]="mergedConfig().headerHeight">
            <table class="k-treelist-header-table">
              <colgroup>
                @for (col of sidebarColumns(); track col.header + '-' + $index) {
                  <col [style.width.px]="col.width" />
                }
              </colgroup>
              <thead>
                <tr>
                  @for (col of sidebarColumns(); track col.header + '-' + $index) {
                    <th
                      class="k-header-cell"
                      [class.k-sortable]="mergedConfig().enableColumnSort"
                      (click)="onHeaderSort(col)"
                    >
                      {{ col.header }}
                      @if (
                        mergedConfig().enableColumnSort && typeofFieldKey(col) && sortField() === typeofFieldKey(col)
                      ) {
                        <span class="k-sort-ind">{{ sortDir() === 'asc' ? '▲' : '▼' }}</span>
                      }
                    </th>
                  }
                </tr>
              </thead>
            </table>
          </div>
          <div class="k-treelist-content" #treelistContent (wheel)="onTreelistWheel($event)">
            <table class="k-treelist-table">
              <colgroup>
                @for (col of sidebarColumns(); track col.header + '-' + $index) {
                  <col [style.width.px]="col.width" />
                }
              </colgroup>
              <tbody>
                @if (mergedConfig().virtualScrollEnabled) {
                  <tr [style.height.px]="virtualRange().start * mergedConfig().rowHeight">
                    <td [attr.colspan]="sidebarColumns().length" style="padding:0; border:none; height: inherit;"></td>
                  </tr>
                }
                @for (row of renderedRows(); track row.task.id; let i = $index) {
                  @let actualIdx = mergedConfig().virtualScrollEnabled ? virtualRange().start + i : i;
                  <tr
                    class="k-treelist-row"
                    [class.k-group-header-row]="row.isGroupHeader"
                    [style.height.px]="mergedConfig().rowHeight"
                    [class.k-alt]="mergedConfig().enableAlternateRowColor && actualIdx % 2 === 1 && !row.isGroupHeader"
                    [class.k-selected]="isTaskSelected(row.task.id)"
                    [class.k-hover]="hoveredTaskId() === row.task.id"
                    (mouseenter)="hoveredTaskId.set(row.task.id)"
                    (mouseleave)="hoveredTaskId.set(null)"
                    (click)="onRowClick(row.task, $event)"
                    (contextmenu)="onTaskContextMenu(row.task, $event)"
                  >
                    @if (row.isGroupHeader) {
                      <td class="k-treelist-cell k-group-cell" [attr.colspan]="sidebarColumns().length">
                        @if (mergedConfig().collapsible) {
                          <button
                            class="k-collapse-btn"
                            (click)="onToggleGroupCollapse(row.group!); $event.stopPropagation()"
                            [attr.aria-expanded]="row.group!.expanded !== false"
                          >
                            <span class="k-icon" [class.k-collapsed]="row.group!.expanded === false">&#9660;</span>
                          </button>
                        }
                        <span class="k-group-title">{{ row.task.name }}</span>
                      </td>
                    } @else {
                      @for (col of sidebarColumns(); track col.header + '-' + $index; let colIndex = $index) {
                        <td
                          class="k-treelist-cell"
                          [class.k-wbs-cell]="col.field === 'wbs'"
                          [class.k-name-cell]="isNameColumn(col, colIndex)"
                          [class.k-date-cell]="isDateColumn(col)"
                          [class.k-pct-cell]="isProgressColumn(col)"
                        >
                          @if (isNameColumn(col, colIndex)) {
                            <div class="k-name-cell-inner">
                              @if (mergedConfig().tableDraggable && row.task.itemDraggable !== false) {
                                <span
                                  class="k-drag-handle"
                                  draggable="true"
                                  (dragstart)="onTableDragStart($event, row)"
                                  (dragend)="onTableDragEnd($event, row)"
                                  title="Drag to reorder"
                                  >&#8942;&#8942;</span
                                >
                              }
                              <span class="k-indent" [style.width.px]="row.depth * 18"></span>
                              @if (row.hasChildren && mergedConfig().collapsible) {
                                <button
                                  class="k-collapse-btn"
                                  (click)="onToggleCollapse(row.task.id); $event.stopPropagation()"
                                  [attr.aria-expanded]="!row.task.collapsed"
                                >
                                  <span class="k-icon" [class.k-collapsed]="row.task.collapsed">&#9660;</span>
                                </button>
                              } @else {
                                <span class="k-collapse-spacer"></span>
                              }
                              @if (row.task.isMilestone) {
                                <span class="k-milestone-icon">&#9670;</span>
                              }
                              <div class="k-name-wrapper">
                                @if (editingInlineTaskId() === row.task.id) {
                                  <input
                                    type="text"
                                    class="k-inline-edit-input"
                                    [value]="inlineNameDraft()"
                                    (input)="inlineNameDraft.set($any($event.target).value)"
                                    (keydown.enter)="commitInlineRename(row.task)"
                                    (keydown.escape)="cancelInlineRename()"
                                    (blur)="commitInlineRename(row.task)"
                                    (click)="$event.stopPropagation()"
                                  />
                                } @else {
                                  <span
                                    class="k-task-name"
                                    [class.k-summary-name]="row.hasChildren"
                                    [title]="row.task.name"
                                    (dblclick)="onNameCellDblClick(row.task, $event)"
                                    >{{ row.task.name }}</span
                                  >
                                }
                                @if (getUniqueExtraTasks(row).length > 0) {
                                  <div class="k-extra-tasks-chips">
                                    @for (extra of getUniqueExtraTasks(row); track extra.id) {
                                      <span
                                        class="k-extra-task-chip"
                                        [style.background]="extra.color || '#6c757d'"
                                        [title]="extra.name"
                                        >{{ extra.name.length > 14 ? extra.name.slice(0, 14) + '…' : extra.name }}</span
                                      >
                                    }
                                  </div>
                                }
                              </div>
                            </div>
                          } @else if (isProgressColumn(col) && row.extraTasks.length > 0) {
                            <span class="k-multi-pct" [title]="getRowProgressTitle(row)"
                              >~{{ getRowAvgProgress(row) }}%</span
                            >
                          } @else {
                            {{ getSidebarCellValue(row, col) }}
                          }
                        </td>
                      }
                    }
                  </tr>
                }
                @if (mergedConfig().virtualScrollEnabled) {
                  <tr
                    [style.height.px]="
                      visibleRows().length > virtualRange().end
                        ? (visibleRows().length - virtualRange().end) * mergedConfig().rowHeight
                        : 0
                    "
                  >
                    <td [attr.colspan]="sidebarColumns().length" style="padding:0; border:none; height: inherit;"></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="k-splitbar" (pointerdown)="onSplitBarDown($event)">
          <span class="k-splitbar-icon">&#8942;</span>
        </div>

        <div class="k-gantt-timeline">
          <div class="k-timeline-header" [style.height.px]="mergedConfig().headerHeight">
            <div class="k-timeline-header-wrap" [style.width.px]="totalWidth()" [style.margin-left.px]="-scrollLeft()">
              <div class="k-header-row k-header-primary">
                @for (group of primaryHeaderGroups(); track group.label + group.x) {
                  <div class="k-header-group-cell" [style.left.px]="group.x" [style.width.px]="group.width">
                    {{ group.label }}
                  </div>
                }
              </div>
              <div class="k-header-row k-header-secondary">
                @for (col of headerColumns(); track col.x) {
                  <div
                    class="k-header-tick-cell"
                    [style.left.px]="col.x"
                    [style.width.px]="col.width"
                    [class.k-weekend]="col.isWeekend"
                    [class.k-today-header]="col.isToday"
                  >
                    {{ col.label }}
                  </div>
                }
              </div>
            </div>
          </div>

          <div
            class="k-timeline-content"
            #timelineContent
            (scroll)="onTimelineScroll()"
            [class.k-zoom-mode-cursor]="isAreaZoomMode()"
            [class.k-zoom-dragging]="isDraggingZoom()"
            (pointerdown)="onTimelinePointerDown($event)"
          >
            <div class="k-timeline-canvas" [style.width.px]="totalWidth()" [style.height.px]="totalHeight()">
              <div class="k-gantt-rows">
                @for (row of renderedRows(); track row.task.id; let i = $index) {
                  @let actualIdx = mergedConfig().virtualScrollEnabled ? virtualRange().start + i : i;
                  <div
                    class="k-gantt-row"
                    [class.k-group-row]="row.isGroupHeader"
                    [style.top.px]="actualIdx * mergedConfig().rowHeight"
                    [style.height.px]="mergedConfig().rowHeight"
                    [class.k-alt]="mergedConfig().enableAlternateRowColor && actualIdx % 2 === 1 && !row.isGroupHeader"
                    [class.k-hover]="hoveredTaskId() === row.task.id"
                    [class.k-selected]="isTaskSelected(row.task.id)"
                    (mouseenter)="hoveredTaskId.set(row.task.id)"
                    (mouseleave)="hoveredTaskId.set(null)"
                    (dragover)="mergedConfig().tableDraggable ? onTableDragOver($event, row) : null"
                    (drop)="mergedConfig().tableDraggable ? onTableDrop($event, row) : null"
                  ></div>
                }
              </div>

              @if (mergedConfig().showGrid) {
                <div class="k-gantt-columns">
                  @for (col of headerColumns(); track col.x; let colIndex = $index) {
                    <div
                      class="k-gantt-column"
                      [style.left.px]="col.x"
                      [style.width.px]="col.width"
                      [style.height.px]="totalHeight()"
                      [class.k-weekend-col]="col.isWeekend"
                      [class.k-alt-col]="mergedConfig().enableAlternateColumnColor && colIndex % 2 === 1"
                    ></div>
                  }
                </div>
              }

              @if (mergedConfig().showTodayMarker && todayX() !== null) {
                <div class="k-today-marker" [style.left.px]="todayX()" [style.height.px]="totalHeight()">
                  <div class="k-today-indicator"></div>
                </div>
              }

              @if (mergedConfig().showBaseline && baselineItems().length > 0) {
                <div class="k-gantt-baselines">
                  @for (bl of baselineBars(); track bl.id) {
                    <div
                      class="k-baseline-bar"
                      [style.top.px]="bl.top"
                      [style.left.px]="bl.left"
                      [style.width.px]="bl.width"
                      [style.height.px]="mergedConfig().barHeight"
                    ></div>
                  }
                </div>
              }

              <div class="k-gantt-tasks">
                @for (bar of taskBars(); track bar.task.id) {
                  <div
                    class="k-task-wrap"
                    [style.top.px]="bar.top"
                    [style.height.px]="mergedConfig().rowHeight"
                    [class]="bar.task.cssClass || ''"
                  >
                    @if (bar.isGroupHeader) {
                    } @else if (bar.task.isMilestone) {
                      <div
                        class="k-milestone"
                        [style.left.px]="bar.left - 8"
                        [class.k-focused]="keyboardService.focusedTaskId() === bar.task.id"
                        [class.k-selected]="isTaskSelected(bar.task.id)"
                        [class.k-critical-task]="criticalPathInfo().criticalTaskIds.has(bar.task.id)"
                        (mouseenter)="hoveredTaskId.set(bar.primaryTaskId); showTooltip(bar.task, $event)"
                        (mousemove)="updateTooltipPosition($event)"
                        (mouseleave)="hoveredTaskId.set(null); hideTooltip()"
                        (click)="onTaskBarClick(bar.task, $event)"
                        (keydown.enter)="onTaskBarKeydown(bar.task, $event)"
                        (dblclick)="onTaskBarDblClick(bar.task, $event)"
                        tabindex="0"
                        role="button"
                        [attr.aria-label]="'Milestone: ' + bar.task.name"
                      >
                        <div class="k-milestone-diamond" [style.background]="bar.task.color || '#e74c3c'"></div>
                      </div>
                    } @else if (bar.task.type === 'range') {
                      <div
                        class="k-task k-task-range"
                        [style.left.px]="bar.left"
                        [style.width.px]="bar.width"
                        [style.background]="bar.task.color || '#ff9f73'"
                        [class.k-selected]="isTaskSelected(bar.task.id)"
                        [class.k-critical-task]="criticalPathInfo().criticalTaskIds.has(bar.task.id)"
                        (mouseenter)="hoveredTaskId.set(bar.primaryTaskId); showTooltip(bar.task, $event)"
                        (mousemove)="updateTooltipPosition($event)"
                        (mouseleave)="hoveredTaskId.set(null); hideTooltip()"
                        (click)="onTaskBarClick(bar.task, $event)"
                        (keydown.enter)="onTaskBarKeydown(bar.task, $event)"
                        tabindex="0"
                        role="button"
                        [attr.aria-label]="bar.task.name"
                      >
                        <span class="k-task-text">{{ bar.task.name }}</span>
                        @if (mergedConfig().linkable && bar.task.linkable !== false) {
                          <div
                            class="k-link-connector k-link-start"
                            (pointerdown)="onLinkDragStart($event, bar.task, 'start')"
                          ></div>
                          <div
                            class="k-link-connector k-link-end"
                            (pointerdown)="onLinkDragStart($event, bar.task, 'end')"
                          ></div>
                        }
                      </div>
                    } @else if (bar.isSummary) {
                      <div
                        class="k-task-summary"
                        [style.left.px]="bar.left"
                        [style.width.px]="bar.width"
                        [class.k-selected]="isTaskSelected(bar.task.id)"
                        [class.k-critical-task]="criticalPathInfo().criticalTaskIds.has(bar.task.id)"
                        (mouseenter)="hoveredTaskId.set(bar.primaryTaskId); showTooltip(bar.task, $event)"
                        (mousemove)="updateTooltipPosition($event)"
                        (mouseleave)="hoveredTaskId.set(null); hideTooltip()"
                        (click)="onTaskBarClick(bar.task, $event)"
                        (keydown.enter)="onTaskBarKeydown(bar.task, $event)"
                        role="button"
                        tabindex="0"
                      >
                        <div class="k-summary-bar">
                          <div class="k-summary-progress" [style.width.%]="bar.task.progress"></div>
                        </div>
                        <div class="k-summary-left-cap"></div>
                        <div class="k-summary-right-cap"></div>
                      </div>
                    } @else if (bar.task.subtasks && bar.task.subtasks.length > 0) {
                      <div
                        class="k-task k-task-with-subtasks"
                        [style.left.px]="bar.left"
                        [style.width.px]="bar.width"
                        [style.background]="bar.task.color || '#e9ecef'"
                        [class.k-selected]="isTaskSelected(bar.task.id)"
                        [class.k-critical-task]="criticalPathInfo().criticalTaskIds.has(bar.task.id)"
                        (mouseenter)="hoveredTaskId.set(bar.primaryTaskId)"
                        (mouseleave)="hoveredTaskId.set(null); hideTooltip()"
                        (pointerdown)="onBarPointerDown($event, bar.task, 'move')"
                        (click)="onTaskBarClick(bar.task, $event)"
                        (keydown.enter)="onTaskBarKeydown(bar.task, $event)"
                        tabindex="0"
                        role="img"
                        [attr.aria-label]="bar.task.name + ' with ' + bar.task.subtasks.length + ' subtasks'"
                      >
                        @for (sub of getSubtaskBars(bar); track sub.subtask.id) {
                          <div
                            class="k-subtask-segment"
                            [class]="sub.subtask.cssClass || ''"
                            [style.left.px]="sub.left"
                            [style.width.px]="sub.width"
                            [style.background]="sub.subtask.color"
                            [title]="sub.subtask.name"
                            (mouseenter)="showSubtaskTooltip(bar.task, sub.subtask, $event); $event.stopPropagation()"
                            (mousemove)="updateTooltipPosition($event)"
                            (mouseleave)="hideTooltip()"
                          >
                            @if (sub.width > 40) {
                              <span class="k-subtask-text">{{ sub.subtask.name }}</span>
                            }
                            @if (sub.subtask.progress !== null && sub.subtask.progress !== undefined) {
                              <div class="k-subtask-progress" [style.width.%]="sub.subtask.progress"></div>
                            }
                          </div>
                        }
                        @if (bar.task.draggable !== false) {
                          <div
                            class="k-resize-handle k-resize-w"
                            (pointerdown)="onBarPointerDown($event, bar.task, 'resize-left')"
                          ></div>
                          <div
                            class="k-resize-handle k-resize-e"
                            (pointerdown)="onBarPointerDown($event, bar.task, 'resize-right')"
                          ></div>
                        }
                        @if (mergedConfig().linkable && bar.task.linkable !== false) {
                          <div
                            class="k-link-connector k-link-start"
                            (pointerdown)="onLinkDragStart($event, bar.task, 'start')"
                          ></div>
                          <div
                            class="k-link-connector k-link-end"
                            (pointerdown)="onLinkDragStart($event, bar.task, 'end')"
                          ></div>
                        }
                      </div>
                    } @else {
                      <div
                        class="k-task"
                        [style.left.px]="bar.left"
                        [style.width.px]="bar.width"
                        [style.background]="bar.task.color || 'var(--k-primary, #4a90d9)'"
                        [class.k-focused]="keyboardService.focusedTaskId() === bar.task.id"
                        [class.k-selected]="isTaskSelected(bar.task.id)"
                        [class.k-critical-task]="criticalPathInfo().criticalTaskIds.has(bar.task.id)"
                        (mouseenter)="hoveredTaskId.set(bar.primaryTaskId); showTooltip(bar.task, $event)"
                        (mousemove)="updateTooltipPosition($event)"
                        (mouseleave)="hoveredTaskId.set(null); hideTooltip()"
                        (pointerdown)="onBarPointerDown($event, bar.task, 'move')"
                        (click)="onTaskBarClick(bar.task, $event)"
                        (keydown.enter)="onTaskBarKeydown(bar.task, $event)"
                        (dblclick)="onTaskBarDblClick(bar.task, $event)"
                        (contextmenu)="onTaskContextMenu(bar.task, $event)"
                        tabindex="0"
                        role="img"
                        [attr.aria-label]="bar.task.name + ' - ' + bar.task.progress + '% complete'"
                      >
                        <div class="k-task-progress" [style.width.%]="bar.task.progress">
                          <div class="k-task-progress-inner"></div>
                        </div>
                        @if (bar.segmentRects.length > 0) {
                          <div class="k-segments-overlay" aria-hidden="true">
                            @for (seg of bar.segmentRects; track seg.id) {
                              <span
                                class="k-task-segment"
                                [style.left.px]="seg.left"
                                [style.width.px]="seg.width"
                                [style.background]="seg.color"
                              ></span>
                            }
                          </div>
                        }
                        <span class="k-task-text">{{ bar.task.name }}</span>
                        @if (mergedConfig().showAssignees !== false && bar.task.assignees?.length) {
                          <span class="k-bar-assignees" aria-hidden="true">
                            @for (a of bar.task.assignees!; track a.id) {
                              <span
                                class="k-bar-avatar"
                                [style.background]="a.color || '#4f46e5'"
                                [title]="a.name + ' (' + (a.allocation ?? 100) + '%)'"
                                >{{ getAssigneeInitials(a.name) }}</span
                              >
                            }
                          </span>
                        }
                        @if (bar.task.draggable !== false) {
                          <div
                            class="k-resize-handle k-resize-w"
                            (pointerdown)="onBarPointerDown($event, bar.task, 'resize-left')"
                          ></div>
                          <div
                            class="k-resize-handle k-resize-e"
                            (pointerdown)="onBarPointerDown($event, bar.task, 'resize-right')"
                          ></div>
                        }
                        @if (mergedConfig().linkable && bar.task.linkable !== false) {
                          <div
                            class="k-link-connector k-link-start"
                            (pointerdown)="onLinkDragStart($event, bar.task, 'start')"
                          ></div>
                          <div
                            class="k-link-connector k-link-end"
                            (pointerdown)="onLinkDragStart($event, bar.task, 'end')"
                          ></div>
                        }
                      </div>
                    }
                    @if (bar.slackWidth > 0) {
                      <div
                        class="k-task-slack-trail"
                        [style.left.px]="bar.left + bar.width"
                        [style.width.px]="bar.slackWidth"
                      ></div>
                    }
                    @if (mergedConfig().showDeadlines !== false && bar.deadlineX !== null) {
                      <div
                        class="k-deadline-flag"
                        [class.k-overdue]="bar.isPastDeadline"
                        [style.left.px]="bar.deadlineX"
                        [title]="'Deadline: ' + formatDateFull(bar.task.deadline!)"
                        aria-hidden="true"
                      >
                        ⚑
                      </div>
                    }
                  </div>
                }
              </div>

              <svg class="k-gantt-dependencies" [attr.width]="totalWidth()" [attr.height]="totalHeight()">
                <defs>
                  @if (mergedConfig().linkOptions.showArrow !== false) {
                    <marker
                      id="k-arrowhead-default"
                      markerWidth="10"
                      markerHeight="7"
                      refX="10"
                      refY="3.5"
                      orient="auto"
                    >
                      <polygon points="0 0, 10 3.5, 0 7" fill="#a0aec0" />
                    </marker>
                    <marker
                      id="k-arrowhead-critical"
                      markerWidth="10"
                      markerHeight="7"
                      refX="10"
                      refY="3.5"
                      orient="auto"
                    >
                      <polygon points="0 0, 10 3.5, 0 7" fill="var(--k-danger, #ff6358)" />
                    </marker>
                  }
                </defs>
                @for (dep of dependencyPaths(); track dep.key) {
                  <path
                    class="k-dep-line"
                    [attr.d]="dep.path"
                    [attr.stroke]="dep.color"
                    [attr.marker-end]="
                      mergedConfig().linkOptions.showArrow !== false
                        ? dep.isCritical
                          ? 'url(#k-arrowhead-critical)'
                          : 'url(#k-arrowhead-default)'
                        : null
                    "
                    [class]="dep.dependency.cssClass || ''"
                    [class.k-critical-dep]="dep.isCritical"
                    (click)="onDependencyClick(dep.dependency, $event)"
                  />
                }
                @if (linkDragLine()) {
                  <line
                    class="k-link-drag-line"
                    [attr.x1]="linkDragLine()!.x1"
                    [attr.y1]="linkDragLine()!.y1"
                    [attr.x2]="linkDragLine()!.x2"
                    [attr.y2]="linkDragLine()!.y2"
                    stroke="#ff6358"
                    stroke-width="2"
                    stroke-dasharray="4 3"
                  />
                }
              </svg>
              @if (isDraggingZoom() && zoomDragStart() && zoomDragCurrent() && zoomOverlayWidth() > 5) {
                <div
                  class="k-gantt-zoom-overlay"
                  [style.left.px]="zoomOverlayLeft()"
                  [style.width.px]="zoomOverlayWidth()"
                  [style.height.px]="totalHeight()"
                >
                  <div class="k-zoom-overlay-badge">{{ zoomOverlayDateRangeText() }}</div>
                </div>
              }
            </div>
          </div>
        </div>
      </div>

      @if (effectiveShowResources()) {
        <ngx-gantt-resource-panel
          [resources]="resourceSummaries()"
          [dark]="mergedConfig().styleOptions.defaultTheme === 'dark'"
        />
      }

      @if (showLoading()) {
        <div class="k-loading-overlay">
          <div class="k-loading-spinner">
            <div class="k-spinner-circle"></div>
            <span class="k-loading-text">{{ i18n().common.loading }}</span>
          </div>
        </div>
      }
    </div>

    <ngx-gantt-context-menu
      [menu]="contextMenu()"
      [dark]="mergedConfig().styleOptions.defaultTheme === 'dark'"
      (action)="onContextMenuAction($event)"
      (closed)="contextMenu.set(null)"
    />

    <ngx-gantt-task-editor
      [task]="editorTask()"
      [isNew]="editorIsNew()"
      [dark]="mergedConfig().styleOptions.defaultTheme === 'dark'"
      (saved)="onTaskEditorSave($event)"
      (deleted)="deleteTask($event)"
      (cancelled)="editorTask.set(null)"
    />

    <ngx-gantt-tooltip
      [task]="tooltipTask()"
      [subtask]="tooltipSubtask()"
      [x]="tooltipX()"
      [y]="tooltipY()"
      [rowTasks]="rowTooltipData()?.allTasks ?? null"
      [rowX]="rowTooltipX()"
      [rowY]="rowTooltipY()"
      [showCriticalPath]="showCriticalPath()"
      [dark]="mergedConfig().styleOptions.defaultTheme === 'dark'"
      [tooltipTemplate]="tooltipTemplate()"
      [formatDateFn]="formatDateBound"
      [isCriticalFn]="isTaskCriticalBound"
      [slackDaysFn]="getTaskSlackDaysBound"
    />
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100%;
        min-height: var(--ngx-gantt-min-height, 420px);
        position: relative;
      }
      .k-gantt {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-height: inherit;
        width: 100%;
        background: var(--ngx-gantt-bg, #ffffff);
        border: 1px solid var(--ngx-gantt-border, #dee2e6);
        border-radius: 4px;
        font-family: var(
          --ngx-gantt-font,
          -apple-system,
          BlinkMacSystemFont,
          'Segoe UI',
          Roboto,
          Helvetica,
          Arial,
          sans-serif
        );
        font-size: var(--ngx-gantt-font-size, 13px);
        color: var(--ngx-gantt-text, #212529);
        overflow: hidden;
        position: relative;
      }
      .k-gantt-body {
        display: flex;
        flex: 1;
        min-height: 0;
        overflow: hidden;
      }
      .k-gantt-treelist {
        display: flex;
        flex-direction: column;
        flex-shrink: 0;
        border-right: 1px solid var(--ngx-gantt-border, #dee2e6);
        overflow: hidden;
        background: var(--ngx-gantt-bg, #ffffff);
      }
      .k-treelist-header {
        flex-shrink: 0;
        background: var(--ngx-gantt-header-bg, #f1f3f5);
        border-bottom: 1px solid var(--ngx-gantt-border, #dee2e6);
        overflow: hidden;
        display: flex;
        align-items: flex-end;
      }
      .k-treelist-header-table,
      .k-treelist-table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
      }
      .k-header-cell {
        padding: 8px;
        text-align: left;
        font-size: 12px;
        font-weight: 600;
        color: var(--ngx-gantt-header-text, #495057);
        border-right: 1px solid var(--ngx-gantt-border, #dee2e6);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .k-header-cell:last-child {
        border-right: none;
        text-align: center;
      }
      .k-treelist-content {
        flex: 1;
        overflow: hidden;
      }
      .k-treelist-row {
        cursor: default;
        border-bottom: 1px solid var(--ngx-gantt-grid-line, #ebedf0);
      }
      .k-treelist-row.k-alt {
        background: var(--ngx-gantt-alt-bg, #f8f9fa);
      }
      .k-treelist-row.k-hover {
        background: var(--ngx-gantt-hover-bg, #e8f0fe) !important;
      }
      .k-treelist-row.k-selected {
        background: var(--ngx-gantt-selected-bg, #d0e1f9) !important;
      }
      .k-treelist-cell {
        padding: 0 8px;
        height: 100%;
        vertical-align: middle;
        border-right: 1px solid var(--ngx-gantt-grid-line, #ebedf0);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .k-treelist-cell:last-child {
        border-right: none;
      }
      .k-group-header-row {
        background: var(--ngx-gantt-header-bg, #f1f3f5) !important;
        font-weight: 600;
      }
      .k-group-cell {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .k-group-title {
        font-size: 13px;
        font-weight: 700;
      }
      .k-group-row {
        background: var(--ngx-gantt-header-bg, #f1f3f5) !important;
      }
      .k-name-cell-inner {
        display: flex;
        align-items: center;
        min-width: 0;
        width: 100%;
        height: 100%;
      }
      .k-wbs-cell {
        text-align: center;
        font-size: 11px;
        font-weight: 600;
        color: var(--ngx-gantt-text-muted, #64748b);
        font-variant-numeric: tabular-nums;
      }
      .k-indent {
        display: inline-block;
        flex-shrink: 0;
      }
      .k-name-wrapper {
        display: flex;
        flex-direction: column;
        min-width: 0;
        justify-content: center;
        gap: 2px;
        overflow: hidden;
      }
      .k-extra-tasks-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 3px;
      }
      .k-extra-task-chip {
        display: inline-flex;
        align-items: center;
        padding: 0 5px;
        height: 14px;
        border-radius: 7px;
        font-size: 10px;
        color: #fff;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 110px;
        opacity: 0.9;
        font-weight: 500;
      }
      .k-multi-pct {
        cursor: help;
      }
      .k-drag-handle {
        cursor: grab;
        color: var(--ngx-gantt-text-secondary, #6c757d);
        font-size: 12px;
        padding: 0 4px;
        flex-shrink: 0;
        opacity: 0.5;
        user-select: none;
      }
      .k-drag-handle:hover {
        opacity: 1;
      }
      .k-collapse-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 20px;
        height: 20px;
        flex-shrink: 0;
        background: none;
        border: none;
        cursor: pointer;
        padding: 0;
        color: var(--ngx-gantt-text-secondary, #6c757d);
        border-radius: 3px;
      }
      .k-collapse-btn:hover {
        background: var(--ngx-gantt-border, #dee2e6);
      }
      .k-icon {
        font-size: 8px;
        transition: transform 0.15s ease;
        display: inline-block;
      }
      .k-icon.k-collapsed {
        transform: rotate(-90deg);
      }
      .k-collapse-spacer {
        display: inline-block;
        width: 20px;
        flex-shrink: 0;
      }
      .k-milestone-icon {
        color: var(--ngx-gantt-milestone-color, #e74c3c);
        margin-right: 4px;
        font-size: 10px;
        flex-shrink: 0;
      }
      .k-task-name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .k-summary-name {
        font-weight: 600;
      }
      .k-date-cell {
        font-size: 11px;
        color: var(--ngx-gantt-text-secondary, #6c757d);
        text-align: center;
      }
      .k-pct-cell {
        font-size: 11px;
        text-align: center;
        font-weight: 500;
      }
      .k-splitbar {
        width: 7px;
        flex-shrink: 0;
        background: var(--ngx-gantt-header-bg, #f1f3f5);
        border-left: 1px solid var(--ngx-gantt-border, #dee2e6);
        border-right: 1px solid var(--ngx-gantt-border, #dee2e6);
        cursor: col-resize;
        display: flex;
        align-items: center;
        justify-content: center;
        user-select: none;
        z-index: 2;
      }
      .k-splitbar:hover {
        background: var(--ngx-gantt-border, #dee2e6);
      }
      .k-splitbar-icon {
        color: var(--ngx-gantt-text-secondary, #6c757d);
        font-size: 14px;
        line-height: 1;
      }
      .k-gantt-timeline {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .k-timeline-header {
        flex-shrink: 0;
        overflow: hidden;
        background: var(--ngx-gantt-header-bg, #f1f3f5);
        border-bottom: 1px solid var(--ngx-gantt-border, #dee2e6);
      }
      .k-timeline-header-wrap {
        position: relative;
        display: flex;
        flex-direction: column;
        height: 100%;
      }
      .k-header-row {
        position: relative;
        flex: 1;
      }
      .k-header-primary {
        border-bottom: 1px solid var(--ngx-gantt-border, #dee2e6);
      }
      .k-header-group-cell {
        position: absolute;
        top: 0;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 600;
        color: var(--ngx-gantt-header-text, #495057);
        border-right: 1px solid var(--ngx-gantt-border, #dee2e6);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        padding: 0 4px;
        box-sizing: border-box;
      }
      .k-header-tick-cell {
        position: absolute;
        top: 0;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        color: var(--ngx-gantt-text-secondary, #6c757d);
        border-right: 1px solid var(--ngx-gantt-grid-line, #ebedf0);
        white-space: nowrap;
        box-sizing: border-box;
      }
      .k-header-tick-cell.k-weekend {
        background: var(--ngx-gantt-weekend-bg, rgba(0, 0, 0, 0.02));
        color: #adb5bd;
      }
      .k-header-tick-cell.k-today-header {
        color: var(--k-danger, #ff6358);
        font-weight: 700;
      }
      .k-timeline-content {
        flex: 1;
        overflow: auto;
      }
      .k-timeline-canvas {
        position: relative;
        overflow: hidden;
      }
      .k-gantt-rows {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
      }
      .k-gantt-row {
        position: absolute;
        left: 0;
        right: 0;
        border-bottom: 1px solid var(--ngx-gantt-grid-line, #ebedf0);
      }
      .k-gantt-row.k-alt {
        background: var(--ngx-gantt-alt-bg, #f8f9fa);
      }
      .k-gantt-row.k-hover {
        background: var(--ngx-gantt-hover-bg, #e8f0fe) !important;
      }
      .k-gantt-row.k-selected {
        background: var(--ngx-gantt-selected-bg, #d0e1f9) !important;
      }
      .k-gantt-columns {
        position: absolute;
        top: 0;
        left: 0;
      }
      .k-gantt-column {
        position: absolute;
        top: 0;
        border-right: 1px solid var(--ngx-gantt-grid-line, #ebedf0);
        box-sizing: border-box;
      }
      .k-gantt-column.k-weekend-col {
        background: var(--ngx-gantt-weekend-bg, rgba(0, 0, 0, 0.02));
      }
      .k-gantt-column.k-alt-col {
        background: var(--ngx-gantt-alt-col-bg, rgba(0, 0, 0, 0.03));
      }
      .k-today-marker {
        position: absolute;
        top: 0;
        width: 2px;
        background: var(--k-danger, #ff6358);
        z-index: 3;
        pointer-events: none;
      }
      .k-today-indicator {
        position: absolute;
        top: -1px;
        left: -5px;
        width: 0;
        height: 0;
        border-left: 6px solid transparent;
        border-right: 6px solid transparent;
        border-top: 8px solid var(--k-danger, #ff6358);
      }
      .k-gantt-baselines {
        position: absolute;
        top: 0;
        left: 0;
        z-index: 1;
      }
      .k-baseline-bar {
        position: absolute;
        background: rgba(0, 0, 0, 0.08);
        border: 1px dashed rgba(0, 0, 0, 0.15);
        border-radius: 3px;
        pointer-events: none;
      }
      .k-gantt-tasks {
        position: absolute;
        top: 0;
        left: 0;
        z-index: 2;
      }
      .k-task-wrap {
        position: absolute;
        left: 0;
        right: 0;
        display: flex;
        align-items: center;
        pointer-events: none;
      }
      .k-task {
        position: absolute;
        height: var(--ngx-gantt-bar-height, 24px);
        border-radius: 4px;
        cursor: grab;
        pointer-events: all;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        box-shadow:
          0 1px 3px rgba(0, 0, 0, 0.12),
          0 1px 2px rgba(0, 0, 0, 0.06);
        transition: box-shadow 0.15s ease;
        user-select: none;
      }
      .k-task:hover {
        box-shadow:
          0 3px 8px rgba(0, 0, 0, 0.18),
          0 1px 3px rgba(0, 0, 0, 0.1);
      }
      .k-task:active {
        cursor: grabbing;
      }
      .k-task.k-focused {
        outline: 2px solid var(--k-primary, #4a90d9);
        outline-offset: 2px;
      }
      .k-task.k-selected {
        outline: 2px solid var(--k-primary, #4a90d9);
        outline-offset: 1px;
      }
      .k-task-range {
        height: 8px !important;
        border-radius: 4px;
        cursor: pointer;
        opacity: 0.8;
      }
      .k-task-range .k-task-text {
        font-size: 10px;
      }
      .k-task-progress {
        position: absolute;
        top: 0;
        left: 0;
        height: 100%;
        overflow: hidden;
        border-radius: 4px 0 0 4px;
      }
      .k-task-progress-inner {
        width: 10000px;
        height: 100%;
        background: var(--ngx-gantt-bar-progress-bg, rgba(0, 0, 0, 0.15));
      }
      .k-task-text {
        position: relative;
        z-index: 1;
        padding: 0 8px;
        color: var(--ngx-gantt-bar-text, #ffffff);
        font-size: 12px;
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        text-shadow: 0 1px 1px rgba(0, 0, 0, 0.15);
      }
      .k-resize-handle {
        position: absolute;
        top: 0;
        width: 6px;
        height: 100%;
        cursor: col-resize;
        pointer-events: all;
        z-index: 2;
      }
      .k-resize-w {
        left: 0;
      }
      .k-resize-e {
        right: 0;
      }
      .k-resize-handle:hover {
        background: rgba(255, 255, 255, 0.25);
      }
      .k-link-connector {
        position: absolute;
        top: 50%;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: var(--k-danger, #ff6358);
        transform: translateY(-50%);
        cursor: crosshair;
        pointer-events: all;
        opacity: 0;
        transition: opacity 0.15s ease;
        z-index: 5;
      }
      .k-task:hover .k-link-connector {
        opacity: 1;
      }
      .k-link-start {
        left: -5px;
      }
      .k-link-end {
        right: -5px;
      }
      .k-link-drag-line {
        pointer-events: none;
      }
      .k-task-with-subtasks {
        overflow: hidden;
        box-shadow: none;
      }
      .k-task-with-subtasks:hover {
        box-shadow: none;
      }
      .k-task-with-subtasks.k-dragging {
        background: rgba(0, 0, 0, 0.06) !important;
        border: 1px dashed rgba(0, 0, 0, 0.2);
        border-radius: 4px;
      }
      .k-subtask-segment {
        position: absolute;
        top: 0;
        height: 100%;
        border-radius: 4px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
        transition:
          box-shadow 0.15s ease,
          transform 0.1s ease;
        cursor: pointer;
        pointer-events: all;
        min-width: 4px;
      }
      .k-subtask-segment:hover {
        box-shadow: 0 3px 8px rgba(0, 0, 0, 0.22);
        transform: scaleY(1.08);
        z-index: 1;
      }
      .k-subtask-segment.transit-arrow {
        height: 40%;
        top: 30%;
        border-radius: 2px;
        box-shadow: none;
      }
      .k-subtask-text {
        position: relative;
        z-index: 1;
        padding: 0 6px;
        color: #fff;
        font-size: 11px;
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        text-shadow: 0 1px 1px rgba(0, 0, 0, 0.2);
      }
      .k-subtask-progress {
        position: absolute;
        top: 0;
        left: 0;
        height: 100%;
        background: rgba(0, 0, 0, 0.15);
        border-radius: 4px 0 0 4px;
        pointer-events: none;
      }
      .k-task-summary {
        position: absolute;
        height: 10px;
        pointer-events: all;
        cursor: pointer;
        display: flex;
        align-items: flex-end;
      }
      .k-task-summary.k-selected {
        outline: 2px solid var(--k-primary, #4a90d9);
        outline-offset: 3px;
        border-radius: 2px;
      }
      .k-summary-bar {
        position: relative;
        width: 100%;
        height: 6px;
        background: var(--ngx-gantt-summary-color, #495057);
      }
      .k-summary-progress {
        height: 100%;
        background: #343a40;
      }
      .k-summary-left-cap,
      .k-summary-right-cap {
        position: absolute;
        bottom: 0;
        width: 0;
        height: 0;
        border-left: 5px solid transparent;
        border-right: 5px solid transparent;
        border-top: 6px solid var(--ngx-gantt-summary-color, #495057);
      }
      .k-summary-left-cap {
        left: -1px;
      }
      .k-summary-right-cap {
        right: -1px;
      }
      .k-milestone {
        position: absolute;
        pointer-events: all;
        cursor: pointer;
      }
      .k-milestone.k-selected {
        outline: 2px solid var(--k-primary, #4a90d9);
        outline-offset: 4px;
        border-radius: 2px;
      }
      .k-milestone-diamond {
        width: 16px;
        height: 16px;
        background: var(--ngx-gantt-milestone-color, #e74c3c);
        transform: rotate(45deg);
        border-radius: 2px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
      }
      .k-gantt-dependencies {
        position: absolute;
        top: 0;
        left: 0;
        z-index: 1;
        pointer-events: none;
      }
      .k-dep-line {
        fill: none;
        stroke: var(--k-dependency-line, #a0aec0);
        stroke-width: 1.5;
        pointer-events: stroke;
        cursor: pointer;
      }
      .k-dep-line:hover {
        stroke-width: 3;
      }
      .k-loading-overlay {
        position: absolute;
        inset: 0;
        background: rgba(255, 255, 255, 0.7);
        z-index: 100;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .k-loading-spinner {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }
      @keyframes k-spin {
        to {
          transform: rotate(360deg);
        }
      }
      .k-spinner-circle {
        width: 32px;
        height: 32px;
        border: 3px solid var(--ngx-gantt-border, #dee2e6);
        border-top-color: var(--k-primary, #4a90d9);
        border-radius: 50%;
        animation: k-spin 0.8s linear infinite;
      }
      .k-loading-text {
        font-size: 12px;
        color: var(--ngx-gantt-text-secondary, #6c757d);
      }
      .k-gantt.k-no-grid .k-header-cell,
      .k-gantt.k-no-grid .k-treelist-cell,
      .k-gantt.k-no-grid .k-treelist-row,
      .k-gantt.k-no-grid .k-header-group-cell,
      .k-gantt.k-no-grid .k-header-tick-cell,
      .k-gantt.k-no-grid .k-gantt-row,
      .k-gantt.k-no-grid .k-gantt-column {
        border: none !important;
      }
      .k-gantt-zoom-overlay {
        position: absolute;
        top: 0;
        background: rgba(37, 99, 235, 0.15);
        border-left: 3px solid var(--k-primary, #3b82f6);
        border-right: 3px solid var(--k-primary, #3b82f6);
        z-index: 10;
        pointer-events: none;
        backdrop-filter: blur(3px);
        -webkit-backdrop-filter: blur(3px);
        box-sizing: border-box;
      }
      .k-zoom-overlay-badge {
        position: absolute;
        top: 8px;
        left: 50%;
        transform: translateX(-50%);
        background: #1e293b;
        color: #fff;
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 11px;
        font-weight: 600;
        white-space: nowrap;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
        border: 1px solid rgba(255, 255, 255, 0.1);
      }
      .k-timeline-content.k-zoom-dragging * {
        pointer-events: none !important;
      }
      .k-timeline-content.k-zoom-mode-cursor {
        cursor: crosshair !important;
      }
      .k-timeline-content.k-zoom-mode-cursor .k-task,
      .k-timeline-content.k-zoom-mode-cursor .k-milestone,
      .k-timeline-content.k-zoom-mode-cursor .k-task-summary {
        cursor: crosshair !important;
        pointer-events: none !important;
      }

      /* Dark Mode variables override */
      :host-context(.dark-theme) .k-gantt,
      .k-gantt-dark,
      .k-gantt.k-gantt-dark {
        --ngx-gantt-bg: #1e1e24;
        --ngx-gantt-text: #e5e7eb;
        --ngx-gantt-border: #374151;
        --ngx-gantt-header-bg: #111827;
        --ngx-gantt-header-text: #9ca3af;
        --ngx-gantt-grid-line: #2d3748;
        --ngx-gantt-alt-bg: #1f2937;
        --ngx-gantt-hover-bg: rgba(37, 99, 235, 0.2);
        --ngx-gantt-selected-bg: rgba(37, 99, 235, 0.4);
        --ngx-gantt-weekend-bg: rgba(255, 255, 255, 0.02);
        --ngx-gantt-alt-col-bg: rgba(255, 255, 255, 0.03);
        --ngx-gantt-tooltip-bg: #111827;
        --ngx-gantt-tooltip-text: #f3f4f6;
        --ngx-gantt-tooltip-label: rgba(243, 244, 246, 0.65);
      }

      /* Additional dark mode adjustments for inner button borders and headers */
      :host-context(.dark-theme) .k-splitbar,
      .k-gantt-dark .k-splitbar {
        background: #111827;
        border-color: #374151;
      }
      :host-context(.dark-theme) .k-collapse-btn:hover,
      .k-gantt-dark .k-collapse-btn:hover {
        background: #374151;
      }

      /* Critical Path Highlighting */
      .k-task.k-critical-task {
        border: 1.5px solid var(--k-danger, #ff6358) !important;
        box-shadow:
          0 0 8px rgba(255, 99, 88, 0.4),
          0 1px 3px rgba(0, 0, 0, 0.12) !important;
      }
      .k-milestone.k-critical-task .k-milestone-diamond {
        background: var(--k-danger, #ff6358) !important;
        border: 1.5px solid var(--k-danger, #ff6358) !important;
        box-shadow: 0 0 8px rgba(255, 99, 88, 0.5) !important;
      }
      .k-task-summary.k-critical-task .k-summary-bar {
        background: var(--k-danger, #ff6358) !important;
      }
      .k-task-summary.k-critical-task .k-summary-left-cap,
      .k-task-summary.k-critical-task .k-summary-right-cap {
        border-top-color: var(--k-danger, #ff6358) !important;
      }
      .k-dep-line.k-critical-dep {
        stroke: var(--k-danger, #ff6358) !important;
        stroke-width: 2.5 !important;
        filter: drop-shadow(0 0 2px rgba(255, 99, 88, 0.6));
      }
      .k-dep-line.k-critical-dep:hover {
        stroke-width: 4 !important;
      }

      /* Slack Float Trail */
      .k-task-slack-trail {
        position: absolute;
        top: 50%;
        height: 2px;
        border-top: 2px dashed var(--k-warning, #f59e0b);
        transform: translateY(-50%);
        pointer-events: none;
        z-index: 1;
        opacity: 0.75;
      }
      .k-task-slack-trail::after {
        content: '';
        position: absolute;
        right: 0;
        top: -4px;
        width: 2px;
        height: 8px;
        background: var(--k-warning, #f59e0b);
        border-radius: 1px;
      }
      .k-sortable {
        cursor: pointer;
        user-select: none;
      }
      .k-sort-ind {
        margin-left: 4px;
        font-size: 9px;
      }
      .k-inline-edit-input {
        width: 100%;
        height: 24px;
        padding: 0 6px;
        border: 1px solid var(--k-primary, #4a90d9);
        border-radius: 4px;
        font-size: 12px;
        background: #fff;
        color: #0f172a;
      }
      .k-segments-overlay {
        position: absolute;
        inset: 0;
        pointer-events: none;
      }
      .k-task-segment {
        position: absolute;
        top: 0;
        bottom: 0;
        border-radius: 3px;
        opacity: 0.9;
      }
      .k-bar-assignees {
        position: absolute;
        right: -6px;
        top: 50%;
        transform: translate(100%, -50%);
        display: inline-flex;
        gap: 2px;
        pointer-events: none;
      }
      .k-bar-avatar {
        width: 18px;
        height: 18px;
        border-radius: 999px;
        color: #fff;
        font-size: 9px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 1px solid #fff;
      }
      .k-deadline-flag {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 0;
        border-left: 1.5px dashed #d97706;
        font-size: 12px;
        color: #d97706;
        z-index: 4;
        pointer-events: none;
        line-height: 1;
        text-indent: 2px;
      }
      .k-deadline-flag.k-overdue {
        border-left-color: #dc2626;
        color: #dc2626;
      }
    `,
  ],
})
export class GanttChartComponent {
  readonly formatDateBound = (date: Date) => this.formatDateFull(date);
  readonly isTaskCriticalBound = (taskId: string) => this.isTaskCritical(taskId);
  readonly getTaskSlackDaysBound = (taskId: string) => this.getTaskSlackDays(taskId);
  private readonly i18nService = inject(NgxCoreI18nService);
  i18n = this.i18nService.translations;

  tasks = input.required<GanttTask[]>();
  dependencies = input<GanttDependency[]>([]);
  config = input<Partial<GanttConfig>>({});
  groups = input<GanttGroup[]>([]);
  baselineItems = input<GanttBaselineItem[]>([]);
  tooltipTemplate = input<TemplateRef<{ $implicit: GanttTooltipContext }> | null>(null);
  enableDragToZoom = input<boolean>(false);

  taskChange = output<GanttTaskChangeEvent>();
  taskClick = output<GanttTaskClickEvent>();
  taskDblClick = output<GanttTaskClickEvent>();
  dependencyClick = output<GanttDependencyClickEvent>();
  scroll = output<GanttScrollEvent>();
  zoomChange = output<ZoomLevel>();
  dragStarted = output<GanttDragEvent>();
  dragMoved = output<GanttDragEvent>();
  dragEnded = output<GanttDragEvent>();
  linkDragStarted = output<GanttLinkDragEvent>();
  linkDragEnded = output<GanttLinkDragEvent>();
  lineClick = output<GanttLineClickEvent>();
  barClick = output<GanttBarClickEvent>();
  selectedChange = output<GanttSelectedEvent>();
  viewChange = output<GanttViewChangeEvent>();
  expandChange = output<GanttExpandChangeEvent>();
  loadOnScroll = output<GanttLoadOnScrollEvent>();
  virtualScrolledIndexChange = output<GanttVirtualScrolledIndexChangeEvent>();
  tableDragStarted = output<GanttTableDragStartedEvent>();
  tableDragEnded = output<GanttTableDragEndedEvent>();
  tableDragDropped = output<GanttTableDragDroppedEvent>();
  zoomRangeChange = output<{ start: Date; end: Date }>();
  tasksChange = output<GanttTask[]>();
  dependenciesChange = output<GanttDependency[]>();
  taskCrud = output<GanttCrudEvent>();
  cycleDetected = output<{ fromId: string; toId: string }>();

  private scaleService = inject(GanttScaleService);
  private layoutService = inject(GanttLayoutService);
  keyboardService = inject(GanttKeyboardService);
  private printService = inject(GanttPrintService);
  private elementRef = inject(ElementRef);
  private timelineContent = viewChild<ElementRef<HTMLDivElement>>('timelineContent');
  private treelistContent = viewChild<ElementRef<HTMLDivElement>>('treelistContent');

  private internalCollapsed = signal<Map<string, boolean>>(new Map());
  private internalGroupExpanded = signal<Map<string, boolean>>(new Map());
  hoveredTaskId = signal<string | null>(null);
  private selectedTaskIds = signal<Set<string>>(new Set());
  scrollLeft = signal(0);
  private sidebarWidthOverride = signal<number | null>(null);
  private lastEmittedZoom = signal<ZoomLevel | null>(null);
  showLoading = signal(false);
  private loadingTimer: ReturnType<typeof setTimeout> | null = null;
  tooltipTask = signal<GanttTask | null>(null);
  tooltipSubtask = signal<GanttSubtask | null>(null);
  tooltipX = signal(0);
  tooltipY = signal(0);
  rowTooltipData = signal<{ allTasks: GanttTask[] } | null>(null);
  rowTooltipX = signal(0);
  rowTooltipY = signal(0);
  linkDragLine = signal<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  private linkDragSource: GanttTask | null = null;
  private tableDragSourceRow: FlatRow | null = null;
  virtualRange = signal<{ start: number; end: number }>({ start: 0, end: Infinity });

  // Area Zoom State
  isAreaZoomMode = signal(false);
  zoomStart = signal<Date | null>(null);
  zoomEnd = signal<Date | null>(null);
  zoomColumnWidth = signal<number | null>(null);
  internalZoomLevel = signal<ZoomLevel | null>(null);
  isDraggingZoom = signal(false);
  zoomDragStart = signal<{ x: number; y: number } | null>(null);
  zoomDragCurrent = signal<{ x: number; y: number } | null>(null);

  showCriticalPath = signal(false);

  // Enterprise state
  private internalTasks = signal<GanttTask[] | null>(null);
  private internalDeps = signal<GanttDependency[] | null>(null);
  private historyPast = signal<{ tasks: GanttTask[]; dependencies: GanttDependency[] }[]>([]);
  private historyFuture = signal<{ tasks: GanttTask[]; dependencies: GanttDependency[] }[]>([]);
  readonly searchText = signal('');
  readonly filterMode = signal<GanttFilterMode>('all');
  private readonly autoScheduleOverride = signal<boolean | null>(null);
  private readonly showWbsOverride = signal<boolean | null>(null);
  private readonly showResourcesOverride = signal<boolean | null>(null);
  readonly sortField = signal<string | null>(null);
  readonly sortDir = signal<'asc' | 'desc'>('asc');
  readonly editingInlineTaskId = signal<string | null>(null);
  readonly inlineNameDraft = signal('');
  readonly editorTask = signal<GanttTask | null>(null);
  readonly editorIsNew = signal(false);
  readonly contextMenu = signal<{ task: GanttTask; x: number; y: number } | null>(null);

  readonly effectiveAutoSchedule = computed(() => this.autoScheduleOverride() ?? !!this.mergedConfig().autoSchedule);
  readonly effectiveShowWbs = computed(() => this.showWbsOverride() ?? !!this.mergedConfig().showWbs);
  readonly effectiveShowResources = computed(
    () => this.showResourcesOverride() ?? !!this.mergedConfig().showResourceHistogram
  );
  readonly canUndo = computed(() => this.historyPast().length > 0);
  readonly canRedo = computed(() => this.historyFuture().length > 0);

  private readonly activeTasks = computed<GanttTask[]>(() => this.internalTasks() ?? this.tasks());
  private readonly activeDeps = computed<GanttDependency[]>(() => this.internalDeps() ?? this.dependencies());
  readonly wbsMap = computed<Map<string, string>>(() => computeWbsMap(this.activeTasks()));
  readonly resourceSummaries = computed(() =>
    computeResourceWorkload(
      this.activeTasks(),
      this.dateRange().start,
      this.dateRange().end,
      this.mergedConfig().calendar
    )
  );

  criticalPathInfo = computed(() => {
    if (!this.showCriticalPath()) {
      return {
        criticalTaskIds: new Set<string>(),
        criticalDepKeys: new Set<string>(),
        taskSlacks: new Map<string, number>(),
      };
    }
    return this.computeCriticalPath(this.activeTasks(), this.activeDeps());
  });

  toggleCriticalPath(): void {
    this.showCriticalPath.update(v => !v);
  }

  isDragToZoomEnabled = computed(() => this.enableDragToZoom() || this.mergedConfig().enableDragToZoom || false);
  isZoomed = computed(() => this.zoomStart() !== null);

  zoomOverlayLeft = computed(() => {
    const start = this.zoomDragStart();
    const current = this.zoomDragCurrent();
    if (!start || !current) return 0;
    return Math.min(start.x, current.x);
  });

  zoomOverlayWidth = computed(() => {
    const start = this.zoomDragStart();
    const current = this.zoomDragCurrent();
    if (!start || !current) return 0;
    return Math.abs(start.x - current.x);
  });

  zoomOverlayDateRangeText = computed(() => {
    const start = this.zoomDragStart();
    const current = this.zoomDragCurrent();
    if (!start || !current) return '';
    const maxVal = this.totalWidth();
    const leftX = Math.max(0, Math.min(maxVal, Math.min(start.x, current.x)));
    const rightX = Math.max(0, Math.min(maxVal, Math.max(start.x, current.x)));

    const cfg = this.mergedConfig();
    const baseRange = getDateRange(this.tasks());
    const currentStart = this.zoomStart() || baseRange.start;

    const date1 = this.scaleService.xToDate(leftX, currentStart, cfg.columnWidth, cfg.zoomLevel);
    const date2 = this.scaleService.xToDate(rightX, currentStart, cfg.columnWidth, cfg.zoomLevel);

    const format = (d: Date) => d.toLocaleDateString(cfg.locale, { month: 'short', day: 'numeric' });
    return `${format(date1)} \u2013 ${format(date2)}`;
  });

  mergedConfig = computed<GanttConfig>(() => {
    const base = { ...DEFAULT_GANTT_CONFIG, ...this.config() };
    const sbOverride = this.sidebarWidthOverride();
    if (sbOverride !== null) base.sidebarWidth = sbOverride;

    const intZoom = this.internalZoomLevel();
    if (intZoom !== null) base.zoomLevel = intZoom;

    const customColWidth = this.zoomColumnWidth();
    if (customColWidth !== null) base.columnWidth = customColWidth;

    if (this.config().linkOptions)
      base.linkOptions = { ...DEFAULT_GANTT_CONFIG.linkOptions, ...this.config().linkOptions };
    if (this.config().toolbarOptions)
      base.toolbarOptions = { ...DEFAULT_GANTT_CONFIG.toolbarOptions, ...this.config().toolbarOptions };
    if (this.config().styleOptions)
      base.styleOptions = { ...DEFAULT_GANTT_CONFIG.styleOptions, ...this.config().styleOptions };
    return base;
  });

  themeVars = computed<string>(() => {
    const theme = this.mergedConfig().styleOptions.themes?.[this.mergedConfig().styleOptions.defaultTheme || 'default'];
    if (!theme) return '';
    const v: string[] = [];
    if (theme.primary) v.push('--k-primary:' + theme.primary);
    if (theme.danger) v.push('--k-danger:' + theme.danger);
    if (theme.background) v.push('--ngx-gantt-bg:' + theme.background);
    return v.join(';');
  });

  sidebarColumns = computed<GanttColumnDef[]>(() => {
    const columns = this.mergedConfig().sidebarColumns ?? [];
    const base = columns.length === 0 ? DEFAULT_GANTT_CONFIG.sidebarColumns : columns;
    const mapped = base.map(c => ({ ...c, width: Math.max(60, c.width || 120) }));
    if (this.effectiveShowWbs() && !mapped.some(c => c.field === 'wbs')) {
      return [{ field: 'wbs', header: 'WBS', width: 64 }, ...mapped];
    }
    return mapped;
  });

  private effectiveTasks = computed<GanttTask[]>(() => {
    const collapsed = this.internalCollapsed();
    const wbs = this.wbsMap();
    const q = this.searchText().trim().toLowerCase();
    const mode = this.filterMode();
    const critIds = this.criticalPathInfo().criticalTaskIds;
    const today = startOfDay(new Date()).getTime();

    let list = this.activeTasks().map(t => ({
      ...t,
      wbs: t.wbs ?? wbs.get(t.id),
      collapsed: collapsed.has(t.id) ? collapsed.get(t.id)! : t.collapsed,
    }));

    if (q || mode !== 'all') {
      const matched = new Set<string>();
      const byId = new Map(list.map(t => [t.id, t]));
      for (const t of list) {
        const matchesText = !q || t.name.toLowerCase().includes(q) || (t.wbs ?? '').includes(q);
        const matchesMode =
          mode === 'all' ||
          (mode === 'critical' && critIds.has(t.id)) ||
          (mode === 'milestones' && t.isMilestone) ||
          (mode === 'overdue' && !t.isMilestone && t.progress < 100 && t.end.getTime() < today);
        if (matchesText && matchesMode) {
          matched.add(t.id);
          let pid = t.parentId;
          while (pid && byId.has(pid)) {
            matched.add(pid);
            pid = byId.get(pid)!.parentId;
          }
        }
      }
      list = list.filter(t => matched.has(t.id));
    }

    const sf = this.sortField();
    if (sf) {
      const dir = this.sortDir() === 'asc' ? 1 : -1;
      list = [...list].sort((a, b) => {
        if (a.parentId !== b.parentId) return 0;
        if (sf === 'start') return (a.start.getTime() - b.start.getTime()) * dir;
        if (sf === 'end') return (a.end.getTime() - b.end.getTime()) * dir;
        if (sf === 'progress') return (a.progress - b.progress) * dir;
        if (sf === 'wbs') return (a.wbs ?? '').localeCompare(b.wbs ?? '') * dir;
        return a.name.localeCompare(b.name) * dir;
      });
    }

    return list;
  });

  private effectiveGroups = computed<GanttGroup[]>(() => {
    const m = this.internalGroupExpanded();
    return this.groups().map(g => ({ ...g, expanded: m.has(g.id) ? m.get(g.id)! : g.expanded !== false }));
  });

  private flatRows = computed<FlatRow[]>(() =>
    this.layoutService.flattenTasks(
      this.effectiveTasks(),
      this.effectiveGroups().length > 0 ? this.effectiveGroups() : undefined
    )
  );

  visibleRows = computed<FlatRow[]>(() => this.flatRows().filter(r => r.isVisible));

  renderedRows = computed<FlatRow[]>(() => {
    const rows = this.visibleRows();
    if (!this.mergedConfig().virtualScrollEnabled) return rows;
    const range = this.virtualRange();
    return rows.slice(range.start, Math.min(range.end, rows.length));
  });

  private dateRange = computed(() => {
    const customStart = this.zoomStart();
    const customEnd = this.zoomEnd();
    if (customStart && customEnd) {
      return { start: customStart, end: customEnd };
    }
    return getDateRange(this.activeTasks());
  });
  private columnDates = computed(() =>
    getColumnDates(this.dateRange().start, this.dateRange().end, this.mergedConfig().zoomLevel)
  );
  totalWidth = computed(() => this.columnDates().length * this.mergedConfig().columnWidth);
  totalHeight = computed(() => this.visibleRows().length * this.mergedConfig().rowHeight);

  headerColumns = computed(() => {
    const cfg = this.mergedConfig();
    const today = startOfDay(new Date());
    return this.columnDates().map((date, i) => ({
      x: i * cfg.columnWidth,
      width: cfg.columnWidth,
      date,
      label: this.getSecondaryLabel(date, cfg.zoomLevel, cfg.locale),
      isWeekend: isWeekend(date),
      isToday: date.getTime() === today.getTime(),
    }));
  });

  primaryHeaderGroups = computed(() => {
    const cfg = this.mergedConfig();
    const dates = this.columnDates();
    if (dates.length === 0) return [];
    const groups: { x: number; width: number; label: string }[] = [];
    let currentLabel = this.getPrimaryLabel(dates[0], cfg.zoomLevel, cfg.locale);
    let startIdx = 0;
    for (let i = 1; i <= dates.length; i++) {
      const label = i < dates.length ? this.getPrimaryLabel(dates[i], cfg.zoomLevel, cfg.locale) : '';
      if (label !== currentLabel || i === dates.length) {
        groups.push({ x: startIdx * cfg.columnWidth, width: (i - startIdx) * cfg.columnWidth, label: currentLabel });
        currentLabel = label;
        startIdx = i;
      }
    }
    return groups;
  });

  todayX = computed<number | null>(() => {
    const today = startOfDay(new Date());
    const range = this.dateRange();
    if (today < range.start || today > range.end) return null;
    const cfg = this.mergedConfig();
    return this.scaleService.dateToX(today, range.start, cfg.columnWidth, cfg.zoomLevel);
  });

  taskBars = computed(() => {
    const cfg = this.mergedConfig();
    const range = this.dateRange();
    const critInfo = this.criticalPathInfo();

    const makeBar = (
      task: GanttTask,
      top: number,
      rowIndex: number,
      isSummary: boolean,
      primaryTaskId: string,
      isGroupHeader: boolean
    ) => {
      const slackMs = critInfo.taskSlacks?.get(task.id) || 0;
      let slackWidth = 0;
      if (!isGroupHeader && !task.isMilestone && !isSummary && slackMs > 1000) {
        const endX = this.scaleService.dateToX(
          new Date(task.end.getTime() + slackMs),
          range.start,
          cfg.columnWidth,
          cfg.zoomLevel
        );
        const startX = this.scaleService.dateToX(task.end, range.start, cfg.columnWidth, cfg.zoomLevel);
        slackWidth = Math.max(0, endX - startX);
      }

      const barLeft = isGroupHeader
        ? 0
        : this.scaleService.dateToX(task.start, range.start, cfg.columnWidth, cfg.zoomLevel);
      const deadlineX =
        !isGroupHeader && task.deadline
          ? this.scaleService.dateToX(task.deadline, range.start, cfg.columnWidth, cfg.zoomLevel)
          : null;
      const isPastDeadline = !!task.deadline && !task.isMilestone && task.progress < 100 && task.end > task.deadline;
      const segmentRects =
        !isGroupHeader && task.segments?.length
          ? task.segments.map(seg => ({
              id: seg.id,
              left: this.scaleService.dateToX(seg.start, range.start, cfg.columnWidth, cfg.zoomLevel) - barLeft,
              width: Math.max(
                4,
                this.scaleService.getBarWidth(seg.start, seg.end, range.start, cfg.columnWidth, cfg.zoomLevel)
              ),
              color: seg.color || task.color || '#4a90d9',
            }))
          : [];

      return {
        task,
        left: barLeft,
        width:
          isGroupHeader || task.isMilestone
            ? 0
            : this.scaleService.getBarWidth(task.start, task.end, range.start, cfg.columnWidth, cfg.zoomLevel),
        top,
        isSummary,
        barHeight: cfg.barHeight,
        rowIndex,
        primaryTaskId,
        isGroupHeader,
        slackWidth,
        deadlineX,
        isPastDeadline,
        segmentRects,
      };
    };
    const bars: ReturnType<typeof makeBar>[] = [];
    this.renderedRows().forEach((row, idx) => {
      const top = idx * cfg.rowHeight;
      const isSummary = row.hasChildren && !row.task.isMilestone && !row.isGroupHeader;
      bars.push(makeBar(row.task, top, idx, isSummary, row.task.id, row.isGroupHeader));
      if (!row.isGroupHeader) {
        for (const extra of row.extraTasks) bars.push(makeBar(extra, top, idx, false, row.task.id, false));
      }
    });
    return bars;
  });

  baselineBars = computed(() => {
    if (!this.mergedConfig().showBaseline) return [];
    const cfg = this.mergedConfig();
    const range = this.dateRange();
    const rows = this.renderedRows();
    const rowMap = new Map(rows.map((r, idx) => [r.task.id, idx]));
    return this.baselineItems()
      .filter(bl => bl.start && bl.end && rowMap.has(bl.id))
      .map(bl => {
        const rowIdx = rowMap.get(bl.id)!;
        return {
          id: bl.id,
          start: bl.start!,
          end: bl.end!,
          left: this.scaleService.dateToX(bl.start!, range.start, cfg.columnWidth, cfg.zoomLevel),
          width: this.scaleService.getBarWidth(bl.start!, bl.end!, range.start, cfg.columnWidth, cfg.zoomLevel),
          top: rowIdx * cfg.rowHeight + (cfg.rowHeight - cfg.barHeight) / 2 + cfg.barHeight - 4,
        };
      });
  });

  dependencyPaths = computed(() => {
    const bars = this.taskBars();
    const cfg = this.mergedConfig();
    const lineType = cfg.linkOptions.lineType || GanttLinkLineType.Straight;
    const barMap = new Map(bars.map(b => [b.task.id, b]));
    const critInfo = this.criticalPathInfo();
    return this.activeDeps()
      .filter(dep => barMap.has(dep.fromId) && barMap.has(dep.toId))
      .map(dep => {
        const from = barMap.get(dep.fromId)!;
        const to = barMap.get(dep.toId)!;
        const barH = from.isSummary ? 10 : cfg.barHeight;
        const fromCY = from.top + cfg.rowHeight / 2;
        const toCY = to.top + cfg.rowHeight / 2;
        const fromRect: Rect = { x: from.left, y: fromCY - barH / 2, width: from.width || 16, height: barH };
        const toRect: Rect = {
          x: to.left,
          y: toCY - (to.isSummary ? 5 : cfg.barHeight / 2),
          width: to.width || 16,
          height: to.isSummary ? 10 : cfg.barHeight,
        };
        const key = dep.fromId + '-' + dep.toId;
        const isCrit = critInfo.criticalDepKeys.has(key);
        const depColor = isCrit
          ? 'var(--k-danger, #ff6358)'
          : typeof dep.color === 'string'
            ? dep.color
            : typeof dep.color === 'object'
              ? dep.color.default
              : 'var(--k-dependency-line, #a0aec0)';
        return {
          dependency: dep,
          path: computeDependencyPath(fromRect, toRect, dep.type, 12, lineType),
          key,
          color: depColor,
          isCritical: isCrit,
        };
      });
  });

  private computeCriticalPath(
    tasks: GanttTask[],
    dependencies: GanttDependency[]
  ): { criticalTaskIds: Set<string>; criticalDepKeys: Set<string>; taskSlacks: Map<string, number> } {
    const taskMap = new Map<string, GanttTask>();
    for (const task of tasks) {
      taskMap.set(task.id, task);
    }

    const validDeps = dependencies.filter(dep => taskMap.has(dep.fromId) && taskMap.has(dep.toId));

    const adj = new Map<string, string[]>();
    const revAdj = new Map<string, string[]>();

    for (const dep of validDeps) {
      if (!adj.has(dep.fromId)) adj.set(dep.fromId, []);
      adj.get(dep.fromId)!.push(dep.toId);

      if (!revAdj.has(dep.toId)) revAdj.set(dep.toId, []);
      revAdj.get(dep.toId)!.push(dep.fromId);
    }

    const visited = new Map<string, 'visiting' | 'visited'>();
    const order: string[] = [];
    let hasCycle = false;

    const dfs = (nodeId: string) => {
      if (hasCycle) return;
      if (visited.get(nodeId) === 'visiting') {
        hasCycle = true;
        return;
      }
      if (visited.get(nodeId) === 'visited') return;

      visited.set(nodeId, 'visiting');
      const neighbors = adj.get(nodeId) || [];
      for (const neighbor of neighbors) {
        dfs(neighbor);
      }
      visited.set(nodeId, 'visited');
      order.push(nodeId);
    };

    for (const task of tasks) {
      if (!visited.has(task.id)) {
        dfs(task.id);
      }
    }

    if (hasCycle) {
      return { criticalTaskIds: new Set(), criticalDepKeys: new Set(), taskSlacks: new Map() };
    }

    const topoOrder = [...order].reverse();

    const ES = new Map<string, number>();
    const EF = new Map<string, number>();

    for (const task of tasks) {
      ES.set(task.id, task.start.getTime());
      EF.set(task.id, task.end.getTime());
    }

    for (const u of topoOrder) {
      const taskU = taskMap.get(u)!;
      const durationU = taskU.end.getTime() - taskU.start.getTime();
      const esVal = ES.get(u)!;
      EF.set(u, esVal + durationU);

      const successors = adj.get(u) || [];
      for (const v of successors) {
        const dep = validDeps.find(d => d.fromId === u && d.toId === v)!;
        const taskV = taskMap.get(v)!;
        const durationV = taskV.end.getTime() - taskV.start.getTime();
        const efVal = EF.get(u)!;
        const esValU = ES.get(u)!;

        let candES = ES.get(v)!;
        if (dep.type === DependencyType.FinishToStart) {
          candES = Math.max(candES, efVal);
        } else if (dep.type === DependencyType.StartToStart) {
          candES = Math.max(candES, esValU);
        } else if (dep.type === DependencyType.FinishToFinish) {
          candES = Math.max(candES, efVal - durationV);
        } else if (dep.type === DependencyType.StartToFinish) {
          candES = Math.max(candES, esValU - durationV);
        }
        ES.set(v, candES);
      }
    }

    let maxEF = 0;
    for (const task of tasks) {
      maxEF = Math.max(maxEF, EF.get(task.id) || 0);
    }

    const LF = new Map<string, number>();
    const LS = new Map<string, number>();

    for (const task of tasks) {
      LF.set(task.id, maxEF);
      LS.set(task.id, maxEF - (task.end.getTime() - task.start.getTime()));
    }

    for (const u of order) {
      const taskU = taskMap.get(u)!;
      const durationU = taskU.end.getTime() - taskU.start.getTime();
      const lfVal = LF.get(u)!;
      LS.set(u, lfVal - durationU);

      const successors = adj.get(u) || [];
      let minLF = LF.get(u)!;

      for (const v of successors) {
        const dep = validDeps.find(d => d.fromId === u && d.toId === v)!;
        const lsValV = LS.get(v)!;
        const lfValV = LF.get(v)!;

        if (dep.type === DependencyType.FinishToStart) {
          minLF = Math.min(minLF, lsValV);
        } else if (dep.type === DependencyType.StartToStart) {
          minLF = Math.min(minLF, lsValV + durationU);
        } else if (dep.type === DependencyType.FinishToFinish) {
          minLF = Math.min(minLF, lfValV);
        } else if (dep.type === DependencyType.StartToFinish) {
          minLF = Math.min(minLF, lfValV + durationU);
        }
      }
      LF.set(u, minLF);
      LS.set(u, minLF - durationU);
    }

    const criticalTaskIds = new Set<string>();
    const threshold = 1000;

    for (const task of tasks) {
      const isConnected = adj.has(task.id) || revAdj.has(task.id);
      if (isConnected) {
        const esVal = ES.get(task.id)!;
        const lsVal = LS.get(task.id)!;
        const slack = lsVal - esVal;
        if (slack <= threshold) {
          criticalTaskIds.add(task.id);
        }
      }
    }

    const criticalDepKeys = new Set<string>();
    for (const dep of validDeps) {
      if (criticalTaskIds.has(dep.fromId) && criticalTaskIds.has(dep.toId)) {
        const esU = ES.get(dep.fromId)!;
        const efU = EF.get(dep.fromId)!;
        const esV = ES.get(dep.toId)!;
        const efV = EF.get(dep.toId)!;
        let isActive = false;

        switch (dep.type) {
          case DependencyType.FinishToStart:
            isActive = Math.abs(efU - esV) <= threshold;
            break;
          case DependencyType.StartToStart:
            isActive = Math.abs(esU - esV) <= threshold;
            break;
          case DependencyType.FinishToFinish:
            isActive = Math.abs(efU - efV) <= threshold;
            break;
          case DependencyType.StartToFinish:
            isActive = Math.abs(esU - efV) <= threshold;
            break;
        }

        if (isActive) {
          criticalDepKeys.add(dep.fromId + '-' + dep.toId);
        }
      }
    }

    const taskSlacks = new Map<string, number>();
    for (const task of tasks) {
      const esVal = ES.get(task.id);
      const lsVal = LS.get(task.id);
      if (esVal !== undefined && lsVal !== undefined) {
        taskSlacks.set(task.id, Math.max(0, lsVal - esVal));
      }
    }

    return { criticalTaskIds, criticalDepKeys, taskSlacks };
  }

  constructor() {
    effect(() => {
      const zoom = this.mergedConfig().zoomLevel;
      if (this.lastEmittedZoom() !== zoom) {
        this.lastEmittedZoom.set(zoom);
        this.zoomChange.emit(zoom);
      }
    });
    effect(() => {
      const loading = this.mergedConfig().loading;
      const delay = this.mergedConfig().loadingDelay;
      if (this.loadingTimer) {
        clearTimeout(this.loadingTimer);
        this.loadingTimer = null;
      }
      if (loading) {
        if (delay > 0) {
          this.loadingTimer = setTimeout(() => this.showLoading.set(true), delay);
        } else {
          this.showLoading.set(true);
        }
      } else {
        this.showLoading.set(false);
      }
    });
    effect(() => {
      this.printService.register(this.elementRef);
    });
  }

  isTaskSelected(taskId: string): boolean {
    return this.selectedTaskIds().has(taskId);
  }

  private toggleSelection(task: GanttTask, event: Event): void {
    const cfg = this.mergedConfig();
    const current = new Set(this.selectedTaskIds());
    if (cfg.selectable && cfg.multiple) {
      if (current.has(task.id)) current.delete(task.id);
      else current.add(task.id);
    } else {
      current.clear();
      current.add(task.id);
    }
    this.selectedTaskIds.set(current);
    if (cfg.selectable) {
      const selectedTasks = this.activeTasks().filter(t => current.has(t.id));
      this.selectedChange.emit({ event, current: task, selectedValue: cfg.multiple ? selectedTasks : task });
    }
  }

  onTimelineScroll(): void {
    const el = this.timelineContent()?.nativeElement;
    if (!el) return;
    this.scrollLeft.set(el.scrollLeft);
    const treeEl = this.treelistContent()?.nativeElement;
    if (treeEl) treeEl.scrollTop = el.scrollTop;
    if (this.mergedConfig().virtualScrollEnabled) {
      const rh = this.mergedConfig().rowHeight;
      const startIdx = Math.floor(el.scrollTop / rh);
      const count = Math.ceil(el.clientHeight / rh);
      this.virtualRange.set({ start: Math.max(0, startIdx - 5), end: startIdx + count + 5 });
      this.virtualScrolledIndexChange.emit({
        index: startIdx,
        renderedRange: this.virtualRange(),
        count: this.visibleRows().length,
      });
    }
    const cfg = this.mergedConfig();
    const range = this.dateRange();
    const visStart = this.scaleService.xToDate(el.scrollLeft, range.start, cfg.columnWidth, cfg.zoomLevel);
    const visEnd = this.scaleService.xToDate(
      el.scrollLeft + el.clientWidth,
      range.start,
      cfg.columnWidth,
      cfg.zoomLevel
    );
    this.scroll.emit({
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
      visibleStartDate: visStart,
      visibleEndDate: visEnd,
    });
    if (cfg.loadOnScroll && (el.scrollLeft < 100 || el.scrollLeft + el.clientWidth > el.scrollWidth - 100)) {
      this.loadOnScroll.emit({ start: visStart, end: visEnd });
    }
  }

  onTreelistWheel(event: WheelEvent): void {
    const timelineEl = this.timelineContent()?.nativeElement;
    if (!timelineEl) return;
    event.preventDefault();

    if (event.shiftKey && event.deltaY !== 0) {
      timelineEl.scrollLeft += event.deltaY;
    } else {
      timelineEl.scrollTop += event.deltaY;
      timelineEl.scrollLeft += event.deltaX;
    }
  }

  onSplitBarDown(event: PointerEvent): void {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = this.mergedConfig().sidebarWidth;
    const onMove = (e: PointerEvent) => {
      this.sidebarWidthOverride.set(Math.max(150, Math.min(600, startWidth + e.clientX - startX)));
    };
    const onUp = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  }

  onBarPointerDown(event: PointerEvent, task: GanttTask, mode: 'move' | 'resize-left' | 'resize-right'): void {
    if (task.draggable === false) return;
    if (event.shiftKey && this.isDragToZoomEnabled()) return;
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const cfg = this.mergedConfig();
    const barEl = (event.target as HTMLElement).closest('.k-task') as HTMLElement;
    if (!barEl) return;
    const origLeft = parseFloat(barEl.style.left) || 0;
    const origWidth = parseFloat(barEl.style.width) || barEl.offsetWidth;
    barEl.style.cursor = mode === 'move' ? 'grabbing' : 'col-resize';
    barEl.style.zIndex = '10';
    barEl.style.opacity = '0.85';
    barEl.classList.add('k-dragging');
    this.dragStarted.emit({ task });
    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - startX;
      if (mode === 'move') barEl.style.left = origLeft + dx + 'px';
      else if (mode === 'resize-right') barEl.style.width = Math.max(10, origWidth + dx) + 'px';
      else {
        const nw = origWidth - dx;
        if (nw > 10) {
          barEl.style.left = origLeft + dx + 'px';
          barEl.style.width = nw + 'px';
        }
      }
      this.dragMoved.emit({ task });
    };
    const onUp = (e: PointerEvent) => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      barEl.style.cursor = '';
      barEl.style.zIndex = '';
      barEl.style.opacity = '';
      barEl.classList.remove('k-dragging');
      // Always restore inline styles so Angular's binding stays in sync even when
      // snapping or auto-scheduling keeps the task at its original date/position.
      barEl.style.left = origLeft + 'px';
      barEl.style.width = origWidth + 'px';
      this.dragEnded.emit({ task });
      const deltaX = e.clientX - startX;
      if (Math.abs(deltaX) < 2) return;

      const range = this.dateRange();
      const ps = task.start,
        pe = task.end;
      let ns: Date, ne: Date;

      let newLeft = origLeft;
      let newWidth = origWidth;

      if (mode === 'move') {
        newLeft = origLeft + deltaX;
      } else if (mode === 'resize-right') {
        newWidth = Math.max(10, origWidth + deltaX);
      } else {
        const nw = origWidth - deltaX;
        if (nw > 10) {
          newLeft = origLeft + deltaX;
          newWidth = nw;
        } else {
          newLeft = origLeft + origWidth - 10;
          newWidth = 10;
        }
      }

      if (mode === 'move') {
        ns = this.scaleService.xToDate(newLeft, range.start, cfg.columnWidth, cfg.zoomLevel);
        if (this.effectiveAutoSchedule() && cfg.zoomLevel !== ZoomLevel.Hour) {
          const snappedNs = cfg.snapTo !== 'none' ? this.scaleService.snapDate(ns, cfg.snapTo) : ns;
          const workDur = Math.max(0, diffWorkingDays(ps, pe, cfg.calendar));
          ns = snappedNs;
          ne = task.isMilestone ? new Date(snappedNs) : addWorkingDays(snappedNs, workDur, cfg.calendar);
        } else {
          const duration = pe.getTime() - ps.getTime();
          ne = new Date(ns.getTime() + duration);
        }
      } else if (mode === 'resize-right') {
        ns = ps;
        ne = this.scaleService.xToDate(newLeft + newWidth, range.start, cfg.columnWidth, cfg.zoomLevel);
      } else {
        ns = this.scaleService.xToDate(newLeft, range.start, cfg.columnWidth, cfg.zoomLevel);
        ne = pe;
      }

      if (cfg.snapTo !== 'none') {
        ns = this.scaleService.snapDate(ns, cfg.snapTo);
        ne = this.scaleService.snapDate(ne, cfg.snapTo);
      }

      const minDurationMs = cfg.zoomLevel === ZoomLevel.Hour ? 3600000 : 86400000;
      if (mode !== 'move' && ne.getTime() - ns.getTime() < minDurationMs) {
        if (mode === 'resize-left') {
          ns = new Date(ne.getTime() - minDurationMs);
        } else {
          ne = new Date(ns.getTime() + minDurationMs);
        }
      } else if (ne <= ns) {
        ne = cfg.zoomLevel === ZoomLevel.Hour ? addHours(ns, 1) : addDays(ns, 1);
      }

      let subs = task.subtasks;
      if (subs && subs.length > 0) {
        const od = pe.getTime() - ps.getTime(),
          nd = ne.getTime() - ns.getTime();
        if (mode === 'move') {
          const sh = ns.getTime() - ps.getTime();
          subs = subs.map(s => ({
            ...s,
            start: new Date(s.start.getTime() + sh),
            end: new Date(s.end.getTime() + sh),
          }));
        } else if (od > 0) {
          subs = subs.map(s => {
            const sr = (s.start.getTime() - ps.getTime()) / od,
              er = (s.end.getTime() - ps.getTime()) / od;
            return { ...s, start: new Date(ns.getTime() + sr * nd), end: new Date(ns.getTime() + er * nd) };
          });
        }
      }
      let segs = task.segments;
      if (segs && segs.length > 0) {
        const od = pe.getTime() - ps.getTime();
        const nd = ne.getTime() - ns.getTime();
        if (mode === 'move') {
          const sh = ns.getTime() - ps.getTime();
          segs = segs.map(s => ({
            ...s,
            start: new Date(s.start.getTime() + sh),
            end: new Date(s.end.getTime() + sh),
          }));
        } else if (od > 0) {
          segs = segs.map(s => {
            const sr = (s.start.getTime() - ps.getTime()) / od;
            const er = (s.end.getTime() - ps.getTime()) / od;
            return { ...s, start: new Date(ns.getTime() + sr * nd), end: new Date(ns.getTime() + er * nd) };
          });
        }
      }
      const updated = { ...task, start: ns, end: ne, subtasks: subs, segments: segs };
      this.commitTaskUpdate(updated);
      this.taskChange.emit({
        task: updated,
        previousStart: ps,
        previousEnd: pe,
      });
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  }

  onLinkDragStart(event: PointerEvent, task: GanttTask, side: 'start' | 'end'): void {
    if (event.shiftKey && this.isDragToZoomEnabled()) return;
    event.preventDefault();
    event.stopPropagation();
    this.linkDragSource = task;
    const timelineEl = this.timelineContent()?.nativeElement;
    if (!timelineEl) return;
    const cfg = this.mergedConfig();
    const taskBar = this.taskBars().find(b => b.task.id === task.id);
    if (!taskBar) return;
    const x1 = side === 'end' ? taskBar.left + taskBar.width : taskBar.left;
    const y1 = taskBar.top + cfg.rowHeight / 2;
    this.linkDragStarted.emit({ source: task });
    const onMove = (e: PointerEvent) => {
      const rect = timelineEl.getBoundingClientRect();
      this.linkDragLine.set({
        x1,
        y1,
        x2: e.clientX - rect.left + timelineEl.scrollLeft,
        y2: e.clientY - rect.top + timelineEl.scrollTop,
      });
    };
    const onUp = (e: PointerEvent) => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      this.linkDragLine.set(null);
      const rect = timelineEl.getBoundingClientRect();
      const dropY = e.clientY - rect.top + timelineEl.scrollTop;
      const dropX = e.clientX - rect.left + timelineEl.scrollLeft;
      const targetRow = this.renderedRows().find((_row, idx) => {
        const rt = idx * cfg.rowHeight;
        return dropY >= rt && dropY < rt + cfg.rowHeight;
      });
      if (targetRow && targetRow.task.id !== task.id) {
        const tb = this.taskBars().find(b => b.task.id === targetRow.task.id);
        if (tb) {
          const ts = dropX < tb.left + tb.width / 2 ? 'start' : 'end';
          let lt: DependencyType;
          if (side === 'end' && ts === 'start') lt = DependencyType.FinishToStart;
          else if (side === 'start' && ts === 'start') lt = DependencyType.StartToStart;
          else if (side === 'end' && ts === 'end') lt = DependencyType.FinishToFinish;
          else lt = DependencyType.StartToFinish;
          if (wouldCreateDependencyCycle(this.activeDeps(), task.id, targetRow.task.id)) {
            this.cycleDetected.emit({ fromId: task.id, toId: targetRow.task.id });
          } else {
            this.linkDragEnded.emit({ source: task, target: targetRow.task, type: lt });
          }
        }
      } else {
        this.linkDragEnded.emit({ source: task });
      }
      this.linkDragSource = null;
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  }

  onTableDragStart(event: DragEvent, row: FlatRow): void {
    this.tableDragSourceRow = row;
    event.dataTransfer?.setData('text/plain', row.task.id);
    this.tableDragStarted.emit({
      source: row.task,
      sourceParent: this.tasks().find(t => t.id === row.task.parentId) || null,
    });
  }
  onTableDragEnd(_event: DragEvent, row: FlatRow): void {
    this.tableDragEnded.emit({
      source: row.task,
      sourceParent: this.tasks().find(t => t.id === row.task.parentId) || null,
    });
    this.tableDragSourceRow = null;
  }
  onTableDragOver(event: DragEvent, row: FlatRow): void {
    if (this.tableDragSourceRow && this.tableDragSourceRow.task.id !== row.task.id) {
      event.preventDefault();
    }
  }
  onTableDrop(event: DragEvent, targetRow: FlatRow): void {
    event.preventDefault();
    if (!this.tableDragSourceRow || this.tableDragSourceRow.task.id === targetRow.task.id) return;
    const src = this.tableDragSourceRow.task;
    const rect = (event.target as HTMLElement).closest('.k-gantt-row')?.getBoundingClientRect();
    let pos: 'before' | 'inside' | 'after' = 'after';
    if (rect) {
      const ry = event.clientY - rect.top,
        th = rect.height / 3;
      if (ry < th) pos = 'before';
      else if (ry < th * 2) pos = 'inside';
    }
    this.tableDragDropped.emit({
      source: src,
      sourceParent: this.tasks().find(t => t.id === src.parentId) || null,
      target: targetRow.task,
      targetParent: this.tasks().find(t => t.id === targetRow.task.parentId) || null,
      dropPosition: pos,
    });
    this.tableDragSourceRow = null;
  }

  onRowClick(task: GanttTask, event: MouseEvent): void {
    this.toggleSelection(task, event);
    this.keyboardService.focusTask(task.id);
    this.taskClick.emit({ task, originalEvent: event });
    this.barClick.emit({ event, task });
  }
  onTaskBarClick(task: GanttTask, event: MouseEvent): void {
    event.stopPropagation();
    this.toggleSelection(task, event);
    this.keyboardService.focusTask(task.id);
    this.taskClick.emit({ task, originalEvent: event });
    this.barClick.emit({ event, task });
  }
  onTaskBarKeydown(task: GanttTask, event: Event): void {
    this.onTaskBarClick(task, event as unknown as MouseEvent);
  }
  onTaskBarDblClick(task: GanttTask, event: MouseEvent): void {
    event.stopPropagation();
    this.taskDblClick.emit({ task, originalEvent: event });
    if (this.mergedConfig().enableTaskEditor) {
      this.openTaskEditor(task);
    }
  }
  onDependencyClick(dep: GanttDependency, event: MouseEvent): void {
    this.dependencyClick.emit({ dependency: dep, originalEvent: event });
    const source = this.activeTasks().find(t => t.id === dep.fromId);
    const target = this.activeTasks().find(t => t.id === dep.toId);
    if (source && target) this.lineClick.emit({ event, source, target });
  }
  onToggleCollapse(taskId: string): void {
    const current = new Map(this.internalCollapsed());
    const task = this.activeTasks().find(t => t.id === taskId);
    if (!task) return;
    const isCollapsed = current.has(taskId) ? current.get(taskId)! : task.collapsed;
    current.set(taskId, !isCollapsed);
    this.internalCollapsed.set(current);
    this.expandChange.emit({ item: task, expanded: isCollapsed });
  }
  onToggleGroupCollapse(group: GanttGroup): void {
    const current = new Map(this.internalGroupExpanded());
    const isExpanded = current.has(group.id) ? current.get(group.id)! : group.expanded !== false;
    current.set(group.id, !isExpanded);
    this.internalGroupExpanded.set(current);
    this.expandChange.emit({ group, expanded: !isExpanded });
  }
  onToolbarViewChange(vt: ZoomLevel): void {
    this.internalZoomLevel.set(vt);
    this.viewChange.emit({ viewType: vt });
    this.zoomChange.emit(vt);
  }

  toggleAreaZoomMode(): void {
    this.isAreaZoomMode.update(v => !v);
  }

  resetZoom(): void {
    this.zoomStart.set(null);
    this.zoomEnd.set(null);
    this.zoomColumnWidth.set(null);
    this.internalZoomLevel.set(null);
    this.isAreaZoomMode.set(false);

    // Scroll to first task start date or today
    setTimeout(() => {
      const tasks = this.tasks();
      if (tasks.length > 0) {
        this.scrollToDate(tasks[0].start);
      } else {
        this.scrollToToday();
      }
    }, 50);
  }

  private getBestZoomLevel(start: Date, end: Date): ZoomLevel {
    const ms = Math.abs(end.getTime() - start.getTime());
    const days = ms / 86400000;

    if (days <= 0.5) return ZoomLevel.Hour;
    if (days <= 10) return ZoomLevel.Day;
    if (days <= 45) return ZoomLevel.Week;
    if (days <= 180) return ZoomLevel.Month;
    if (days <= 500) return ZoomLevel.Quarter;
    return ZoomLevel.Year;
  }

  private zoomToRange(x1: number, x2: number): void {
    const timelineEl = this.timelineContent()?.nativeElement;
    if (!timelineEl) return;

    const cfg = this.mergedConfig();
    const baseRange = getDateRange(this.tasks());
    const currentStart = this.zoomStart() || baseRange.start;

    const maxVal = this.totalWidth();
    const boundedX1 = Math.max(0, Math.min(maxVal, x1));
    const boundedX2 = Math.max(0, Math.min(maxVal, x2));

    // Convert pixels to Dates
    const date1 = this.scaleService.xToDate(boundedX1, currentStart, cfg.columnWidth, cfg.zoomLevel);
    const date2 = this.scaleService.xToDate(boundedX2, currentStart, cfg.columnWidth, cfg.zoomLevel);

    const startD = date1 < date2 ? date1 : date2;
    const endD = date1 < date2 ? date2 : date1;

    if (Math.abs(endD.getTime() - startD.getTime()) < 60000) {
      return;
    }

    // Select the best scale for this range
    const bestZoom = this.getBestZoomLevel(startD, endD);

    // Calculate new column width to stretch columns to fit the viewport width
    const viewportWidth = timelineEl.clientWidth || 800;
    const colDates = getColumnDates(startD, endD, bestZoom);
    const numCols = Math.max(1, colDates.length);
    const stretchColWidth = Math.floor(viewportWidth / numCols);

    // Clamp column width between base and 300px
    const baseColWidth = cfg.columnWidth || 40;
    const finalColWidth = Math.max(baseColWidth, Math.min(300, stretchColWidth));

    // Update signals
    this.zoomStart.set(startD);
    this.zoomEnd.set(endD);
    this.internalZoomLevel.set(bestZoom);
    this.zoomColumnWidth.set(finalColWidth);

    // Emit output
    this.zoomRangeChange.emit({ start: startD, end: endD });
    this.zoomChange.emit(bestZoom);

    // Scroll back to the left start position
    setTimeout(() => {
      if (timelineEl) {
        timelineEl.scrollLeft = 0;
      }
    }, 50);
  }

  onTimelinePointerDown(event: PointerEvent): void {
    if (!this.isDragToZoomEnabled()) return;
    if (event.button !== 0) return;

    const isZoomButtonActive = this.isAreaZoomMode();
    const isShiftPressed = event.shiftKey;

    if (!isZoomButtonActive && !isShiftPressed) {
      return;
    }

    const timelineEl = this.timelineContent()?.nativeElement;
    if (!timelineEl) return;

    const rect = timelineEl.getBoundingClientRect();
    const isScrollbarClick =
      event.clientX - rect.left >= timelineEl.clientWidth || event.clientY - rect.top >= timelineEl.clientHeight;
    if (isScrollbarClick) return;

    const target = event.target as HTMLElement;
    const isTaskClick = target.closest(
      '.k-task, .k-milestone, .k-task-summary, .k-link-connector, .k-resize-handle, .k-subtask-segment'
    );

    if (isTaskClick && !isZoomButtonActive && !isShiftPressed) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    const startX = event.clientX - rect.left + timelineEl.scrollLeft;
    const startY = event.clientY - rect.top + timelineEl.scrollTop;

    this.isDraggingZoom.set(true);
    this.zoomDragStart.set({ x: startX, y: startY });
    this.zoomDragCurrent.set({ x: startX, y: startY });

    let lastDragClientX = event.clientX;
    const scrollSpeed = 10;
    const edgeThreshold = 40;
    let autoScrollInterval: any = setInterval(() => {
      const currentTimelineEl = this.timelineContent()?.nativeElement;
      if (!currentTimelineEl) return;

      const currentRect = currentTimelineEl.getBoundingClientRect();
      const pointerX = lastDragClientX - currentRect.left;
      const width = currentTimelineEl.clientWidth;

      let dx = 0;
      if (pointerX < edgeThreshold) {
        dx = -scrollSpeed;
      } else if (pointerX > width - edgeThreshold) {
        dx = scrollSpeed;
      }

      if (dx !== 0) {
        const oldScroll = currentTimelineEl.scrollLeft;
        currentTimelineEl.scrollLeft += dx;
        const actualDx = currentTimelineEl.scrollLeft - oldScroll;
        if (actualDx !== 0) {
          const updatedX = lastDragClientX - currentRect.left + currentTimelineEl.scrollLeft;
          const updatedY = event.clientY - currentRect.top + currentTimelineEl.scrollTop;
          this.zoomDragCurrent.set({ x: updatedX, y: updatedY });
        }
      }
    }, 16);

    const onMove = (e: PointerEvent) => {
      lastDragClientX = e.clientX;
      const currentX = e.clientX - rect.left + timelineEl.scrollLeft;
      const currentY = e.clientY - rect.top + timelineEl.scrollTop;
      this.zoomDragCurrent.set({ x: currentX, y: currentY });
    };

    const onUp = () => {
      if (autoScrollInterval) {
        clearInterval(autoScrollInterval);
        autoScrollInterval = null;
      }
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);

      this.isDraggingZoom.set(false);
      const start = this.zoomDragStart();
      const current = this.zoomDragCurrent();
      this.zoomDragStart.set(null);
      this.zoomDragCurrent.set(null);

      if (!start || !current) return;

      const x1 = Math.min(start.x, current.x);
      const x2 = Math.max(start.x, current.x);

      if (x2 - x1 > 10) {
        this.zoomToRange(x1, x2);
      }
    };

    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
  }

  getViewLabel(vt: ZoomLevel): string {
    const m: Record<string, string> = {
      hour: 'Hour',
      day: 'Day',
      week: 'Week',
      month: 'Month',
      quarter: 'Quarter',
      year: 'Year',
    };
    return m[vt] || vt;
  }
  onKeyDown(event: KeyboardEvent): void {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      if (this.canUndo() || this.canRedo()) {
        event.preventDefault();
        if (event.shiftKey) this.redo();
        else this.undo();
        return;
      }
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y' && this.canRedo()) {
      event.preventDefault();
      this.redo();
      return;
    }

    const focusedId = this.keyboardService.focusedTaskId();
    const task = focusedId ? this.activeTasks().find(t => t.id === focusedId) : null;

    if (task && task.draggable !== false && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      // Rescheduling or resizing via keyboard
      event.preventDefault();
      const cfg = this.mergedConfig();
      const isHour = cfg.zoomLevel === ZoomLevel.Hour;
      const msUnit = isHour ? 3600000 : 86400000;

      const ps = task.start;
      const pe = task.end;
      let ns = new Date(ps);
      let ne = new Date(pe);

      const direction = event.key === 'ArrowRight' ? 1 : -1;
      const deltaMs = direction * msUnit;

      const isResize = event.altKey || event.shiftKey;
      if (isResize) {
        // Alt or Shift + ArrowRight/Left: Resize from the right edge
        ne = new Date(pe.getTime() + deltaMs);
      } else {
        // Move entire task bar
        ns = new Date(ps.getTime() + deltaMs);
        if (this.effectiveAutoSchedule() && !isHour) {
          const snappedNs = cfg.snapTo !== 'none' ? this.scaleService.snapDate(ns, cfg.snapTo) : ns;
          const workDur = Math.max(0, diffWorkingDays(ps, pe, cfg.calendar));
          ns = snappedNs;
          ne = task.isMilestone ? new Date(snappedNs) : addWorkingDays(snappedNs, workDur, cfg.calendar);
        } else {
          ne = new Date(pe.getTime() + deltaMs);
        }
      }

      if (ne <= ns) {
        ne = new Date(ns.getTime() + msUnit);
      }

      if (cfg.snapTo !== 'none') {
        ns = this.scaleService.snapDate(ns, cfg.snapTo);
        ne = this.scaleService.snapDate(ne, cfg.snapTo);
      }

      let subs = task.subtasks;
      if (subs && subs.length > 0) {
        const od = pe.getTime() - ps.getTime(),
          nd = ne.getTime() - ns.getTime();
        if (!isResize) {
          const sh = ns.getTime() - ps.getTime();
          subs = subs.map(s => ({
            ...s,
            start: new Date(s.start.getTime() + sh),
            end: new Date(s.end.getTime() + sh),
          }));
        } else if (od > 0) {
          subs = subs.map(s => {
            const sr = (s.start.getTime() - ps.getTime()) / od,
              er = (s.end.getTime() - ps.getTime()) / od;
            return { ...s, start: new Date(ns.getTime() + sr * nd), end: new Date(ns.getTime() + er * nd) };
          });
        }
      }

      let segs = task.segments;
      if (segs && segs.length > 0) {
        const od = pe.getTime() - ps.getTime();
        const nd = ne.getTime() - ns.getTime();
        if (!isResize) {
          const sh = ns.getTime() - ps.getTime();
          segs = segs.map(s => ({
            ...s,
            start: new Date(s.start.getTime() + sh),
            end: new Date(s.end.getTime() + sh),
          }));
        } else if (od > 0) {
          segs = segs.map(s => {
            const sr = (s.start.getTime() - ps.getTime()) / od;
            const er = (s.end.getTime() - ps.getTime()) / od;
            return { ...s, start: new Date(ns.getTime() + sr * nd), end: new Date(ns.getTime() + er * nd) };
          });
        }
      }
      const updated = { ...task, start: ns, end: ne, subtasks: subs, segments: segs };
      this.commitTaskUpdate(updated);
      this.taskChange.emit({
        task: updated,
        previousStart: ps,
        previousEnd: pe,
      });
      return;
    }

    const ids = this.renderedRows().map(r => r.task.id);
    this.keyboardService.handleKeyDown(event, ids, {
      onSelect: taskId => {
        const task = this.activeTasks().find(t => t.id === taskId);
        if (task) {
          this.toggleSelection(task, event as unknown as Event);
          this.taskClick.emit({ task, originalEvent: event as unknown as MouseEvent });
        }
      },
      onEscape: () => {
        this.selectedTaskIds.set(new Set());
      },
    });
  }

  getTaskSlackDays(taskId: string): number {
    const slackMs = this.criticalPathInfo().taskSlacks?.get(taskId) || 0;
    return Math.round((slackMs / 86400000) * 10) / 10;
  }

  isTaskCritical(taskId: string): boolean {
    return this.criticalPathInfo().criticalTaskIds.has(taskId);
  }

  scrollToToday(): void {
    this.scrollToDate(new Date());
  }

  zoomToFit(): void {
    const list = this.activeTasks();
    if (!list.length) return;
    const range = getDateRange(list);
    this.zoomStart.set(range.start);
    this.zoomEnd.set(range.end);
    const spanDays = Math.max(1, (range.end.getTime() - range.start.getTime()) / 86400000);
    if (spanDays > 180) this.internalZoomLevel.set(ZoomLevel.Month);
    else if (spanDays > 45) this.internalZoomLevel.set(ZoomLevel.Week);
    else this.internalZoomLevel.set(ZoomLevel.Day);
    this.zoomColumnWidth.set(null);
    this.zoomRangeChange.emit(range);
  }

  toggleAutoSchedule(): void {
    const next = !this.effectiveAutoSchedule();
    this.autoScheduleOverride.set(next);
    if (next) {
      this.commitSnapshot(this.activeTasks(), this.activeDeps(), true);
    }
  }

  toggleWbs(): void {
    this.showWbsOverride.set(!this.effectiveShowWbs());
  }

  toggleResourceHistogram(): void {
    this.showResourcesOverride.set(!this.effectiveShowResources());
  }

  typeofFieldKey(col: GanttColumnDef): string | null {
    return typeof col.field === 'string' ? col.field : null;
  }

  onHeaderSort(col: GanttColumnDef): void {
    if (!this.mergedConfig().enableColumnSort) return;
    const key = this.typeofFieldKey(col);
    if (!key) return;
    if (this.sortField() === key) {
      this.sortDir.update(d => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortField.set(key);
      this.sortDir.set('asc');
    }
  }

  getAssigneeInitials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(p => p[0]?.toUpperCase() ?? '')
      .join('');
  }

  onNameCellDblClick(task: GanttTask, event: MouseEvent): void {
    if (!this.mergedConfig().enableInlineEdit) return;
    event.stopPropagation();
    this.editingInlineTaskId.set(task.id);
    this.inlineNameDraft.set(task.name);
  }

  commitInlineRename(task: GanttTask): void {
    const next = this.inlineNameDraft().trim();
    this.editingInlineTaskId.set(null);
    if (next && next !== task.name) {
      this.commitTaskUpdate({ ...task, name: next }, 'edit');
    }
  }

  cancelInlineRename(): void {
    this.editingInlineTaskId.set(null);
  }

  onContextMenuAction(event: { type: GanttContextMenuAction; task: GanttTask }): void {
    this.contextMenu.set(null);
    switch (event.type) {
      case 'edit':
        this.openTaskEditor(event.task);
        break;
      case 'add-subtask':
        this.openNewTaskEditor(event.task.id);
        break;
      case 'add-milestone':
        this.addMilestoneAfter(event.task);
        break;
      case 'toggle-milestone':
        this.toggleTaskMilestone(event.task);
        break;
      case 'split':
        this.splitTask(event.task);
        break;
      case 'indent':
        this.indentTask(event.task);
        break;
      case 'outdent':
        this.outdentTask(event.task);
        break;
      case 'scroll':
        this.scrollToTask(event.task.id);
        break;
      case 'delete':
        this.deleteTask(event.task);
        break;
    }
  }

  onTaskContextMenu(task: GanttTask, event: MouseEvent): void {
    if (!this.mergedConfig().enableContextMenu) return;
    event.preventDefault();
    event.stopPropagation();
    this.contextMenu.set({ task, x: event.clientX, y: event.clientY });
  }

  openTaskEditor(task: GanttTask): void {
    this.contextMenu.set(null);
    this.editorIsNew.set(false);
    this.editorTask.set({ ...task, start: new Date(task.start), end: new Date(task.end) });
  }

  openNewTaskEditor(parentId: string | null): void {
    this.contextMenu.set(null);
    const baseStart = startOfDay(new Date());
    const baseEnd = addDays(baseStart, 3);
    this.editorIsNew.set(true);
    this.editorTask.set({
      id: `task-${Date.now()}`,
      name: '',
      start: baseStart,
      end: baseEnd,
      progress: 0,
      parentId,
      collapsed: false,
      isMilestone: false,
      color: '#4a90d9',
    });
  }

  onTaskEditorSave(saved: GanttTask): void {
    const isNew = this.editorIsNew();
    this.editorTask.set(null);
    if (isNew) {
      this.pushHistory();
      const next = [...this.activeTasks(), saved];
      this.applyAndEmit(next, this.activeDeps(), 'add', saved);
    } else {
      this.commitTaskUpdate(saved, 'edit');
    }
  }

  addMilestoneAfter(anchor: GanttTask): void {
    this.contextMenu.set(null);
    this.pushHistory();
    const mDate = new Date(anchor.end);
    const milestone: GanttTask = {
      id: `ms-${Date.now()}`,
      name: `${anchor.name} Milestone`,
      start: mDate,
      end: mDate,
      progress: 0,
      parentId: anchor.parentId,
      collapsed: false,
      isMilestone: true,
      color: '#f59e0b',
    };
    const nextTasks = [...this.activeTasks(), milestone];
    const nextDeps = [
      ...this.activeDeps(),
      { fromId: anchor.id, toId: milestone.id, type: DependencyType.FinishToStart },
    ];
    this.applyAndEmit(nextTasks, nextDeps, 'add', milestone);
  }

  toggleTaskMilestone(task: GanttTask): void {
    this.contextMenu.set(null);
    const next = {
      ...task,
      isMilestone: !task.isMilestone,
      end: !task.isMilestone ? new Date(task.start) : addDays(task.start, 2),
    };
    this.commitTaskUpdate(next, 'toggle-milestone');
  }

  splitTask(task: GanttTask): void {
    this.contextMenu.set(null);
    if (task.isMilestone) return;
    const totalMs = task.end.getTime() - task.start.getTime();
    if (totalMs < 86400000 * 2) return;
    const mid = new Date(task.start.getTime() + totalMs / 2);
    const gapEnd = addDays(mid, 1);
    const nextEnd = task.end > gapEnd ? task.end : addDays(gapEnd, 1);
    const next: GanttTask = {
      ...task,
      end: nextEnd,
      segments: [
        { id: `${task.id}-seg-1`, start: new Date(task.start), end: mid, color: task.color },
        { id: `${task.id}-seg-2`, start: gapEnd, end: nextEnd, color: task.color },
      ],
    };
    this.commitTaskUpdate(next, 'split');
  }

  indentTask(task: GanttTask): void {
    this.contextMenu.set(null);
    const list = this.activeTasks();
    const idx = list.findIndex(t => t.id === task.id);
    if (idx <= 0) return;
    const prev = list[idx - 1];
    if (prev.id === task.id) return;
    this.commitTaskUpdate({ ...task, parentId: prev.id }, 'indent');
  }

  outdentTask(task: GanttTask): void {
    this.contextMenu.set(null);
    if (!task.parentId) return;
    const parent = this.activeTasks().find(t => t.id === task.parentId);
    this.commitTaskUpdate({ ...task, parentId: parent?.parentId ?? null }, 'outdent');
  }

  deleteTask(task: GanttTask): void {
    this.contextMenu.set(null);
    this.editorTask.set(null);
    this.pushHistory();
    const removeIds = new Set<string>([task.id]);
    let added = true;
    while (added) {
      added = false;
      for (const t of this.activeTasks()) {
        if (t.parentId && removeIds.has(t.parentId) && !removeIds.has(t.id)) {
          removeIds.add(t.id);
          added = true;
        }
      }
    }
    const nextTasks = this.activeTasks().filter(t => !removeIds.has(t.id));
    const nextDeps = this.activeDeps().filter(d => !removeIds.has(d.fromId) && !removeIds.has(d.toId));
    this.applyAndEmit(nextTasks, nextDeps, 'delete', task);
  }

  undo(): void {
    const past = this.historyPast();
    if (!past.length) return;
    const prev = past[past.length - 1];
    this.historyFuture.update(f => [{ tasks: this.activeTasks(), dependencies: this.activeDeps() }, ...f.slice(0, 49)]);
    this.historyPast.set(past.slice(0, -1));
    this.internalTasks.set(prev.tasks);
    this.internalDeps.set(prev.dependencies);
    this.tasksChange.emit(prev.tasks);
    this.dependenciesChange.emit(prev.dependencies);
  }

  redo(): void {
    const future = this.historyFuture();
    if (!future.length) return;
    const next = future[0];
    this.historyPast.update(p => [...p.slice(-49), { tasks: this.activeTasks(), dependencies: this.activeDeps() }]);
    this.historyFuture.set(future.slice(1));
    this.internalTasks.set(next.tasks);
    this.internalDeps.set(next.dependencies);
    this.tasksChange.emit(next.tasks);
    this.dependenciesChange.emit(next.dependencies);
  }

  exportCsv(): string {
    return ganttToCsv(this.activeTasks(), this.activeDeps(), this.wbsMap());
  }

  exportJson(): string {
    return ganttToJson(this.activeTasks(), this.activeDeps());
  }

  exportMsProjectXml(): string {
    return ganttToMsProjectXml(this.activeTasks(), this.activeDeps());
  }

  onExportRequested(format: GanttExportFormat): void {
    if (format === 'print') {
      void this.exportAsImage('gantt-schedule');
      return;
    }
    if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
    const map = {
      csv: { content: this.exportCsv(), mime: 'text/csv;charset=utf-8;', ext: 'csv' },
      json: { content: this.exportJson(), mime: 'application/json;charset=utf-8;', ext: 'json' },
      xml: { content: this.exportMsProjectXml(), mime: 'application/xml;charset=utf-8;', ext: 'xml' },
    }[format];
    const blob = new Blob([map.content], { type: map.mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gantt-schedule.${map.ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  private pushHistory(): void {
    this.historyPast.update(p => [
      ...p.slice(-49),
      {
        tasks: this.activeTasks().map(t => ({ ...t, start: new Date(t.start), end: new Date(t.end) })),
        dependencies: this.activeDeps().map(d => ({ ...d })),
      },
    ]);
    this.historyFuture.set([]);
  }

  private commitTaskUpdate(updated: GanttTask, action?: GanttCrudAction): void {
    this.pushHistory();
    const nextTasks = this.activeTasks().map(t => (t.id === updated.id ? updated : t));
    this.applyAndEmit(nextTasks, this.activeDeps(), action, updated);
  }

  private commitSnapshot(tasks: GanttTask[], deps: GanttDependency[], forceSchedule = false): void {
    let nextTasks = tasks;
    if (forceSchedule || this.effectiveAutoSchedule()) {
      nextTasks = applyAutoSchedule(
        nextTasks,
        deps,
        this.mergedConfig().calendar,
        !!this.mergedConfig().autoRollupSummary
      );
    } else if (this.mergedConfig().autoRollupSummary) {
      nextTasks = rollupSummaryTasks(nextTasks);
    }
    this.internalTasks.set(nextTasks);
    this.internalDeps.set(deps);
    this.tasksChange.emit(nextTasks);
    this.dependenciesChange.emit(deps);
  }

  private applyAndEmit(
    tasks: GanttTask[],
    deps: GanttDependency[],
    action?: GanttCrudAction,
    target?: GanttTask
  ): void {
    this.commitSnapshot(tasks, deps);
    if (action && target) {
      this.taskCrud.emit({
        action,
        task: target,
        tasks: this.activeTasks(),
        dependencies: this.activeDeps(),
      });
    }
  }
  scrollToDate(date: Date): void {
    const cfg = this.mergedConfig(),
      range = this.dateRange();
    const x = this.scaleService.dateToX(date, range.start, cfg.columnWidth, cfg.zoomLevel);
    const el = this.timelineContent()?.nativeElement;
    if (el) el.scrollLeft = Math.max(0, x - el.clientWidth / 2);
  }
  scrollToTask(taskId: string): void {
    const idx = this.visibleRows().findIndex(r => r.task.id === taskId);
    if (idx === -1) return;
    const el = this.timelineContent()?.nativeElement;
    if (el) el.scrollTop = idx * this.mergedConfig().rowHeight;
  }
  expandAll(): void {
    const map = new Map<string, boolean>();
    this.activeTasks().forEach(t => map.set(t.id, false));
    this.internalCollapsed.set(map);
    const gm = new Map<string, boolean>();
    this.groups().forEach(g => gm.set(g.id, true));
    this.internalGroupExpanded.set(gm);
  }
  collapseAll(): void {
    const map = new Map<string, boolean>();
    this.flatRows()
      .filter(r => r.hasChildren)
      .forEach(r => map.set(r.task.id, true));
    this.internalCollapsed.set(map);
    const gm = new Map<string, boolean>();
    this.groups().forEach(g => gm.set(g.id, false));
    this.internalGroupExpanded.set(gm);
  }
  async exportAsImage(filename?: string): Promise<void> {
    await this.printService.print(filename);
  }
  async getImageDataUrl(): Promise<string | null> {
    return this.printService.exportAsImage();
  }
  isSelected(taskId: string): boolean {
    return this.selectedTaskIds().has(taskId);
  }
  getSelectedIds(): string[] {
    return Array.from(this.selectedTaskIds());
  }
  rerenderView(): void {
    this.internalCollapsed.set(new Map(this.internalCollapsed()));
  }

  formatDateShort(date: Date): string {
    return date.toLocaleDateString(this.mergedConfig().locale, { month: 'short', day: 'numeric' });
  }
  formatDateFull(date: Date): string {
    return date.toLocaleDateString(this.mergedConfig().locale, { month: 'short', day: 'numeric', year: 'numeric' });
  }
  isNameColumn(col: GanttColumnDef, index: number): boolean {
    if (col.field === 'wbs') return false;
    const hasExplicitName = this.sidebarColumns().some(c => c.field === 'name');
    return hasExplicitName ? col.field === 'name' : index === 0;
  }
  isDateColumn(col: GanttColumnDef): boolean {
    return typeof col.field === 'string' && (col.field === 'start' || col.field === 'end');
  }
  isProgressColumn(col: GanttColumnDef): boolean {
    return typeof col.field === 'string' && col.field === 'progress';
  }
  getSidebarCellValue(row: FlatRow, col: GanttColumnDef): string {
    if (typeof col.field === 'function') return String(col.field(row.task) ?? '');
    switch (col.field) {
      case 'wbs':
        return row.task.wbs ?? this.wbsMap().get(row.task.id) ?? '';
      case 'start':
        return this.formatDateShort(getRowStart(row));
      case 'end':
        return this.formatDateShort(getRowEnd(row));
      case 'progress':
        return row.extraTasks.length > 0 ? '~' + this.getRowAvgProgress(row) + '%' : row.task.progress + '%';
      default: {
        const v = (row.task as unknown as Record<string, unknown>)[col.field];
        if (v instanceof Date) return this.formatDateShort(v);
        return v == null ? '' : String(v);
      }
    }
  }
  showTooltip(task: GanttTask, event: MouseEvent): void {
    this.tooltipTask.set(task);
    this.tooltipSubtask.set(null);
    this.updateTooltipPosition(event);
  }
  showSubtaskTooltip(task: GanttTask, subtask: GanttSubtask, event: MouseEvent): void {
    this.tooltipTask.set(task);
    this.tooltipSubtask.set(subtask);
    this.updateTooltipPosition(event);
  }
  updateTooltipPosition(event: MouseEvent): void {
    const hostRect = this.elementRef.nativeElement.getBoundingClientRect();
    const relX = event.clientX - hostRect.left;
    const relY = event.clientY - hostRect.top;
    const hostW = hostRect.width;
    const hostH = hostRect.height;
    const estimatedW = this.tooltipSubtask() ? 240 : 220;
    const estimatedH = this.tooltipSubtask() ? 140 : 120;
    this.tooltipX.set(flipCoord(relX, estimatedW, hostW));
    this.tooltipY.set(flipCoord(relY, estimatedH, hostH));
  }
  hideTooltip(): void {
    this.tooltipTask.set(null);
    this.tooltipSubtask.set(null);
  }
  getRowAvgProgress(row: FlatRow): number {
    const all = [row.task, ...row.extraTasks];
    return Math.round(all.reduce((s, t) => s + t.progress, 0) / all.length);
  }
  getRowProgressTitle(row: FlatRow): string {
    return [row.task, ...row.extraTasks].map(t => t.name + ': ' + t.progress + '%').join(', ');
  }
  getUniqueExtraTasks(row: FlatRow): GanttTask[] {
    return row.extraTasks.filter(t => t.name !== row.task.name);
  }
  getMetaEntries(meta: Record<string, unknown> | undefined): { key: string; value: string }[] {
    if (!meta) return [];
    return Object.entries(meta).map(([k, v]) => ({
      key: k.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()),
      value: String(v),
    }));
  }
  getSubtaskBars(bar: {
    task: GanttTask;
    left: number;
    width: number;
  }): { subtask: GanttSubtask; left: number; width: number }[] {
    const subs = bar.task.subtasks;
    if (!subs || subs.length === 0) return [];
    const cfg = this.mergedConfig(),
      range = this.dateRange();
    const bars: { subtask: GanttSubtask; left: number; width: number }[] = [];

    for (const sub of subs) {
      if (sub.end.getTime() <= bar.task.start.getTime() || sub.start.getTime() >= bar.task.end.getTime()) {
        continue;
      }
      const subStartX = this.scaleService.dateToX(sub.start, range.start, cfg.columnWidth, cfg.zoomLevel);
      const subEndX = this.scaleService.dateToX(sub.end, range.start, cfg.columnWidth, cfg.zoomLevel);
      const parentStartX = bar.left;
      const parentEndX = bar.left + bar.width;
      const clipStartX = Math.max(parentStartX, subStartX);
      const clipEndX = Math.min(parentEndX, subEndX);

      if (clipEndX > clipStartX) {
        bars.push({
          subtask: sub,
          left: clipStartX - parentStartX,
          width: clipEndX - clipStartX,
        });
      }
    }
    return bars;
  }
  showRowTooltip(row: FlatRow, event: MouseEvent): void {
    this.rowTooltipData.set({ allTasks: [row.task, ...row.extraTasks] });
    this.positionRowTooltip(event);
  }
  updateRowTooltip(event: MouseEvent): void {
    if (this.rowTooltipData()) this.positionRowTooltip(event);
  }
  hideRowTooltip(): void {
    this.rowTooltipData.set(null);
  }
  toStyleStr(style: Partial<CSSStyleDeclaration>): string {
    return Object.entries(style)
      .filter(([, v]) => v != null)
      .map(([k, v]) => k.replace(/([A-Z])/g, '-$1').toLowerCase() + ':' + v)
      .join(';');
  }
  private positionRowTooltip(event: MouseEvent): void {
    const hostRect = this.elementRef.nativeElement.getBoundingClientRect();
    this.rowTooltipX.set(flipCoord(event.clientX - hostRect.left, 260, hostRect.width));
    this.rowTooltipY.set(flipCoord(event.clientY - hostRect.top, 120, hostRect.height));
  }
  private getPrimaryLabel(date: Date, zoom: ZoomLevel, locale: string): string {
    switch (zoom) {
      case ZoomLevel.Hour:
        return date.toLocaleDateString(locale, { month: 'short', day: 'numeric', year: 'numeric' });
      case ZoomLevel.Day:
      case ZoomLevel.Week:
        return date.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
      case ZoomLevel.Month:
      case ZoomLevel.Quarter:
        return date.getFullYear().toString();
      case ZoomLevel.Year:
        return '';
    }
  }
  private getSecondaryLabel(date: Date, zoom: ZoomLevel, locale: string): string {
    switch (zoom) {
      case ZoomLevel.Hour:
        return date.getHours().toString().padStart(2, '0') + ':00';
      case ZoomLevel.Day:
        return date.toLocaleDateString(locale, { weekday: 'narrow' }) + ' ' + date.getDate();
      case ZoomLevel.Week: {
        const oj = new Date(date.getFullYear(), 0, 1);
        return 'W' + Math.ceil(((date.getTime() - oj.getTime()) / 86400000 + oj.getDay() + 1) / 7);
      }
      case ZoomLevel.Month:
        return date.toLocaleDateString(locale, { month: 'short' });
      case ZoomLevel.Quarter:
        return 'Q' + (Math.floor(date.getMonth() / 3) + 1);
      case ZoomLevel.Year:
        return date.getFullYear().toString();
    }
  }
}

function flipCoord(cursor: number, size: number, viewport: number): number {
  const O = 14;
  return cursor + O + size > viewport ? cursor - size - O : cursor + O;
}
function getRowStart(row: FlatRow): Date {
  if (row.extraTasks.length === 0) return row.task.start;
  return new Date(Math.min(row.task.start.getTime(), ...row.extraTasks.map(t => t.start.getTime())));
}
function getRowEnd(row: FlatRow): Date {
  if (row.extraTasks.length === 0) return row.task.end;
  return new Date(Math.max(row.task.end.getTime(), ...row.extraTasks.map(t => t.end.getTime())));
}
