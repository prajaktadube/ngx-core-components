import { ChangeDetectionStrategy, Component, TemplateRef, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { GanttSubtask, GanttTask, GanttTooltipContext } from '../models';

@Component({
  selector: 'ngx-gantt-tooltip',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (task(); as activeTask) {
      <div class="k-bar-tooltip" [class.k-tooltip-dark]="dark()" [style.left.px]="x()" [style.top.px]="y()">
        @if (tooltipTemplate(); as tpl) {
          <ng-container
            *ngTemplateOutlet="tpl; context: { $implicit: { task: activeTask, subtask: subtask() ?? undefined } }"
          />
        } @else {
          <div class="k-bar-tooltip-title">{{ activeTask.name }}</div>
          @if (subtask(); as sub) {
            <div class="k-bar-tooltip-row">
              <span class="k-bar-tooltip-label">Subtask</span><span class="k-bar-tooltip-value">{{ sub.name }}</span>
            </div>
            <div class="k-bar-tooltip-row">
              <span class="k-bar-tooltip-label">Start</span
              ><span class="k-bar-tooltip-value">{{ formatDateFn()(sub.start) }}</span>
            </div>
            <div class="k-bar-tooltip-row">
              <span class="k-bar-tooltip-label">End</span
              ><span class="k-bar-tooltip-value">{{ formatDateFn()(sub.end) }}</span>
            </div>
            @if (sub.progress !== null && sub.progress !== undefined) {
              <div class="k-bar-tooltip-row">
                <span class="k-bar-tooltip-label">Progress</span
                ><span class="k-bar-tooltip-value">{{ sub.progress }}%</span>
              </div>
            }
          } @else {
            <div class="k-bar-tooltip-row">
              <span class="k-bar-tooltip-label">Start</span
              ><span class="k-bar-tooltip-value">{{ formatDateFn()(activeTask.start) }}</span>
            </div>
            <div class="k-bar-tooltip-row">
              <span class="k-bar-tooltip-label">End</span
              ><span class="k-bar-tooltip-value">{{ formatDateFn()(activeTask.end) }}</span>
            </div>
            <div class="k-bar-tooltip-row">
              <span class="k-bar-tooltip-label">Progress</span
              ><span class="k-bar-tooltip-value">{{ activeTask.progress }}%</span>
            </div>
            @if (showCriticalPath()) {
              <div class="k-bar-tooltip-row">
                <span class="k-bar-tooltip-label">Slack</span>
                <span
                  class="k-bar-tooltip-value"
                  [style.color]="isCriticalFn()(activeTask.id) ? 'var(--k-danger, #ff6358)' : 'inherit'"
                >
                  {{ isCriticalFn()(activeTask.id) ? '0 days (Critical)' : slackDaysFn()(activeTask.id) + ' days' }}
                </span>
              </div>
            }
          }
        }
      </div>
    }

    @if (rowTasks(); as tasks) {
      <div
        class="k-bar-tooltip k-row-tooltip"
        [class.k-tooltip-dark]="dark()"
        [style.left.px]="rowX()"
        [style.top.px]="rowY()"
      >
        <div class="k-bar-tooltip-title">Tasks in this row</div>
        @for (t of tasks; track t.id) {
          <div class="k-row-tooltip-task">
            <span class="k-row-tooltip-dot" [style.background]="t.color || '#4a90d9'"></span>
            <span class="k-row-tooltip-name">{{ t.name }}</span>
            <span class="k-bar-tooltip-value">{{ t.progress }}%</span>
          </div>
        }
      </div>
    }
  `,
  styles: [
    `
      @keyframes k-tooltip-fadein {
        from {
          opacity: 0;
          transform: translateY(4px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      .k-bar-tooltip {
        position: absolute;
        z-index: 9999;
        background: var(--ngx-gantt-tooltip-bg, #2d3748);
        color: var(--ngx-gantt-tooltip-text, #ffffff);
        border-radius: 6px;
        padding: 10px 14px;
        min-width: 180px;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.22);
        pointer-events: none;
        font-size: 12px;
        line-height: 1.5;
        animation: k-tooltip-fadein 0.15s ease;
      }
      .k-bar-tooltip.k-tooltip-dark,
      :host-context(.dark-theme) .k-bar-tooltip {
        background: var(--ngx-gantt-tooltip-bg, #111827);
        color: var(--ngx-gantt-tooltip-text, #f3f4f6);
      }
      .k-bar-tooltip-title {
        font-weight: 700;
        font-size: 13px;
        margin-bottom: 6px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 220px;
      }
      .k-bar-tooltip-row {
        display: flex;
        gap: 12px;
        margin-top: 3px;
      }
      .k-bar-tooltip-label {
        color: var(--ngx-gantt-tooltip-label, rgba(255, 255, 255, 0.65));
        white-space: nowrap;
        min-width: 60px;
        flex-shrink: 0;
      }
      .k-bar-tooltip-value {
        font-weight: 500;
        white-space: nowrap;
        text-align: right;
        margin-left: auto;
      }
      .k-row-tooltip {
        min-width: 240px;
      }
      .k-row-tooltip-task {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 5px;
        padding-top: 5px;
        border-top: 1px solid rgba(255, 255, 255, 0.12);
      }
      .k-row-tooltip-task:first-of-type {
        border-top: none;
      }
      .k-row-tooltip-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .k-row-tooltip-name {
        flex: 1;
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    `,
  ],
})
export class GanttTooltipComponent {
  readonly task = input<GanttTask | null>(null);
  readonly subtask = input<GanttSubtask | null>(null);
  readonly x = input<number>(0);
  readonly y = input<number>(0);
  readonly rowTasks = input<GanttTask[] | null>(null);
  readonly rowX = input<number>(0);
  readonly rowY = input<number>(0);
  readonly showCriticalPath = input<boolean>(false);
  readonly dark = input<boolean>(false);
  readonly tooltipTemplate = input<TemplateRef<{ $implicit: GanttTooltipContext }> | null>(null);
  readonly formatDateFn = input.required<(date: Date) => string>();
  readonly isCriticalFn = input.required<(taskId: string) => boolean>();
  readonly slackDaysFn = input.required<(taskId: string) => number>();
}
