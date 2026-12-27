import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import type { KanbanAgentActionType, KanbanCard, KanbanColumn } from '../models';

@Component({
  selector: 'ngx-kanban-card',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="k-card-inner" [class.dark]="dark()" [class.is-agent-live]="isLiveRunning()">
      <!-- Top Bar -->
      <div class="card-topline">
        <div class="card-top-left">
          @if (allowBulkActions()) {
            <input
              type="checkbox"
              class="card-bulk-check"
              [attr.aria-label]="'Select ' + card().title"
              [checked]="isBulkSelected()"
              (click)="$event.stopPropagation()"
              (change)="bulkToggle.emit(card().id)"
            />
          }
          <button
            [attr.id]="'k-handle-' + card().id"
            class="drag-handle"
            type="button"
            [draggable]="canDragCards()"
            [title]="dragLabel()"
            [attr.tabindex]="dragHandleOnly() ? 0 : -1"
            (click)="$event.stopPropagation()"
            (dragstart)="handleDragStart.emit($event)"
            (dragend)="handleDragEnd.emit()"
            (keydown)="handleKeyDown.emit($event)"
          >
            ⋮⋮
          </button>
          <span class="item-type-badge" [title]="card().itemType || 'story'">{{ typeIcon() }}</span>
          @if (card().key) {
            <span class="card-key-label">{{ card().key }}</span>
          }
        </div>

        <div class="card-top-right">
          @if (card().flagged) {
            <span class="flag-dot" title="Flagged">🚩</span>
          }
          @if (card().priority) {
            <span class="priority-badge" [class]="'priority-' + card().priority">
              <span class="priority-dot"></span>
              {{ card().priority }}
            </span>
          }
        </div>
      </div>

      <!-- Blocked Banner -->
      @if (card().blocked) {
        <div class="blocked-strip" role="note">
          <span>⛔ Blocked</span>
          @if (card().blockedReason) {
            <span class="blocked-reason">· {{ card().blockedReason }}</span>
          }
        </div>
      }

      <!-- Epic Tag -->
      @if (card().epicName) {
        <div class="card-epic-tag" [style.border-left-color]="card().epicColor || '#8b5cf6'">
          {{ card().epicName }}
        </div>
      }

      <!-- Title & Description -->
      <div class="card-content">
        <h5 class="card-title">{{ card().title }}</h5>
        @if (card().description) {
          <p class="card-desc">{{ card().description }}</p>
        }
      </div>

      <!-- Tags & Custom Fields -->
      @if ((card().tags || []).length > 0 || customFieldChips().length > 0) {
        <div class="card-tag-pills">
          @for (tag of (card().tags || []).slice(0, 4); track tag) {
            <span class="card-tag">#{{ tag }}</span>
          }
          @for (cf of customFieldChips(); track cf.label) {
            <span class="card-tag cf-chip">{{ cf.label }}: {{ cf.value }}</span>
          }
        </div>
      }

      @if (isSyncing()) {
        <span class="wf-syncing-pill" role="status">⏳ Syncing with server...</span>
      }

      <!-- Subtask Progress -->
      @if ((card().subtasks || []).length > 0) {
        <div class="card-subtask-bar">
          <div class="subtask-bar-meta">
            <span>☑ {{ subtasksDone() }}/{{ card().subtasks!.length }} subtasks</span>
            <span>{{ subtaskPct() }}%</span>
          </div>
          <div class="subtask-bar-track">
            <div class="subtask-bar-fill" [class.complete]="subtaskPct() === 100" [style.width.%]="subtaskPct()"></div>
          </div>
        </div>
      }

      <!-- Agentic Workflow Telemetry & Quick Actions -->
      @if (showWorkflowStrip()) {
        <div class="card-workflow-strip" role="presentation" (click)="$event.stopPropagation()">
          @if (isLiveRunning()) {
            <div class="live-agent-banner">
              <div class="live-agent-row">
                <span class="wf-running-pill"
                  ><i class="pulse-dot"></i> {{ column().agentName || 'Agent' }} running…</span
                >
                <div class="live-mini-btns">
                  <button
                    type="button"
                    class="wf-action-btn neutral"
                    [disabled]="!canRunAgents()"
                    (click)="agentAction.emit('pause')"
                    title="Pause agent run"
                  >
                    ⏸
                  </button>
                  <button
                    type="button"
                    class="wf-action-btn reject"
                    [disabled]="!canRunAgents()"
                    (click)="agentAction.emit('cancel')"
                    title="Cancel agent run"
                  >
                    ■
                  </button>
                </div>
              </div>
              <div class="live-shimmer-track"><div class="live-shimmer-fill"></div></div>
            </div>
          } @else {
            <!-- Telemetry badges -->
            @if (card().agentRun; as run) {
              <div class="wf-badges-row">
                @if (run.status === 'failed') {
                  <span class="wf-chip err">✕ Failed</span>
                } @else if (run.status === 'paused') {
                  <span class="wf-chip warn">⏸ Paused</span>
                } @else if (run.status === 'cancelled') {
                  <span class="wf-chip muted">■ Cancelled</span>
                }
                @if (run.iteration && (run.iteration > 1 || maxIterations() > 0)) {
                  <span class="wf-chip" [class.warn]="isNearMaxIterations()">
                    Iter {{ run.iteration }}
                    @if (maxIterations() > 0) {
                      /{{ maxIterations() }}
                    }
                  </span>
                }
                @if (run.report; as rep) {
                  <span class="wf-chip" [class.ok]="rep.failed === 0" [class.err]="rep.failed > 0">
                    🧪 {{ rep.passed }}/{{ rep.total }}
                  </span>
                }
                @if (run.prStatus) {
                  <span class="wf-chip pr">PR {{ run.prStatus | uppercase }}</span>
                }
                @if (run.tokensUsed !== undefined) {
                  <span class="wf-chip mono">{{ formatTokens(run.tokensUsed) }} tok</span>
                }
                @if (run.costUsd !== undefined) {
                  <span class="wf-chip mono">\${{ run.costUsd.toFixed(2) }}</span>
                }
                @if ((run.artifacts || []).length > 0) {
                  <span class="wf-chip">◈ {{ run.artifacts!.length }}</span>
                }
              </div>
            }

            <!-- Action buttons -->
            @if (column().stageKind === 'agent' || column().stageKind === 'approval') {
              <div class="wf-actions-row">
                @if (column().stageKind === 'agent') {
                  @if (card().agentRun?.status === 'failed' || card().agentRun?.status === 'cancelled') {
                    <button
                      type="button"
                      class="wf-action-btn run"
                      [disabled]="!canRunAgents() || isSyncing()"
                      (click)="agentAction.emit('retry')"
                    >
                      ↻ Retry
                    </button>
                  } @else if (card().agentRun?.status === 'paused') {
                    <button
                      type="button"
                      class="wf-action-btn run"
                      [disabled]="!canRunAgents() || isSyncing()"
                      (click)="agentAction.emit('resume')"
                    >
                      ▶ Resume
                    </button>
                  } @else {
                    <button
                      type="button"
                      class="wf-action-btn run"
                      [disabled]="!canRunAgents() || isSyncing()"
                      (click)="agentAction.emit('run')"
                    >
                      ▶ {{ column().agentName || 'Run Agent' }}
                    </button>
                  }
                  @if (column().rejectColumnId) {
                    <button
                      type="button"
                      class="wf-action-btn reject"
                      [disabled]="!canRunAgents() || isSyncing()"
                      (click)="agentAction.emit('fail-bug')"
                      title="Log regression bug and return to coding agent"
                    >
                      🐞 Bug
                    </button>
                  }
                } @else if (column().stageKind === 'approval') {
                  <span class="gate-waiting-lbl">⏳ {{ column().approverRole || 'Review' }}</span>
                  <div class="gate-btn-pair">
                    <button
                      type="button"
                      class="wf-action-btn approve"
                      [disabled]="!canApprove() || isSyncing()"
                      (click)="approvalAction.emit('approved')"
                    >
                      ✓ Approve
                    </button>
                    <button
                      type="button"
                      class="wf-action-btn reject"
                      [disabled]="!canApprove() || isSyncing()"
                      (click)="approvalAction.emit('rejected')"
                    >
                      ✕ Return
                    </button>
                  </div>
                }
              </div>
            }
          }
        </div>
      }

      <!-- Footer -->
      <div class="card-footer">
        <div class="card-footer-left">
          @if (card().dueDate) {
            <span class="card-due-pill" [class.overdue]="isOverdue()" [class.due-soon]="isDueToday()">
              {{ isOverdue() ? '⚠ ' : '' }}{{ formattedDueDate() }}
            </span>
          }
          @if ((card().comments || []).length > 0) {
            <span class="card-meta-pill" title="Comments">💬 {{ card().comments!.length }}</span>
          }
          @if ((card().attachments || []).length > 0) {
            <span class="card-meta-pill" title="Attachments">📎 {{ card().attachments!.length }}</span>
          }
          @if ((card().links || []).length > 0) {
            <span class="card-meta-pill" title="Links">🔗 {{ card().links!.length }}</span>
          }
          @if (card().storyPoints !== undefined) {
            <span class="card-meta-pill pts" title="Story points">{{ card().storyPoints }}p</span>
          }
        </div>

        <div class="card-actions">
          @if (canDeleteCard()) {
            <button
              class="card-delete-action"
              type="button"
              (click)="deleteClicked.emit($event)"
              [title]="deleteLabel()"
            >
              ✕
            </button>
          }
          @if (card().assignee; as assignee) {
            <div class="assignee-avatar" [title]="assignee.name">
              @if (assignee.avatarUrl) {
                <img [src]="assignee.avatarUrl" [alt]="assignee.name" />
              } @else {
                <span>{{ assignee.initials }}</span>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .k-card-inner {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .card-topline {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .card-top-left,
      .card-top-right {
        display: flex;
        align-items: center;
        gap: 5px;
        min-width: 0;
      }
      .card-bulk-check {
        width: 14px;
        height: 14px;
        accent-color: #4f46e5;
        cursor: pointer;
      }
      .drag-handle {
        flex: 0 0 auto;
        width: 18px;
        height: 20px;
        border: none;
        border-radius: 4px;
        background: transparent;
        color: #94a3b8;
        cursor: grab;
        font-size: 11px;
        line-height: 1;
        padding: 0;
      }
      .drag-handle:hover {
        background: rgba(148, 163, 184, 0.16);
        color: #475569;
      }
      .item-type-badge {
        font-size: 12px;
        line-height: 1;
      }
      .card-key-label {
        font-family: 'SF Mono', Consolas, monospace;
        font-size: 10.5px;
        font-weight: 700;
        color: #64748b;
        letter-spacing: 0.2px;
      }
      .flag-dot {
        font-size: 11px;
      }
      .priority-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 9.5px;
        font-weight: 700;
        text-transform: uppercase;
        padding: 2px 6px;
        border-radius: 999px;
        letter-spacing: 0.35px;
      }
      .priority-dot {
        width: 5px;
        height: 5px;
        border-radius: 50%;
        background: currentColor;
      }
      .priority-low {
        background: rgba(16, 185, 129, 0.12);
        color: #059669;
      }
      .priority-medium {
        background: rgba(245, 158, 11, 0.14);
        color: #b45309;
      }
      .priority-high {
        background: rgba(239, 68, 68, 0.13);
        color: #dc2626;
      }
      .blocked-strip {
        display: flex;
        align-items: center;
        gap: 4px;
        font-size: 10.5px;
        font-weight: 700;
        padding: 4px 8px;
        border-radius: 6px;
        background: rgba(239, 68, 68, 0.1);
        color: #dc2626;
        border: 1px solid rgba(239, 68, 68, 0.22);
      }
      .blocked-reason {
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .card-epic-tag {
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 4px;
        border-left: 3px solid #8b5cf6;
        background: rgba(139, 92, 246, 0.08);
        color: #6d28d9;
        align-self: flex-start;
      }
      .card-content {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .card-title {
        margin: 0;
        font-size: 13px;
        font-weight: 650;
        color: inherit;
        line-height: 1.38;
      }
      .card-desc {
        margin: 0;
        font-size: 11.5px;
        color: #64748b;
        line-height: 1.4;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .card-tag-pills {
        display: flex;
        gap: 4px;
        flex-wrap: wrap;
      }
      .card-tag {
        font-size: 9.5px;
        font-weight: 600;
        color: #64748b;
        background: rgba(148, 163, 184, 0.12);
        border: 1px solid rgba(148, 163, 184, 0.2);
        padding: 1px 6px;
        border-radius: 4px;
      }
      .card-tag.cf-chip {
        background: rgba(79, 70, 229, 0.08);
        border-color: rgba(79, 70, 229, 0.2);
        color: #4f46e5;
      }
      .wf-syncing-pill {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(14, 165, 233, 0.14);
        color: #0284c7;
        align-self: flex-start;
      }
      .card-subtask-bar {
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .subtask-bar-meta {
        display: flex;
        justify-content: space-between;
        font-size: 10px;
        font-weight: 600;
        color: #64748b;
      }
      .subtask-bar-track {
        height: 4px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.22);
        overflow: hidden;
      }
      .subtask-bar-fill {
        height: 100%;
        border-radius: 999px;
        background: #6366f1;
        transition: width 0.25s ease;
      }
      .subtask-bar-fill.complete {
        background: #10b981;
      }
      .card-workflow-strip {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 7px 8px;
        border-radius: 8px;
        background: rgba(99, 102, 241, 0.05);
        border: 1px solid rgba(99, 102, 241, 0.14);
      }
      .wf-badges-row,
      .wf-actions-row,
      .live-agent-row,
      .live-mini-btns,
      .gate-btn-pair {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px;
      }
      .wf-actions-row,
      .live-agent-row {
        justify-content: space-between;
      }
      .wf-chip {
        font-size: 9.5px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 5px;
        background: rgba(100, 116, 139, 0.12);
        color: #475569;
      }
      .wf-chip.mono {
        font-family: 'SF Mono', Consolas, monospace;
      }
      .wf-chip.ok {
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
      }
      .wf-chip.err {
        background: rgba(239, 68, 68, 0.14);
        color: #dc2626;
      }
      .wf-chip.warn {
        background: rgba(245, 158, 11, 0.16);
        color: #b45309;
      }
      .wf-chip.pr {
        background: rgba(99, 102, 241, 0.14);
        color: #4f46e5;
      }
      .live-agent-banner {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }
      .wf-running-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 10.5px;
        font-weight: 700;
        color: #4f46e5;
      }
      .pulse-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #4f46e5;
        animation: kPulse 1.1s ease-in-out infinite;
      }
      @keyframes kPulse {
        0%,
        100% {
          opacity: 1;
          transform: scale(1);
        }
        50% {
          opacity: 0.3;
          transform: scale(0.75);
        }
      }
      .live-shimmer-track {
        height: 3px;
        border-radius: 999px;
        background: rgba(99, 102, 241, 0.18);
        overflow: hidden;
      }
      .live-shimmer-fill {
        width: 40%;
        height: 100%;
        background: linear-gradient(90deg, #6366f1, #06b6d4, #6366f1);
        animation: kSlide 1.2s ease-in-out infinite;
      }
      @keyframes kSlide {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(270%);
        }
      }
      .gate-waiting-lbl {
        font-size: 10px;
        font-weight: 700;
        color: #b45309;
      }
      .wf-action-btn {
        border: none;
        border-radius: 5px;
        padding: 3px 8px;
        font-size: 10.5px;
        font-weight: 650;
        cursor: pointer;
        transition: opacity 0.15s;
      }
      .wf-action-btn:hover:not(:disabled) {
        opacity: 0.88;
      }
      .wf-action-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .wf-action-btn.run {
        background: #4f46e5;
        color: #fff;
      }
      .wf-action-btn.approve {
        background: #10b981;
        color: #fff;
      }
      .wf-action-btn.reject {
        background: rgba(239, 68, 68, 0.14);
        color: #dc2626;
      }
      .wf-action-btn.neutral {
        background: rgba(100, 116, 139, 0.16);
        color: inherit;
      }
      .card-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-top: 1px solid rgba(148, 163, 184, 0.18);
        padding-top: 7px;
        font-size: 10.5px;
      }
      .card-footer-left {
        display: flex;
        align-items: center;
        gap: 4px;
        flex-wrap: wrap;
        flex: 1;
        min-width: 0;
      }
      .card-due-pill {
        padding: 1px 6px;
        border-radius: 999px;
        background: rgba(100, 116, 139, 0.1);
        color: #475569;
        font-size: 10px;
        font-weight: 600;
      }
      .card-due-pill.due-soon {
        background: rgba(245, 158, 11, 0.16);
        color: #b45309;
      }
      .card-due-pill.overdue {
        background: rgba(239, 68, 68, 0.14);
        color: #dc2626;
        font-weight: 700;
      }
      .card-meta-pill {
        font-size: 10px;
        font-weight: 600;
        padding: 1px 5px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.12);
        color: #64748b;
      }
      .card-meta-pill.pts {
        font-weight: 700;
      }
      .card-actions {
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .card-delete-action {
        background: none;
        border: none;
        cursor: pointer;
        color: #94a3b8;
        width: 20px;
        height: 20px;
        border-radius: 4px;
        opacity: 0;
        transition: all 0.15s;
        font-size: 11px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      :host-context(.kanban-card:hover) .card-delete-action,
      .card-delete-action:focus-visible {
        opacity: 1;
      }
      .card-delete-action:hover {
        color: #dc2626;
        background: rgba(239, 68, 68, 0.12);
      }
      .assignee-avatar {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: linear-gradient(135deg, #6366f1, #4f46e5);
        color: #fff;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 9px;
        font-weight: 700;
        overflow: hidden;
      }
      .assignee-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .k-card-inner.dark .card-desc,
      .k-card-inner.dark .card-key-label,
      .k-card-inner.dark .card-tag,
      .k-card-inner.dark .card-meta-pill,
      .k-card-inner.dark .wf-chip {
        color: #cbd5e1;
      }
      .k-card-inner.dark .card-tag.cf-chip,
      .k-card-inner.dark .wf-chip.pr,
      .k-card-inner.dark .wf-running-pill {
        color: #a5b4fc;
      }
      .k-card-inner.dark .card-epic-tag {
        color: #c4b5fd;
        background: rgba(139, 92, 246, 0.16);
      }
      .k-card-inner.dark .blocked-strip {
        color: #fca5a5;
        background: rgba(239, 68, 68, 0.16);
      }
      .k-card-inner.dark .priority-high,
      .k-card-inner.dark .wf-chip.err,
      .k-card-inner.dark .card-due-pill.overdue {
        color: #fca5a5;
      }
      .k-card-inner.dark .priority-medium,
      .k-card-inner.dark .wf-chip.warn,
      .k-card-inner.dark .gate-waiting-lbl {
        color: #fcd34d;
      }
      .k-card-inner.dark .priority-low,
      .k-card-inner.dark .wf-chip.ok {
        color: #6ee7b7;
      }
    `,
  ],
})
export class KanbanCardComponent {
  card = input.required<KanbanCard>();
  column = input.required<KanbanColumn>();
  dark = input(false);
  typeIcon = input('📖');
  customFieldChips = input<{ label: string; value: string }[]>([]);
  allowBulkActions = input(true);
  isBulkSelected = input(false);
  isSyncing = input(false);
  isAgentRunning = input(false);
  canDragCards = input(true);
  canDeleteCard = input(true);
  canRunAgents = input(true);
  canApprove = input(true);
  dragHandleOnly = input(false);
  dragLabel = input('Drag card');
  deleteLabel = input('Delete card');
  formattedDueDate = input('');
  isOverdue = input(false);
  isDueToday = input(false);

  bulkToggle = output<string>();
  deleteClicked = output<MouseEvent>();
  agentAction = output<KanbanAgentActionType>();
  approvalAction = output<'approved' | 'rejected'>();
  handleDragStart = output<DragEvent>();
  handleDragEnd = output<void>();
  handleKeyDown = output<KeyboardEvent>();

  isLiveRunning = computed(() => this.isAgentRunning() || this.card().agentRun?.status === 'running');
  maxIterations = computed(() => this.card().agentRun?.maxIterations ?? this.column().maxIterations ?? 0);
  isNearMaxIterations = computed(() => {
    const max = this.maxIterations();
    const cur = this.card().agentRun?.iteration ?? 1;
    return max > 0 && cur >= max;
  });
  subtasksDone = computed(() => (this.card().subtasks || []).filter(s => s.done).length);
  subtaskPct = computed(() => {
    const list = this.card().subtasks || [];
    return list.length ? Math.round((this.subtasksDone() / list.length) * 100) : 0;
  });
  showWorkflowStrip = computed(() => {
    const col = this.column();
    const run = this.card().agentRun;
    return (
      col.stageKind === 'agent' ||
      col.stageKind === 'approval' ||
      this.isLiveRunning() ||
      !!run?.report ||
      !!run?.prStatus ||
      (run?.artifacts?.length ?? 0) > 0 ||
      run?.status === 'failed' ||
      run?.status === 'paused'
    );
  });

  formatTokens(tokens: number): string {
    return tokens >= 1000 ? `${(tokens / 1000).toFixed(1)}k` : `${tokens}`;
  }
}
