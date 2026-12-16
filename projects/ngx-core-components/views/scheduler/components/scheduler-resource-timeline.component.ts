import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  TemplateRef,
  computed,
  input,
  output,
  signal,
} from '@angular/core';
import type {
  SchedulerEvent,
  SchedulerEventChangeEvent,
  SchedulerResource,
  SchedulerSlotClickEvent,
  SchedulerSlotRangeSelectEvent,
} from '../models';

export interface TimelineSlot {
  hour: number;
  minute: number;
  key: string;
}

export interface TimelineResolvedEvent {
  id: string;
  event: SchedulerEvent;
  start: Date;
  end: Date;
}

interface TimelineEventLayout extends TimelineResolvedEvent {
  left: number;
  width: number;
  topPx: number;
  heightPx: number;
}

interface TimelineRowModel {
  key: string;
  resource?: SchedulerResource;
  label: string;
  description: string;
  layouts: TimelineEventLayout[];
  rowHeightPx: number;
}

interface TimelineResizeState {
  event: SchedulerEvent;
  edge: 'start' | 'end';
  start: Date;
  end: Date;
  originX: number;
  slotWidthPx: number;
}

const LANE_HEIGHT_PX = 44;
const ROW_PADDING_PX = 14;
const MIN_ROW_HEIGHT_PX = 72;

