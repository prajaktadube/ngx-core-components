import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DEFAULT_WORK_ITEM_TYPES,
  type KanbanAgentActionType,
  type KanbanCard,
  type KanbanColumn,
  type KanbanWorkItemType,
  type KanbanWorkItemTypeConfig,
} from '../models';

@Component({
  selector: 'ngx-kanban-list-view',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="kanban-alt-view" [class.dark]="dark()">
      @if (mode() === 'list') {
        <div class="backlog-table-wrap">
          <table class="backlog-table">
            <thead>
              <tr>
                @if (allowBulkActions()) {
                  <th class="check-col">
                    <input
                      type="checkbox"
                      aria-label="Select all visible cards"
                      [checked]="allVisibleSelected()"
                      (change)="toggleSelectAll.emit()"
                    />
                  </th>
                }
                <th>Key</th>
                <th>Work Item</th>
                <th>Epic</th>
                <th>Stage</th>
                <th>Priority</th>
                <th>Assignee</th>
                <th>Subtasks</th>
                <th>Pts</th>
                <th>Agent Telemetry</th>
                <th>Actions / QA</th>
              </tr>
            </thead>
            <tbody>
              @if (cards().length === 0) {
                <tr>
                  <td [attr.colspan]="allowBulkActions() ? 11 : 10" class="empty-row">No matching work items found.</td>
                </tr>
              }
              @for (card of cards(); track card.id) {
                <tr
                  class="backlog-row"
                  [class.is-blocked]="card.blocked"
                  [class.is-selected]="isSelected(card.id)"
                  (click)="cardSelect.emit(card)"
                >
                  @if (allowBulkActions()) {
                    <td class="check-col" (click)="$event.stopPropagation()">
                      <input
                        type="checkbox"
                        [attr.aria-label]="'Select ' + card.title"
                        [checked]="isSelected(card.id)"
                        (change)="selectionToggle.emit(card.id)"
                      />
                    </td>
                  }
                  <td class="key-cell">
                    <span>{{ getTypeIcon(card.itemType) }}</span>
                    <code>{{ card.key || card.id.slice(0, 8) }}</code>
                  </td>
                  <td class="title-cell">
                    <div class="title-main">
                      <span>{{ card.title }}</span>
                      @if (card.blocked) {
                        <span class="mini-flag blocked" [title]="card.blockedReason || 'Blocked'">Blocked</span>
                      }
                      @if (card.flagged) {
                        <span class="mini-flag" title="Flagged">🚩</span>
                      }
                    </div>
                  </td>
                  <td>
                    @if (card.epicName) {
                      <span class="epic-pill" [style.border-left-color]="card.epicColor || '#8b5cf6'">
                        {{ card.epicName }}
                      </span>
                    } @else {
                      <span class="muted">—</span>
                    }
                  </td>
                  <td (click)="$event.stopPropagation()">
                    <select
                      class="stage-select"
                      aria-label="Change stage"
                      [disabled]="!canDragCards()"
                      [ngModel]="card.columnId"
                      (ngModelChange)="stageChange.emit({ card, columnId: $event })"
                    >
                      @for (col of columns(); track col.id) {
                        <option [value]="col.id">{{ col.title }}</option>
                      }
                    </select>
                  </td>
                  <td>
                    @if (card.priority) {
                      <span class="prio-pill" [class]="'p-' + card.priority">{{ card.priority }}</span>
                    }
                  </td>
                  <td>
                    @if (card.assignee) {
                      <div class="assignee-inline">
                        <span class="mini-avatar">{{ card.assignee.initials }}</span>
                        <span>{{ card.assignee.name }}</span>
                      </div>
                    } @else {
                      <span class="muted">Unassigned</span>
                    }
                  </td>
                  <td>
                    @if (card.subtasks && card.subtasks.length > 0) {
                      <span class="sub-badge">{{ getDoneSubtasks(card) }}/{{ card.subtasks.length }}</span>
                    } @else {
                      <span class="muted">—</span>
                    }
                  </td>
                  <td>
                    <span class="pts-pill">{{ card.storyPoints ?? '—' }}</span>
                  </td>
                  <td>
                    @if (card.agentRun; as run) {
                      <div class="tele-inline">
                        <span class="agent-st-pill" [class]="'as-' + (isRunning(card.id) ? 'running' : run.status)">
                          {{ isRunning(card.id) ? 'running' : run.status }}
                        </span>
                        @if (run.iteration) {
                          <span class="tele-meta">#{{ run.iteration }}</span>
                        }
                        @if (run.tokensUsed !== undefined) {
                          <span class="tele-meta mono">{{ formatTokens(run.tokensUsed) }}</span>
                        }
                        @if (run.costUsd !== undefined) {
                          <span class="tele-meta mono">\${{ run.costUsd.toFixed(2) }}</span>
                        }
                      </div>
                    } @else {
                      <span class="muted">—</span>
                    }
                  </td>
                  <td (click)="$event.stopPropagation()">
                    <div class="pipeline-cell">
                      @if (card.agentRun?.report; as rep) {
                        <span class="qa-pill" [class.fail]="rep.failed > 0"> 🧪 {{ rep.passed }}/{{ rep.total }} </span>
                      }
                      @if (getStageKind(card.columnId) === 'agent') {
                        @if (isRunning(card.id) || card.agentRun?.status === 'running') {
                          <button
                            type="button"
                            class="tbl-btn pause"
                            [disabled]="!canRunAgents()"
                            (click)="agentTrigger.emit({ card, action: 'pause' })"
                          >
                            ⏸ Pause
                          </button>
                          <button
                            type="button"
                            class="tbl-btn danger"
                            [disabled]="!canRunAgents()"
                            (click)="agentTrigger.emit({ card, action: 'cancel' })"
                          >
                            ■
                          </button>
                        } @else if (card.agentRun?.status === 'failed' || card.agentRun?.status === 'cancelled') {
                          <button
                            type="button"
                            class="tbl-btn run"
                            [disabled]="!canRunAgents()"
                            (click)="agentTrigger.emit({ card, action: 'retry' })"
                          >
                            ↻ Retry
                          </button>
                        } @else if (card.agentRun?.status === 'paused') {
                          <button
                            type="button"
                            class="tbl-btn run"
                            [disabled]="!canRunAgents()"
                            (click)="agentTrigger.emit({ card, action: 'resume' })"
                          >
                            ▶ Resume
                          </button>
                        } @else {
                          <button
                            type="button"
                            class="tbl-btn run"
                            [disabled]="!canRunAgents()"
                            (click)="agentTrigger.emit({ card, action: 'run' })"
                          >
                            ▶ Run
                          </button>
                        }
                      } @else if (getStageKind(card.columnId) === 'approval') {
                        <button
                          type="button"
                          class="tbl-btn approve"
                          [disabled]="!canApprove()"
                          (click)="approvalTrigger.emit({ card, decision: 'approved' })"
                        >
                          ✓ Approve
                        </button>
                        <button
                          type="button"
                          class="tbl-btn danger"
                          [disabled]="!canApprove()"
                          (click)="approvalTrigger.emit({ card, decision: 'rejected' })"
                        >
                          ✕
                        </button>
                      } @else if (card.agentRun?.prStatus) {
                        <span class="pr-pill">{{ card.agentRun?.prStatus | uppercase }}</span>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <!-- Analytics & Agentic SDLC Telemetry Dashboard -->
        <div class="analytics-grid">
          <div class="analytics-card">
            <h4>Stage Distribution &amp; WIP Health</h4>
            <div class="bars-list">
              @for (stat of stageBreakdown(); track stat.id) {
                <div class="bar-row">
                  <div class="bar-label">
                    <span class="dot" [style.background-color]="stat.color"></span>
                    <span>{{ stat.title }}</span>
                    @if (stat.wipLimit) {
                      <small [class.wip-warn]="stat.wipFull">({{ stat.count }}/{{ stat.wipLimit }})</small>
                    }
                  </div>
                  <div class="bar-track">
                    <div
                      class="bar-fill"
                      [class.wip-full]="stat.wipFull"
                      [style.width.%]="stat.pct"
                      [style.background-color]="stat.color"
                    ></div>
                  </div>
                  <strong class="bar-count">{{ stat.count }}</strong>
                </div>
              }
            </div>
          </div>

          <div class="analytics-card">
            <h4>Sprint Velocity &amp; Subtasks</h4>
            <div class="kpi-tiles">
              <div class="kpi-tile">
                <span class="kpi-num">{{ metrics().totalPoints }}p</span>
                <span class="kpi-lbl">Total Story Points</span>
              </div>
              <div class="kpi-tile green">
                <span class="kpi-num">{{ metrics().donePoints }}p</span>
                <span class="kpi-lbl">Completed / Merged</span>
              </div>
              <div class="kpi-tile purple">
                <span class="kpi-num">{{ metrics().subtasksDone }}/{{ metrics().subtasksTotal }}</span>
                <span class="kpi-lbl">Subtasks Done</span>
              </div>
              <div class="kpi-tile red">
                <span class="kpi-num">{{ metrics().blockedCount }}</span>
                <span class="kpi-lbl">Blocked Items</span>
              </div>
            </div>

            <div class="type-chips">
              @for (t of typeBreakdown(); track t.label) {
                <span class="type-stat-chip">
                  {{ t.icon }} {{ t.label }}: <strong>{{ t.count }}</strong>
                </span>
              }
            </div>
          </div>

          @if (hasAgentMetrics()) {
            <div class="analytics-card full-span">
              <h4>🤖 Agentic SDLC Telemetry &amp; Quality</h4>
              <div class="kpi-tiles kpi-4">
                <div class="kpi-tile purple">
                  <span class="kpi-num">{{ agentMetrics().running }}</span>
                  <span class="kpi-lbl">Active Agent Runs</span>
                </div>
                <div class="kpi-tile amber">
                  <span class="kpi-num">{{ agentMetrics().awaitingApproval }}</span>
                  <span class="kpi-lbl">Awaiting Approval</span>
                </div>
                <div class="kpi-tile red">
                  <span class="kpi-num">{{ agentMetrics().failed }}</span>
                  <span class="kpi-lbl">Failed / Needs Fix</span>
                </div>
                <div class="kpi-tile green">
                  <span class="kpi-num">{{ agentMetrics().qaPassRate }}%</span>
                  <span class="kpi-lbl">QA Test Pass Rate</span>
                </div>
                <div class="kpi-tile">
                  <span class="kpi-num">{{ formatTokens(agentMetrics().totalTokens) }}</span>
                  <span class="kpi-lbl">Total Tokens</span>
                </div>
                <div class="kpi-tile">
                  <span class="kpi-num">\${{ agentMetrics().totalCost.toFixed(3) }}</span>
                  <span class="kpi-lbl">Estimated Cost</span>
                </div>
                <div class="kpi-tile">
                  <span class="kpi-num">{{ agentMetrics().totalIterations }}</span>
                  <span class="kpi-lbl">Total Iterations</span>
                </div>
                <div class="kpi-tile green">
                  <span class="kpi-num">{{ agentMetrics().avgConfidence }}%</span>
                  <span class="kpi-lbl">Avg Confidence</span>
                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .kanban-alt-view {
        height: 100%;
        overflow: auto;
      }
      .backlog-table-wrap {
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 12px;
        background: var(--bg-secondary, #ffffff);
        overflow: auto;
      }
      .kanban-alt-view.dark .backlog-table-wrap,
      .kanban-alt-view.dark .analytics-card {
        background: #0f172a;
        border-color: #334155;
        color: #f8fafc;
      }
      .backlog-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12.5px;
      }
      .backlog-table th {
        text-align: left;
        padding: 10px 11px;
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: #64748b;
        background: var(--border-light, #f8fafc);
        border-bottom: 1px solid var(--border-color, #e2e8f0);
        white-space: nowrap;
      }
      .kanban-alt-view.dark .backlog-table th,
      .kanban-alt-view.dark .kpi-tile {
        background: #1e293b;
        border-color: #334155;
      }
      .backlog-row {
        cursor: pointer;
        border-bottom: 1px solid var(--border-light, #f1f5f9);
      }
      .kanban-alt-view.dark .backlog-row {
        border-bottom-color: #1e293b;
      }
      .backlog-row:hover {
        background: rgba(79, 70, 229, 0.04);
      }
      .backlog-row.is-blocked {
        background: rgba(239, 68, 68, 0.04);
      }
      .backlog-table td {
        padding: 8px 11px;
        vertical-align: middle;
      }
      .key-cell {
        white-space: nowrap;
        font-family: monospace;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .title-main {
        display: flex;
        align-items: center;
        gap: 6px;
        font-weight: 600;
      }
      .mini-flag {
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 999px;
      }
      .mini-flag.blocked {
        background: rgba(239, 68, 68, 0.14);
        color: #dc2626;
      }
      .epic-pill {
        font-size: 11px;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: 5px;
        border-left: 3px solid #8b5cf6;
        background: rgba(139, 92, 246, 0.08);
        white-space: nowrap;
      }
      .stage-select {
        border: 1px solid var(--border-color, #cbd5e1);
        background: transparent;
        color: inherit;
        border-radius: 6px;
        padding: 3px 6px;
        font-size: 11.5px;
      }
      .stage-select:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }
      .kanban-alt-view.dark .stage-select {
        background: #1e293b;
        border-color: #334155;
      }
      .prio-pill,
      .qa-pill,
      .pr-pill,
      .sub-badge,
      .agent-st-pill {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        text-transform: uppercase;
        white-space: nowrap;
      }
      .p-high,
      .as-failed,
      .as-cancelled {
        background: rgba(239, 68, 68, 0.14);
        color: #dc2626;
      }
      .p-medium,
      .as-paused,
      .as-awaiting-approval {
        background: rgba(245, 158, 11, 0.16);
        color: #b45309;
      }
      .p-low,
      .as-passed {
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
      }
      .as-running,
      .as-queued {
        background: rgba(99, 102, 241, 0.18);
        color: #4f46e5;
      }
      .as-idle {
        background: rgba(100, 116, 139, 0.14);
        color: #64748b;
      }
      .tele-inline {
        display: flex;
        align-items: center;
        gap: 5px;
        flex-wrap: wrap;
        white-space: nowrap;
      }
      .tele-meta {
        font-size: 10.5px;
        color: #64748b;
        font-weight: 600;
      }
      .tele-meta.mono {
        font-family: 'SF Mono', Consolas, monospace;
      }
      .assignee-inline {
        display: flex;
        align-items: center;
        gap: 6px;
        white-space: nowrap;
      }
      .mini-avatar {
        width: 22px;
        height: 22px;
        border-radius: 50%;
        background: #4f46e5;
        color: #fff;
        font-size: 9.5px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .pipeline-cell {
        display: flex;
        align-items: center;
        gap: 5px;
        white-space: nowrap;
      }
      .tbl-btn {
        border: none;
        border-radius: 5px;
        padding: 3px 8px;
        font-size: 11px;
        font-weight: 650;
        cursor: pointer;
      }
      .tbl-btn.run {
        background: #4f46e5;
        color: #fff;
      }
      .tbl-btn.approve {
        background: #10b981;
        color: #fff;
      }
      .tbl-btn.pause {
        background: rgba(245, 158, 11, 0.2);
        color: #b45309;
      }
      .tbl-btn.danger {
        background: rgba(239, 68, 68, 0.14);
        color: #dc2626;
      }
      .tbl-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .qa-pill {
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
      }
      .qa-pill.fail {
        background: rgba(239, 68, 68, 0.14);
        color: #dc2626;
      }
      .pr-pill {
        background: rgba(99, 102, 241, 0.12);
        color: #4f46e5;
      }
      .kanban-alt-view.dark .pr-pill,
      .kanban-alt-view.dark .as-running {
        color: #a5b4fc;
      }
      .kanban-alt-view.dark .p-high,
      .kanban-alt-view.dark .as-failed,
      .kanban-alt-view.dark .qa-pill.fail,
      .kanban-alt-view.dark .tbl-btn.danger {
        color: #fca5a5;
      }
      .kanban-alt-view.dark .p-medium,
      .kanban-alt-view.dark .as-paused,
      .kanban-alt-view.dark .as-awaiting-approval,
      .kanban-alt-view.dark .tbl-btn.pause {
        color: #fcd34d;
      }
      .kanban-alt-view.dark .p-low,
      .kanban-alt-view.dark .as-passed,
      .kanban-alt-view.dark .qa-pill {
        color: #6ee7b7;
      }
      .empty-row {
        text-align: center;
        padding: 28px !important;
        color: #94a3b8;
      }
      .muted {
        color: #94a3b8;
      }
      .analytics-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 16px;
      }
      .analytics-card {
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 12px;
        background: var(--bg-secondary, #ffffff);
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .analytics-card.full-span {
        grid-column: 1 / -1;
      }
      .analytics-card h4 {
        margin: 0;
        font-size: 14px;
        font-weight: 700;
      }
      .bars-list {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .bar-row {
        display: grid;
        grid-template-columns: 160px 1fr 28px;
        align-items: center;
        gap: 10px;
        font-size: 12px;
      }
      .bar-label {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .bar-label .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .wip-warn {
        color: #dc2626;
        font-weight: 700;
      }
      .bar-track {
        height: 8px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.2);
        overflow: hidden;
      }
      .bar-fill {
        height: 100%;
        border-radius: 999px;
        min-width: 4%;
      }
      .bar-fill.wip-full {
        background: #ef4444 !important;
      }
      .kpi-tiles {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
      }
      .kpi-tiles.kpi-4 {
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      }
      .kpi-tile {
        padding: 10px 12px;
        border-radius: 9px;
        border: 1px solid #e2e8f0;
        background: #f8fafc;
        display: flex;
        flex-direction: column;
      }
      .kpi-num {
        font-size: 20px;
        font-weight: 800;
      }
      .kpi-lbl {
        font-size: 11px;
        color: #64748b;
      }
      .kpi-tile.green .kpi-num {
        color: #10b981;
      }
      .kpi-tile.purple .kpi-num {
        color: #6366f1;
      }
      .kpi-tile.red .kpi-num {
        color: #ef4444;
      }
      .kpi-tile.amber .kpi-num {
        color: #f59e0b;
      }
      .type-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      .check-col {
        width: 34px;
        text-align: center;
      }
      .backlog-row.is-selected {
        background: rgba(79, 70, 229, 0.08);
      }
      .type-stat-chip {
        font-size: 11.5px;
        padding: 4px 9px;
        border-radius: 999px;
        border: 1px solid var(--border-color, #e2e8f0);
      }
    `,
  ],
})
export class KanbanListViewComponent {
  mode = input<'list' | 'analytics'>('list');
  cards = input<KanbanCard[]>([]);
  columns = input<KanbanColumn[]>([]);
  dark = input(false);
  allowBulkActions = input(false);
  selectedCardIds = input<string[]>([]);
  runningCardIds = input<string[]>([]);
  workItemTypes = input<KanbanWorkItemTypeConfig[]>(DEFAULT_WORK_ITEM_TYPES);
  canDragCards = input(true);
  canRunAgents = input(true);
  canApprove = input(true);

  cardSelect = output<KanbanCard>();
  stageChange = output<{ card: KanbanCard; columnId: string }>();
  agentTrigger = output<{ card: KanbanCard; action: KanbanAgentActionType }>();
  approvalTrigger = output<{ card: KanbanCard; decision: 'approved' | 'rejected' }>();
  selectionToggle = output<string>();
  toggleSelectAll = output<void>();

  allVisibleSelected = computed(() => {
    const visible = this.cards();
    if (visible.length === 0) return false;
    const selected = new Set(this.selectedCardIds());
    return visible.every(c => selected.has(c.id));
  });

  hasAgentMetrics = computed(
    () =>
      this.columns().some(c => c.stageKind === 'agent' || c.stageKind === 'approval') ||
      this.cards().some(c => !!c.agentRun)
  );

  isSelected(cardId: string): boolean {
    return this.selectedCardIds().includes(cardId);
  }

  isRunning(cardId: string): boolean {
    return this.runningCardIds().includes(cardId);
  }

  stageBreakdown = computed(() => {
    const all = this.cards();
    const maxCount = Math.max(1, ...this.columns().map(col => all.filter(c => c.columnId === col.id).length));
    return this.columns().map(col => {
      const count = all.filter(c => c.columnId === col.id).length;
      return {
        id: col.id,
        title: col.title,
        color: col.color || '#6366f1',
        wipLimit: col.wipLimit,
        wipFull: !!col.wipLimit && count >= col.wipLimit,
        count,
        pct: Math.round((count / maxCount) * 100),
      };
    });
  });

  metrics = computed(() => {
    const all = this.cards();
    const doneColIds = new Set(
      this.columns()
        .filter(c => c.stageKind === 'done')
        .map(c => c.id)
    );
    let totalPoints = 0;
    let donePoints = 0;
    let subtasksTotal = 0;
    let subtasksDone = 0;
    let blockedCount = 0;

    for (const c of all) {
      totalPoints += c.storyPoints || 0;
      if (doneColIds.has(c.columnId) || c.agentRun?.prStatus === 'merged') {
        donePoints += c.storyPoints || 0;
      }
      if (c.blocked) blockedCount++;
      for (const s of c.subtasks || []) {
        subtasksTotal++;
        if (s.done) subtasksDone++;
      }
    }
    return { totalPoints, donePoints, subtasksTotal, subtasksDone, blockedCount };
  });

  agentMetrics = computed(() => {
    const approvalCols = new Set(
      this.columns()
        .filter(c => c.stageKind === 'approval')
        .map(c => c.id)
    );
    const runningIds = new Set(this.runningCardIds());
    let running = 0;
    let awaitingApproval = 0;
    let failed = 0;
    let totalTokens = 0;
    let totalCost = 0;
    let totalIterations = 0;
    let qaPassed = 0;
    let qaTotal = 0;
    let confSum = 0;
    let confCount = 0;

    for (const c of this.cards()) {
      const run = c.agentRun;
      if (runningIds.has(c.id) || run?.status === 'running') running++;
      if (approvalCols.has(c.columnId) && c.approvalGate?.status !== 'approved') awaitingApproval++;
      if (run?.status === 'failed') failed++;
      totalTokens += run?.tokensUsed ?? 0;
      totalCost += run?.costUsd ?? 0;
      totalIterations += run?.iteration ?? 0;
      if (run?.report) {
        qaPassed += run.report.passed;
        qaTotal += run.report.total;
      }
      if (run?.confidencePct != null) {
        confSum += run.confidencePct;
        confCount++;
      }
    }

    return {
      running,
      awaitingApproval,
      failed,
      totalTokens,
      totalCost,
      totalIterations,
      qaPassRate: qaTotal > 0 ? Math.round((qaPassed / qaTotal) * 100) : 100,
      avgConfidence: confCount > 0 ? Math.round(confSum / confCount) : 0,
    };
  });

  typeBreakdown = computed(() => {
    const all = this.cards();
    return this.workItemTypes().map(d => ({
      type: d.id,
      label: d.label,
      icon: d.icon,
      count: all.filter(c => (c.itemType || 'story') === d.id).length,
    }));
  });

  getDoneSubtasks(card: KanbanCard): number {
    return (card.subtasks || []).filter(s => s.done).length;
  }

  getStageKind(columnId: string): string | undefined {
    return this.columns().find(c => c.id === columnId)?.stageKind;
  }

  getTypeIcon(itemType?: KanbanWorkItemType): string {
    const match = this.workItemTypes().find(t => t.id === (itemType || 'story'));
    return match?.icon ?? '📖';
  }

  formatTokens(tokens: number): string {
    return tokens >= 1000 ? `${(tokens / 1000).toFixed(1)}k` : `${tokens}`;
  }
}
