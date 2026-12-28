import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  computed,
  effect,
  inject,
  input,
  output,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NgxCoreI18nService } from 'ngx-core-components/i18n';
import type { GanttConstraintType, GanttTask } from '../models';
import { formatIsoDateKey } from '../utils/gantt-schedule.util';

@Component({
  selector: 'ngx-gantt-task-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (task()) {
      <div class="ge-backdrop" role="presentation" (click)="cancelled.emit()">
        <div
          class="ge-modal"
          [class.dark]="dark()"
          role="dialog"
          aria-modal="true"
          tabindex="-1"
          [attr.aria-label]="isNew() ? i18n().gantt.addTask : i18n().gantt.editTask"
          (click)="$event.stopPropagation()"
          (keydown.escape)="cancelled.emit()"
        >
          <header class="ge-header">
            <h3>{{ isNew() ? i18n().gantt.addTask : i18n().gantt.editTask }}</h3>
            <button type="button" class="ge-close" [attr.aria-label]="i18n().dialog.close" (click)="cancelled.emit()">
              ✕
            </button>
          </header>

          <form class="ge-body" (ngSubmit)="submit()">
            <label class="ge-field full">
              <span>Task Name</span>
              <input type="text" [(ngModel)]="name" name="name" required placeholder="Enter task name..." />
            </label>

            <div class="ge-row">
              <label class="ge-field">
                <span>Start Date</span>
                <input type="date" [(ngModel)]="startStr" name="startStr" required />
              </label>
              <label class="ge-field">
                <span>End Date</span>
                <input type="date" [(ngModel)]="endStr" name="endStr" [disabled]="isMilestone" required />
              </label>
            </div>

            <div class="ge-row">
              <label class="ge-field">
                <span>Progress ({{ progress }}%)</span>
                <input type="range" min="0" max="100" [(ngModel)]="progress" name="progress" />
              </label>
              <label class="ge-field color-field">
                <span>Bar Color</span>
                <input type="color" [(ngModel)]="color" name="color" />
              </label>
            </div>

            <div class="ge-row">
              <label class="ge-field">
                <span>Constraint</span>
                <select [(ngModel)]="constraintType" name="constraintType">
                  <option value="ASAP">As Soon As Possible (ASAP)</option>
                  <option value="SNET">Start No Earlier Than (SNET)</option>
                  <option value="FNLT">Finish No Later Than (FNLT)</option>
                  <option value="MSO">Must Start On (MSO)</option>
                  <option value="MFO">Must Finish On (MFO)</option>
                </select>
              </label>
              <label class="ge-field">
                <span>Constraint Date</span>
                <input
                  type="date"
                  [(ngModel)]="constraintDateStr"
                  name="constraintDateStr"
                  [disabled]="constraintType === 'ASAP'"
                />
              </label>
            </div>

            <div class="ge-row">
              <label class="ge-field">
                <span>Deadline Flag</span>
                <input type="date" [(ngModel)]="deadlineStr" name="deadlineStr" />
              </label>
              <label class="ge-check">
                <input type="checkbox" [(ngModel)]="isMilestone" name="isMilestone" />
                <span>◆ Mark as Milestone</span>
              </label>
            </div>

            <div class="ge-row">
              <label class="ge-field">
                <span>Assignee</span>
                <input type="text" [(ngModel)]="assigneeName" name="assigneeName" placeholder="e.g. Alice Chen" />
              </label>
              <label class="ge-field">
                <span>Allocation (%)</span>
                <input type="number" min="0" max="200" step="10" [(ngModel)]="assigneeAllocation" name="allocation" />
              </label>
            </div>

            <label class="ge-field full">
              <span>Notes</span>
              <textarea [(ngModel)]="notes" name="notes" rows="2" placeholder="Optional task notes..."></textarea>
            </label>

            <footer class="ge-footer">
              @if (!isNew()) {
                <button type="button" class="ge-btn danger" (click)="deleted.emit(task()!)">
                  {{ i18n().gantt.deleteTask }}
                </button>
              }
              <span class="ge-spacer"></span>
              <button type="button" class="ge-btn" (click)="cancelled.emit()">{{ i18n().common.cancel }}</button>
              <button type="submit" class="ge-btn primary" [disabled]="!name.trim()">
                {{ i18n().common.save }}
              </button>
            </footer>
          </form>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .ge-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1200;
        padding: 16px;
      }
      .ge-modal {
        width: min(520px, 100%);
        background: #ffffff;
        color: #0f172a;
        border: 1px solid #cbd5e1;
        border-radius: 14px;
        box-shadow: 0 24px 56px rgba(15, 23, 42, 0.25);
        overflow: hidden;
      }
      .ge-modal.dark {
        background: #1e293b;
        color: #f1f5f9;
        border-color: #334155;
      }
      .ge-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 18px;
        border-bottom: 1px solid rgba(148, 163, 184, 0.28);
      }
      .ge-header h3 {
        margin: 0;
        font-size: 15px;
        font-weight: 700;
      }
      .ge-close {
        border: none;
        background: transparent;
        color: inherit;
        font-size: 16px;
        cursor: pointer;
        padding: 4px 8px;
        border-radius: 6px;
      }
      .ge-close:hover {
        background: rgba(148, 163, 184, 0.18);
      }
      .ge-body {
        padding: 16px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .ge-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
        align-items: end;
      }
      .ge-field {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 12px;
        font-weight: 600;
      }
      .ge-field input[type='text'],
      .ge-field input[type='date'],
      .ge-field input[type='number'],
      .ge-field select,
      .ge-field textarea {
        height: 34px;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 0 10px;
        font-size: 13px;
        background: #ffffff;
        color: #0f172a;
        font-family: inherit;
      }
      .ge-field textarea {
        height: auto;
        padding: 8px 10px;
        resize: vertical;
      }
      .ge-modal.dark .ge-field input,
      .ge-modal.dark .ge-field select,
      .ge-modal.dark .ge-field textarea {
        background: #0f172a;
        border-color: #475569;
        color: #f1f5f9;
      }
      .ge-field input[type='color'] {
        height: 34px;
        width: 100%;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        background: transparent;
        cursor: pointer;
        padding: 2px;
      }
      .ge-check {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        font-weight: 600;
        padding-bottom: 8px;
        cursor: pointer;
      }
      .ge-footer {
        display: flex;
        align-items: center;
        gap: 8px;
        padding-top: 8px;
        border-top: 1px solid rgba(148, 163, 184, 0.24);
      }
      .ge-spacer {
        flex: 1;
      }
      .ge-btn {
        height: 34px;
        padding: 0 14px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: transparent;
        color: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .ge-btn.primary {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #ffffff;
      }
      .ge-btn.danger {
        color: #dc2626;
        border-color: rgba(220, 38, 38, 0.4);
      }
      .ge-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
    `,
  ],
})
export class GanttTaskEditorComponent {
  private readonly i18nService = inject(NgxCoreI18nService);
  protected readonly i18n = computed(() => this.i18nService.translations());

  readonly task = input<GanttTask | null>(null);
  readonly isNew = input<boolean>(false);
  readonly dark = input<boolean>(false);

  readonly saved = output<GanttTask>();
  readonly deleted = output<GanttTask>();
  readonly cancelled = output<void>();

  name = '';
  startStr = '';
  endStr = '';
  progress = 0;
  color = '#4a90d9';
  isMilestone = false;
  constraintType: GanttConstraintType = 'ASAP';
  constraintDateStr = '';
  deadlineStr = '';
  assigneeName = '';
  assigneeAllocation = 100;
  notes = '';

  constructor() {
    effect(() => {
      const t = this.task();
      if (!t) return;
      this.name = t.name;
      this.startStr = formatIsoDateKey(t.start);
      this.endStr = formatIsoDateKey(t.end);
      this.progress = Math.max(0, Math.min(100, Math.round(t.progress ?? 0)));
      this.color = t.color || '#4a90d9';
      this.isMilestone = !!t.isMilestone;
      this.constraintType = t.constraintType ?? 'ASAP';
      this.constraintDateStr = t.constraintDate ? formatIsoDateKey(t.constraintDate) : '';
      this.deadlineStr = t.deadline ? formatIsoDateKey(t.deadline) : '';
      const first = t.assignees?.[0];
      this.assigneeName = first?.name ?? '';
      this.assigneeAllocation = first?.allocation ?? 100;
      this.notes = t.notes ?? '';
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.task()) this.cancelled.emit();
  }

  submit(): void {
    const base = this.task();
    if (!base || !this.name.trim()) return;
    const start = this.parseDate(this.startStr, base.start);
    const rawEnd = this.isMilestone ? new Date(start) : this.parseDate(this.endStr, base.end);
    const end = rawEnd < start ? new Date(start) : rawEnd;

    const trimmedAssignee = this.assigneeName.trim();
    const assignees = trimmedAssignee
      ? [
          {
            id: base.assignees?.[0]?.id ?? trimmedAssignee.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            name: trimmedAssignee,
            allocation: Math.max(0, Number(this.assigneeAllocation) || 100),
            color: base.assignees?.[0]?.color,
          },
        ]
      : undefined;

    this.saved.emit({
      ...base,
      name: this.name.trim(),
      start,
      end,
      progress: Math.max(0, Math.min(100, Number(this.progress) || 0)),
      color: this.color,
      isMilestone: this.isMilestone,
      constraintType: this.constraintType,
      constraintDate:
        this.constraintType !== 'ASAP' && this.constraintDateStr
          ? this.parseDate(this.constraintDateStr, start)
          : undefined,
      deadline: this.deadlineStr ? this.parseDate(this.deadlineStr, end) : undefined,
      assignees,
      notes: this.notes.trim() || undefined,
    });
  }

  private parseDate(iso: string, fallback: Date): Date {
    const parts = iso.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return new Date(fallback);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
}