@Component({
  selector: 'ngx-scheduler-resource-timeline',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="timeline-container" [style.min-width.px]="210 + hours().length * 128">
      <!-- Sticky Top Time Header -->
      <div class="timeline-header-row">
        <div class="timeline-resource-corner">
          <span class="corner-title">Team</span>
          <span class="corner-count">{{ rows().length }}</span>
        </div>
        <div
          class="timeline-hours-strip"
          [style.grid-template-columns]="'repeat(' + hours().length + ', minmax(0, 1fr))'"
        >
          @for (h of hours(); track h) {
            <div class="timeline-hour-cell" [class.non-business-hour]="isNonBusinessHour(h)">
              <span>{{ formatHour(h) }}</span>
            </div>
          }
        </div>
      </div>

      <!-- All-Day Events Banner (if present) -->
      @if (allDayEvents().length > 0) {
        <div class="timeline-allday-row">
          <div class="timeline-allday-label">{{ allDayLabel() }}</div>
          <div class="timeline-allday-pills">
            @for (evt of allDayEvents(); track evt.id) {
              <div
                class="all-day-pill"
                [class.meeting]="evt.event.category === 'meeting'"
                [class.task]="evt.event.category === 'task'"
                [class.important]="evt.event.category === 'important'"
                [class.warning]="evt.event.category === 'warning'"
                [class.milestone]="evt.event.category === 'milestone'"
                [class.personal]="evt.event.category === 'personal'"
                [class.completed]="evt.event.completed"
                [ngStyle]="getEventStyles(evt.event)"
                role="button"
                tabindex="0"
                (click)="eventClick.emit(evt.event); $event.stopPropagation()"
                (keydown.enter)="eventClick.emit(evt.event); $event.stopPropagation()"
                [title]="evt.event.title"
              >
                @if (evt.event.category === 'task') {
                  <input
                    type="checkbox"
                    class="task-completion-checkbox"
                    [checked]="evt.event.completed || false"
                    (click)="$event.stopPropagation()"
                    (change)="toggleTaskCompletion(evt.event, $event)"
                  />
                }
                <span class="all-day-pill-title">
                  {{ evt.event.title }}
                  @if (evt.event.resourceId; as resId) {
                    <span class="all-day-pill-resource">· {{ getResourceName(resId) }}</span>
                  }
                </span>
                <button
                  class="event-delete-btn inline-del"
                  type="button"
                  aria-label="Delete event"
                  (click)="onDelete(evt.event, $event)"
                >
                  <svg class="delete-icon-svg" viewBox="0 0 24 24">
                    <path
                      fill="currentColor"
                      d="M19 4h-3.5l-1-1h-5l-1 1H5v2h14V4zM6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12z"
                    />
                  </svg>
                </button>
              </div>
            }
          </div>
        </div>
      }

      <!-- Vertical Team Rows x Horizontal Hours Grid -->
      <div class="timeline-rows-body">
        @for (row of rows(); track row.key) {
          <div class="timeline-row" [style.min-height.px]="row.rowHeightPx">
            <!-- Sticky Left Resource Header -->
            <div class="timeline-resource-cell">
              <div class="resource-header-card">
                @if (row.resource?.avatarUrl) {
                  <img [src]="row.resource!.avatarUrl" [alt]="row.label" class="resource-avatar" />
                } @else {
                  <div
                    class="resource-initials"
                    [style.background-color]="row.resource?.color || 'var(--primary-color, #4f46e5)'"
                  >
                    {{ getInitials(row.label) }}
                  </div>
                }
                <div class="resource-info">
                  <span class="resource-name" [title]="row.label">{{ row.label }}</span>
                  <span class="resource-desc" [title]="row.description">{{ row.description }}</span>
                </div>
              </div>
            </div>

            <!-- Horizontal Hours Track -->
            <div #trackRef class="timeline-row-track" [style.height.px]="row.rowHeightPx">
              <!-- Slot Columns Overlay -->
              <div
                class="timeline-slots-grid"
                [style.grid-template-columns]="'repeat(' + timeSlots().length + ', minmax(0, 1fr))'"
              >
                @for (slot of timeSlots(); track slot.key) {
                  <div
                    class="timeline-slot-cell"
                    [class.hour-start]="slot.minute === 0"
                    [class.non-business-slot]="isNonBusinessHour(slot.hour)"
                    role="button"
                    tabindex="0"
                    (click)="clickSlot(slot.hour, slot.minute, row.resource?.id)"
                    (keydown.enter)="clickSlot(slot.hour, slot.minute, row.resource?.id)"
                    (pointerdown)="onSlotPointerDown($event, slot.hour, slot.minute, row.resource?.id)"
                    (pointerenter)="onSlotPointerEnter(slot.hour, slot.minute, row.resource?.id)"
                    (dragover)="onSlotDragOver($event)"
                    (drop)="onSlotDrop($event, slot.hour, slot.minute, row.resource?.id)"
                  ></div>
                }
              </div>

              <!-- Live Current Time Vertical Indicator -->
              @if (isToday() && currentTimePct() !== null) {
                <div class="current-time-vline" [style.left.%]="currentTimePct()">
                  <div class="vline-dot"></div>
                </div>
              }

              <!-- Horizontal Drag-to-Create Preview -->
              @if (getDragPreviewForRow(row.resource?.id); as preview) {
                <div class="timeline-drag-preview" [style.left.%]="preview.left" [style.width.%]="preview.width">
                  <div class="preview-inner">
                    <svg class="plus-icon-svg" viewBox="0 0 24 24">
                      <path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                    </svg>
                    <span>Create Event</span>
                  </div>
                </div>
              }

              <!-- Horizontal Event Bars -->
              @for (layout of row.layouts; track layout.id) {
                <div
                  class="timeline-event-card"
                  [class.meeting]="layout.event.category === 'meeting'"
                  [class.task]="layout.event.category === 'task'"
                  [class.important]="layout.event.category === 'important'"
                  [class.warning]="layout.event.category === 'warning'"
                  [class.milestone]="layout.event.category === 'milestone'"
                  [class.personal]="layout.event.category === 'personal'"
                  [class.completed]="layout.event.completed"
                  [style.left.%]="layout.left"
                  [style.width.%]="layout.width"
                  [style.top.px]="layout.topPx"
                  [style.height.px]="layout.heightPx"
                  [ngStyle]="getEventStyles(layout.event)"
                  draggable="true"
                  (dragstart)="onEventDragStart($event, layout)"
                  (dragend)="onEventDragEnd()"
                  (click)="eventClick.emit(layout.event); $event.stopPropagation()"
                  (keydown.enter)="eventClick.emit(layout.event); $event.stopPropagation()"
                  [title]="eventTitle(layout)"
                  tabindex="0"
                >
                  <button
                    class="resize-handle resize-left"
                    type="button"
                    aria-label="Resize event start"
                    (click)="$event.stopPropagation()"
                    (pointerdown)="startResize($event, layout, 'start', trackRef)"
                  ></button>

                  @if (eventTemplate()) {
                    <ng-container
                      *ngTemplateOutlet="
                        eventTemplate()!;
                        context: { $implicit: layout.event, event: layout.event, layout: layout }
                      "
                    />
                  } @else {
                    <div class="event-color-bar"></div>
                    @if (layout.event.category === 'task') {
                      <input
                        type="checkbox"
                        class="task-completion-checkbox"
                        [checked]="layout.event.completed || false"
                        (click)="$event.stopPropagation()"
                        (change)="toggleTaskCompletion(layout.event, $event)"
                      />
                    }
                    <div class="timeline-event-content">
                      <div class="event-title-row">
                        <span class="event-title">{{ layout.event.title }}</span>
                        @if (layout.event.recurrence) {
                          <svg class="recurrence-icon-svg" viewBox="0 0 24 24" title="Recurring series">
                            <path
                              fill="currentColor"
                              d="M12 6v3l4-4-4-4v3c-4.42 0-8 3.58-8 8 0 1.57.46 3.03 1.24 4.26L4.7 18.7c-1.07-1.63-1.7-3.6-1.7-5.7 0-5.52 4.48-10 10-10zm7.76 5.74L18.3 10.3c1.07 1.63 1.7 3.6 1.7 5.7 0 5.52-4.48 10-10 10v-3l-4 4 4 4v-3c4.42 0 8-3.58 8-8 0-1.57-.46-3.03-1.24-4.26z"
                            />
                          </svg>
                        }
                      </div>
                      <span class="event-time">{{ formatEventTime(layout.start, layout.end) }}</span>
                    </div>
                    <button
                      class="event-delete-btn"
                      type="button"
                      aria-label="Delete event"
                      (click)="onDelete(layout.event, $event)"
                    >
                      <svg class="delete-icon-svg" viewBox="0 0 24 24">
                        <path
                          fill="currentColor"
                          d="M19 4h-3.5l-1-1h-5l-1 1H5v2h14V4zM6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12z"
                        />
                      </svg>
                    </button>
                  }

                  <button
                    class="resize-handle resize-right"
                    type="button"
                    aria-label="Resize event end"
                    (click)="$event.stopPropagation()"
                    (pointerdown)="startResize($event, layout, 'end', trackRef)"
                  ></button>
                </div>
              }
            </div>
          </div>
        }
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
      :host {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
      }
      .timeline-container {
        display: flex;
        flex-direction: column;
        flex: 1;
        width: 100%;
      }
      .timeline-header-row {
        display: flex;
        position: sticky;
        top: 0;
        z-index: 20;
        background: var(--border-light, #f8fafc);
        border-bottom: 1px solid var(--border-color, #e2e8f0);
      }
      .timeline-resource-corner {
        width: 210px;
        flex-shrink: 0;
        position: sticky;
        left: 0;
        z-index: 25;
        background: var(--border-light, #f8fafc);
        border-right: 1px solid var(--border-color, #e2e8f0);
        padding: 10px 14px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .corner-title {
        font-size: 11px;
        font-weight: 750;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        color: var(--text-secondary, #64748b);
      }
      .corner-count {
        font-size: 11px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(79, 70, 229, 0.1);
        color: var(--primary-color, #4f46e5);
      }
      .timeline-hours-strip {
        flex: 1;
        display: grid;
      }
      .timeline-hour-cell {
        min-width: 128px;
        padding: 10px 8px;
        font-size: 11px;
        font-weight: 650;
        color: var(--text-secondary, #64748b);
        border-right: 1px solid var(--border-color, #e2e8f0);
        text-align: left;
        white-space: nowrap;
      }
      .timeline-hour-cell:last-child {
        border-right: none;
      }
      .timeline-allday-row {
        display: flex;
        background: var(--border-light, #f8fafc);
        border-bottom: 1px solid var(--border-color, #e2e8f0);
        z-index: 15;
      }
      .timeline-allday-label {
        width: 210px;
        flex-shrink: 0;
        position: sticky;
        left: 0;
        z-index: 18;
        background: var(--border-light, #f8fafc);
        border-right: 1px solid var(--border-color, #e2e8f0);
        padding: 8px 14px;
        font-size: 10px;
        font-weight: 750;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--text-secondary, #64748b);
        display: flex;
        align-items: center;
      }
      .timeline-allday-pills {
        flex: 1;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        padding: 6px 10px;
      }
      .all-day-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border-radius: 6px;
        padding: 4px 8px;
        font-size: 11px;
        font-weight: 650;
        cursor: pointer;
        border: 1px solid transparent;
        max-width: 260px;
      }
      .all-day-pill.completed .all-day-pill-title {
        text-decoration: line-through;
        opacity: 0.65;
      }
      .all-day-pill-title {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .all-day-pill-resource {
        opacity: 0.78;
        font-weight: 500;
      }
      .timeline-rows-body {
        display: flex;
        flex-direction: column;
        flex: 1;
      }
      .timeline-row {
        display: flex;
        border-bottom: 1px solid var(--border-light, #e2e8f0);
      }
      .timeline-row:last-child {
        border-bottom: none;
      }
      .timeline-resource-cell {
        width: 210px;
        flex-shrink: 0;
        position: sticky;
        left: 0;
        z-index: 14;
        background: var(--bg-secondary, #ffffff);
        border-right: 1px solid var(--border-color, #e2e8f0);
        display: flex;
        align-items: center;
        padding: 10px 12px;
      }
      .resource-header-card {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        min-width: 0;
      }
      .resource-avatar {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        object-fit: cover;
        flex-shrink: 0;
        border: 2px solid var(--border-light, #e2e8f0);
      }
      .resource-initials {
        width: 34px;
        height: 34px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 750;
        color: #ffffff;
        flex-shrink: 0;
      }
      .resource-info {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .resource-name {
        font-size: 13px;
        font-weight: 700;
        color: var(--text-primary, #0f172a);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .resource-desc {
        font-size: 11px;
        color: var(--text-secondary, #64748b);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .timeline-row-track {
        flex: 1;
        position: relative;
        background: var(--bg-secondary, #ffffff);
      }
      .timeline-slots-grid {
        position: absolute;
        inset: 0;
        display: grid;
        z-index: 1;
      }
      .timeline-slot-cell {
        border-right: 1px dashed var(--border-light, #f1f5f9);
        height: 100%;
        cursor: cell;
        transition: background 0.12s;
      }
      .timeline-slot-cell.hour-start {
        border-left: 1px solid var(--border-light, #e2e8f0);
      }
      .timeline-slot-cell.hour-start:first-child {
        border-left: none;
      }
      .timeline-slot-cell:last-child {
        border-right: none;
      }
      .timeline-slot-cell:hover {
        background: rgba(79, 70, 229, 0.03);
      }
      .timeline-slot-cell.non-business-slot {
        background: rgba(148, 163, 184, 0.05);
      }
      .current-time-vline {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 2px;
        background: #ef4444;
        z-index: 12;
        pointer-events: none;
      }
      .vline-dot {
        position: absolute;
        top: -3px;
        left: -3px;
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #ef4444;
      }
      .timeline-drag-preview {
        position: absolute;
        top: 8px;
        bottom: 8px;
        border: 2px dashed var(--primary-color, #4f46e5);
        border-radius: 8px;
        background: rgba(79, 70, 229, 0.08);
        z-index: 6;
        pointer-events: none;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      .preview-inner {
        display: flex;
        align-items: center;
        gap: 5px;
        color: var(--primary-color, #4f46e5);
        font-size: 11px;
        font-weight: 700;
        background: #ffffff;
        padding: 3px 9px;
        border-radius: 999px;
        white-space: nowrap;
      }
      .plus-icon-svg {
        width: 14px;
        height: 14px;
      }
      .timeline-event-card {
        position: absolute;
        border-radius: 6px;
        padding: 4px 10px;
        font-size: 12px;
        display: flex;
        align-items: center;
        gap: 7px;
        z-index: 5;
        cursor: grab;
        border: 1px solid transparent;
        box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
        overflow: hidden;
        transition: transform 0.15s;
        outline: none;
      }
      .timeline-event-card:hover {
        transform: translateY(-1px);
        box-shadow: 0 4px 8px -2px rgba(15, 23, 42, 0.12);
        z-index: 10;
      }
      .timeline-event-card.completed .event-title {
        text-decoration: line-through;
        opacity: 0.65;
      }
      .event-color-bar {
        width: 3px;
        height: 70%;
        border-radius: 2px;
        background: currentColor;
        flex-shrink: 0;
      }
      .timeline-event-content {
        display: flex;
        flex-direction: column;
        min-width: 0;
        flex: 1;
        gap: 1px;
      }
      .event-title-row {
        display: flex;
        align-items: center;
        gap: 4px;
        min-width: 0;
      }
      .event-title {
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .event-time {
        font-size: 10px;
        opacity: 0.82;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .recurrence-icon-svg {
        width: 12px;
        height: 12px;
        flex-shrink: 0;
        opacity: 0.7;
      }
      .task-completion-checkbox {
        width: 13px;
        height: 13px;
        margin: 0;
        cursor: pointer;
        flex-shrink: 0;
        accent-color: var(--primary-color, #4f46e5);
      }
      .event-delete-btn {
        border: none;
        background: rgba(255, 255, 255, 0.8);
        border-radius: 4px;
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        color: #ef4444;
        opacity: 0;
        flex-shrink: 0;
        transition: opacity 0.15s;
      }
      .event-delete-btn.inline-del {
        width: 16px;
        height: 16px;
      }
      .timeline-event-card:hover .event-delete-btn,
      .all-day-pill:hover .event-delete-btn {
        opacity: 1;
      }
      .delete-icon-svg {
        width: 12px;
        height: 12px;
      }
      .resize-handle {
        position: absolute;
        top: 0;
        bottom: 0;
        width: 7px;
        border: 0;
        background: transparent;
        cursor: ew-resize;
        z-index: 8;
        padding: 0;
      }
      .resize-left {
        left: 0;
      }
      .resize-right {
        right: 0;
      }
      .meeting {
        background-color: var(--ngx-schedule-meeting-bg, rgba(59, 130, 246, 0.08));
        border-color: var(--ngx-schedule-meeting-border, rgba(59, 130, 246, 0.18));
        color: var(--ngx-schedule-meeting-text, #2563eb);
        border-left: 4px solid #3b82f6 !important;
      }
      .task {
        background-color: var(--ngx-schedule-task-bg, rgba(16, 185, 129, 0.08));
        border-color: var(--ngx-schedule-task-border, rgba(16, 185, 129, 0.18));
        color: var(--ngx-schedule-task-text, #059669);
        border-left: 4px solid #10b981 !important;
      }
      .important {
        background-color: var(--ngx-schedule-important-bg, rgba(239, 68, 68, 0.08));
        border-color: var(--ngx-schedule-important-border, rgba(239, 68, 68, 0.18));
        color: var(--ngx-schedule-important-text, #dc2626);
        border-left: 4px solid #ef4444 !important;
      }
      .warning {
        background-color: var(--ngx-schedule-warning-bg, rgba(245, 158, 11, 0.08));
        border-color: var(--ngx-schedule-warning-border, rgba(245, 158, 11, 0.18));
        color: var(--ngx-schedule-warning-text, #d97706);
        border-left: 4px solid #f59e0b !important;
      }
      .milestone {
        background-color: var(--ngx-schedule-milestone-bg, rgba(139, 92, 246, 0.08));
        border-color: var(--ngx-schedule-milestone-border, rgba(139, 92, 246, 0.18));
        color: var(--ngx-schedule-milestone-text, #7c3aed);
        border-left: 4px solid #8b5cf6 !important;
      }
      .personal {
        background-color: var(--ngx-schedule-personal-bg, rgba(20, 184, 166, 0.08));
        border-color: var(--ngx-schedule-personal-border, rgba(20, 184, 166, 0.18));
        color: var(--ngx-schedule-personal-text, #0d9488);
        border-left: 4px solid #14b8a6 !important;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-header-row,
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-resource-corner,
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-allday-row,
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-allday-label {
        background: #1e293b;
        border-color: #334155;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-resource-cell,
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-row-track {
        background: #0f172a;
        border-color: #1e293b;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-row,
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-hour-cell,
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-slot-cell.hour-start {
        border-color: #1e293b;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-slot-cell {
        border-right-color: rgba(51, 65, 85, 0.4);
      }
      :host-context(.ngx-scheduler-wrapper.dark) .resource-name {
        color: #f8fafc;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .corner-title,
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-hour-cell,
      :host-context(.ngx-scheduler-wrapper.dark) .timeline-allday-label,
      :host-context(.ngx-scheduler-wrapper.dark) .resource-desc {
        color: #94a3b8;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .corner-count {
        background: rgba(99, 102, 241, 0.2);
        color: #a5b4fc;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .event-delete-btn {
        background: rgba(15, 23, 42, 0.75);
        color: #f87171;
      }
      :host-context(.ngx-scheduler-wrapper.dark) .preview-inner {
        background: #0f172a;
        color: #818cf8;
      }
    `,
  ],
})
export class SchedulerResourceTimelineComponent {
  activeDate = input.required<Date>();
  resources = input.required<SchedulerResource[]>();
  timedEvents = input.required<TimelineResolvedEvent[]>();
  allDayEvents = input.required<TimelineResolvedEvent[]>();
  hours = input.required<number[]>();
  timeSlots = input.required<TimelineSlot[]>();
  startRangeHour = input.required<number>();
  endRangeHour = input.required<number>();
  businessHoursStart = input.required<number>();
  businessHoursEnd = input.required<number>();
  slotMinutes = input.required<number>();
  enableDragToCreate = input<boolean>(true);
  currentTimePct = input<number | null>(null);
  isToday = input<boolean>(false);
  timeZone = input<string | undefined>(undefined);
  allDayLabel = input<string>('All Day');
  eventTemplate = input<TemplateRef<any> | null>(null);

  eventClick = output<SchedulerEvent>();
  slotClick = output<SchedulerSlotClickEvent>();
  slotRangeSelect = output<SchedulerSlotRangeSelectEvent>();
  eventTimeChange = output<SchedulerEventChangeEvent>();
  eventDelete = output<SchedulerEvent>();

  dragSelectStart = signal<{ hour: number; minute: number; resourceId?: string } | null>(null);
  dragSelectCurrent = signal<{ hour: number; minute: number; resourceId?: string } | null>(null);
  private activeDragEvent = signal<TimelineResolvedEvent | null>(null);
  private resizeState: TimelineResizeState | null = null;

  rows = computed<TimelineRowModel[]>(() => {
    const resList = this.resources();
    const events = this.timedEvents();
    const validIds = new Set(resList.map(r => r.id));

    const result: TimelineRowModel[] = resList.map(res => {
      const resEvents = events.filter(e => e.event.resourceId === res.id);
      return this.buildRow(res.id, res, res.name, res.description || 'Team Member', resEvents);
    });

    const unassigned = events.filter(e => !e.event.resourceId || !validIds.has(e.event.resourceId));
    if (unassigned.length > 0) {
      result.push(this.buildRow('__unassigned__', undefined, 'Unassigned', 'Open queue', unassigned));
    }
    return result;
  });

  private buildRow(
    key: string,
    resource: SchedulerResource | undefined,
    label: string,
    description: string,
    events: TimelineResolvedEvent[]
  ): TimelineRowModel {
    const sorted = [...events].sort((a, b) => a.start.getTime() - b.start.getTime());
    const laneEnds: Date[] = [];
    const totalHours = Math.max(1, this.endRangeHour() - this.startRangeHour());
    const startRange = this.startRangeHour();

    const placements = sorted.map(item => {
      let lane = laneEnds.findIndex(end => item.start >= end);
      if (lane === -1) {
        lane = laneEnds.length;
        laneEnds.push(item.end);
      } else {
        laneEnds[lane] = item.end;
      }
      return { item, lane };
    });

    const layouts: TimelineEventLayout[] = placements.map(({ item, lane }) => {
      const startHour = item.start.getHours() + item.start.getMinutes() / 60;
      const endHour = item.end.getHours() + item.end.getMinutes() / 60;
      const rawLeft = ((startHour - startRange) / totalHours) * 100;
      const left = Math.max(0, Math.min(100, rawLeft));
      const rawWidth = ((endHour - Math.max(startHour, startRange)) / totalHours) * 100;
      const width = Math.max(3, Math.min(100 - left, rawWidth));

      return {
        ...item,
        left,
        width,
        topPx: 7 + lane * LANE_HEIGHT_PX,
        heightPx: LANE_HEIGHT_PX - 6,
      };
    });

    const laneCount = Math.max(1, laneEnds.length);
    return {
      key,
      resource,
      label,
      description,
      layouts,
      rowHeightPx: Math.max(MIN_ROW_HEIGHT_PX, laneCount * LANE_HEIGHT_PX + ROW_PADDING_PX),
    };
  }

  isNonBusinessHour(hour: number): boolean {
    return hour < this.businessHoursStart() || hour >= this.businessHoursEnd();
  }

  formatHour(hour: number): string {
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hr = hour % 12 === 0 ? 12 : hour % 12;
    return `${hr} ${ampm}`;
  }

  formatDate(date: Date, options: Intl.DateTimeFormatOptions): string {
    try {
      return new Intl.DateTimeFormat('en-US', { ...options, timeZone: this.timeZone() }).format(date);
    } catch {
      return new Intl.DateTimeFormat('en-US', options).format(date);
    }
  }

  formatEventTime(start: Date, end: Date): string {
    return `${this.formatDate(start, { hour: 'numeric', minute: '2-digit' })} - ${this.formatDate(end, { hour: 'numeric', minute: '2-digit' })}`;
  }

  eventTitle(layout: TimelineEventLayout): string {
    const description = layout.event.description ? ` (${layout.event.description})` : '';
    return `${layout.event.title}${description}`;
  }

  getInitials(name: string): string {
    if (!name) return '';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }

  getResourceName(resourceId: string): string {
    return this.resources().find(r => r.id === resourceId)?.name ?? '';
  }

  getEventStyles(event: SchedulerEvent): Record<string, string> {
    const styles: Record<string, string> = {};
    if (event.color) {
      const color = event.color;
      if (color.startsWith('#')) {
        styles['background-color'] = `${color}14`;
        styles['border-color'] = `${color}33`;
        styles['color'] = color;
        styles['border-left'] = `4px solid ${color}`;
      } else {
        styles['background-color'] = color;
        styles['color'] = '#ffffff';
      }
    }
    return styles;
  }

  clickSlot(hour: number, minute: number, resourceId?: string): void {
    const date = new Date(this.activeDate());
    date.setHours(hour, minute, 0, 0);
    this.slotClick.emit({ date, hour, minute, resourceId });
  }

  onDelete(event: SchedulerEvent, e: MouseEvent): void {
    e.stopPropagation();
    this.eventDelete.emit(event);
  }

  toggleTaskCompletion(event: SchedulerEvent, e: Event): void {
    const isChecked = (e.target as HTMLInputElement).checked;
    this.eventTimeChange.emit({
      event: { ...event, completed: isChecked },
      start: event.start,
      end: event.end,
    });
  }

  onSlotPointerDown(event: PointerEvent, hour: number, minute: number, resourceId?: string): void {
    if (!this.enableDragToCreate() || event.button !== 0) return;
    if ((event.target as HTMLElement).closest('.timeline-event-card')) return;
    event.preventDefault();
    this.dragSelectStart.set({ hour, minute, resourceId });
    this.dragSelectCurrent.set({ hour, minute, resourceId });
  }

  onSlotPointerEnter(hour: number, minute: number, resourceId?: string): void {
    const start = this.dragSelectStart();
    if (!start || start.resourceId !== resourceId) return;
    this.dragSelectCurrent.set({ hour, minute, resourceId });
  }

  @HostListener('window:pointerup', ['$event'])
  onWindowPointerUp(event: PointerEvent): void {
    if (this.resizeState) {
      const state = this.resizeState;
      const deltaSlots = Math.round((event.clientX - state.originX) / state.slotWidthPx);
      const deltaMs = deltaSlots * this.slotMinutes() * 60 * 1000;
      const minDuration = this.slotMinutes() * 60 * 1000;
      let start = new Date(state.start);
      let end = new Date(state.end);

      if (state.edge === 'start') {
        start = new Date(Math.min(state.start.getTime() + deltaMs, state.end.getTime() - minDuration));
      } else {
        end = new Date(Math.max(state.end.getTime() + deltaMs, state.start.getTime() + minDuration));
      }

      this.eventTimeChange.emit({
        event: state.event,
        start,
        end,
        occurrenceStart: state.start,
        occurrenceEnd: state.end,
      });
      this.resizeState = null;
      return;
    }

    const start = this.dragSelectStart();
    const current = this.dragSelectCurrent();
    if (start && current) {
      const baseDate = new Date(this.activeDate());
      const startMinutes = start.hour * 60 + start.minute;
      const currentMinutes = current.hour * 60 + current.minute;
      const minMinutes = Math.min(startMinutes, currentMinutes);
      const maxMinutes = Math.max(startMinutes, currentMinutes) + this.slotMinutes();

      const startDate = new Date(baseDate);
      startDate.setHours(Math.floor(minMinutes / 60), minMinutes % 60, 0, 0);

      const endDate = new Date(baseDate);
      endDate.setHours(Math.floor(maxMinutes / 60), maxMinutes % 60, 0, 0);

      this.slotRangeSelect.emit({ start: startDate, end: endDate, resourceId: start.resourceId });
      this.dragSelectStart.set(null);
      this.dragSelectCurrent.set(null);
    }
  }

  @HostListener('window:pointercancel')
  cancelDragOrResize(): void {
    this.resizeState = null;
    this.dragSelectStart.set(null);
    this.dragSelectCurrent.set(null);
  }

  getDragPreviewForRow(resourceId?: string): { left: number; width: number } | null {
    const start = this.dragSelectStart();
    const current = this.dragSelectCurrent();
    if (!start || !current || start.resourceId !== resourceId) return null;

    const startMinutes = start.hour * 60 + start.minute;
    const currentMinutes = current.hour * 60 + current.minute;
    const minMinutes = Math.min(startMinutes, currentMinutes);
    const maxMinutes = Math.max(startMinutes, currentMinutes) + this.slotMinutes();

    const startRange = this.startRangeHour();
    const totalHours = Math.max(1, this.endRangeHour() - startRange);
    const left = ((minMinutes / 60 - startRange) / totalHours) * 100;
    const width = ((maxMinutes / 60 - minMinutes / 60) / totalHours) * 100;

    return {
      left: Math.max(0, Math.min(100, left)),
      width: Math.max(2, Math.min(100 - left, width)),
    };
  }

  onEventDragStart(event: DragEvent, layout: TimelineEventLayout): void {
    this.activeDragEvent.set(layout);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', layout.event.id);
    }
  }

  onEventDragEnd(): void {
    this.activeDragEvent.set(null);
  }

  onSlotDragOver(event: DragEvent): void {
    if (this.activeDragEvent()) event.preventDefault();
  }

  onSlotDrop(event: DragEvent, hour: number, minute: number, resourceId?: string): void {
    event.preventDefault();
    const dragged = this.activeDragEvent();
    if (!dragged) return;

    const duration = dragged.end.getTime() - dragged.start.getTime();
    const start = new Date(this.activeDate());
    start.setHours(hour, minute, 0, 0);
    const end = new Date(start.getTime() + duration);

    const updatedEvent = { ...dragged.event };
    updatedEvent.resourceId = resourceId;

    this.eventTimeChange.emit({
      event: updatedEvent,
      start,
      end,
      occurrenceStart: dragged.start,
      occurrenceEnd: dragged.end,
    });
    this.activeDragEvent.set(null);
  }

  startResize(event: PointerEvent, layout: TimelineEventLayout, edge: 'start' | 'end', trackEl: HTMLElement): void {
    event.preventDefault();
    event.stopPropagation();
    const trackWidth = trackEl.getBoundingClientRect().width;
    const slotWidthPx = Math.max(8, trackWidth / Math.max(1, this.timeSlots().length));
    this.resizeState = {
      event: layout.event,
      edge,
      start: layout.start,
      end: layout.end,
      originX: event.clientX,
      slotWidthPx,
    };
  }
}
