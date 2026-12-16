import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { KanbanCard, KanbanColumn, KanbanWorkItemType } from '../models';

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
                <th>Key</th>
                <th>Work Item</th>
                <th>Epic</th>
                <th>Stage</th>
                <th>Priority</th>
                <th>Assignee</th>
                <th>Subtasks</th>
                <th>Pts</th>
                <th>Pipeline / QA</th>
              </tr>
            </thead>
            <tbody>
              @if (cards().length === 0) {
                <tr>
                  <td colspan="9" class="empty-row">No matching work items found.</td>
                </tr>
              }
              @for (card of cards(); track card.id) {
                <tr class="backlog-row" [class.is-blocked]="card.blocked" (click)="cardSelect.emit(card)">
                  <td class="key-cell">
                    <span>{{ getTypeIcon(card.itemType) }}</span>
                    <code>{{ card.key || card.id.slice(0, 8) }}</code>
                  </td>
                  <td class="title-cell">
                    <div class="title-main">
                      <span>{{ card.title }}</span>
                      @if (card.blocked) {
                        <span class="mini-flag blocked">Blocked</span>
                      }
                      @if (card.flagged) {
                        <span class="mini-flag">🚩</span>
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
                  <td (click)="$event.stopPropagation()">
                    <div class="pipeline-cell">
                      @if (card.agentRun?.report; as rep) {
                        <span class="qa-pill" [class.fail]="rep.failed > 0"> 🧪 {{ rep.passed }}/{{ rep.total }} </span>
                      }
                      @if (getStageKind(card.columnId) === 'agent') {
                        <button type="button" class="tbl-btn run" (click)="agentTrigger.emit({ card, action: 'run' })">
                          ▶ Run
                        </button>
                      } @else if (getStageKind(card.columnId) === 'approval') {
                        <button
                          type="button"
                          class="tbl-btn approve"
                          (click)="approvalTrigger.emit({ card, decision: 'approved' })"
                        >
                          ✓ Approve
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
        <!-- Analytics & SDLC Funnel Dashboard -->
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
                      <small>(WIP {{ stat.count }}/{{ stat.wipLimit }})</small>
                    }
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill" [style.width.%]="stat.pct" [style.background-color]="stat.color"></div>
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
                <span class="type-stat-chip"
                  >{{ t.icon }} {{ t.label }}: <strong>{{ t.count }}</strong></span
                >
              }
            </div>
          </div>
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
        padding: 10px 12px;
        font-size: 10.5px;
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
        padding: 9px 12px;
        vertical-align: middle;
      }
      .key-cell {
        white-space: nowrap;
        font-family: monospace;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 6px;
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
      .kanban-alt-view.dark .stage-select {
        background: #1e293b;
        border-color: #334155;
      }
      .prio-pill,
      .qa-pill,
      .pr-pill,
      .sub-badge {
        font-size: 10.5px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        text-transform: uppercase;
      }
      .p-high {
        background: rgba(239, 68, 68, 0.14);
        color: #dc2626;
      }
      .p-medium {
        background: rgba(245, 158, 11, 0.16);
        color: #b45309;
      }
      .p-low {
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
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
        gap: 6px;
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
        grid-template-columns: 150px 1fr 28px;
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
      .kpi-tiles {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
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
      .type-chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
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

  cardSelect = output<KanbanCard>();
  stageChange = output<{ card: KanbanCard; columnId: string }>();
  agentTrigger = output<{ card: KanbanCard; action: 'run' | 'fail-bug' }>();
  approvalTrigger = output<{ card: KanbanCard; decision: 'approved' | 'rejected' }>();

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

  typeBreakdown = computed(() => {
    const all = this.cards();
    const defs: { type: KanbanWorkItemType; label: string; icon: string }[] = [
      { type: 'story', label: 'Stories', icon: '📖' },
      { type: 'bug', label: 'Bugs', icon: '🐞' },
      { type: 'task', label: 'Tasks', icon: '✓' },
      { type: 'epic', label: 'Epics', icon: '⚡' },
      { type: 'agent-task', label: 'Agent Tasks', icon: '🤖' },
    ];
    return defs.map(d => ({
      ...d,
      count: all.filter(c => (c.itemType || 'story') === d.type).length,
    }));
  });

  getDoneSubtasks(card: KanbanCard): number {
    return (card.subtasks || []).filter(s => s.done).length;
  }

  getStageKind(columnId: string): string | undefined {
    return this.columns().find(c => c.id === columnId)?.stageKind;
  }

  getTypeIcon(itemType?: KanbanWorkItemType): string {
    switch (itemType) {
      case 'bug':
        return '🐞';
      case 'task':
        return '✓';
      case 'epic':
        return '⚡';
      case 'agent-task':
        return '🤖';
      default:
        return '📖';
    }
  }
}
