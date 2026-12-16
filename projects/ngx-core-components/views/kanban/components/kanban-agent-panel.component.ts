import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { KanbanCard, KanbanColumn } from '../models';

@Component({
  selector: 'ngx-kanban-agent-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="agent-sdlc-panel" [class.dark]="dark()">
      <!-- Mini SDLC Pipeline Stepper -->
      @if (columns().length > 0) {
        <div class="pipeline-strip" aria-label="Workflow stages">
          @for (col of columns(); track col.id; let idx = $index) {
            <div
              class="pipe-node"
              [class.completed]="idx < currentColIndex()"
              [class.active]="col.id === card().columnId"
              [title]="
                col.title +
                (col.agentName ? ' (' + col.agentName + ')' : col.approverRole ? ' (' + col.approverRole + ')' : '')
              "
            >
              <span class="pipe-dot">{{ idx < currentColIndex() ? '✓' : idx + 1 }}</span>
              <span class="pipe-name">{{ col.title }}</span>
            </div>
          }
        </div>
      }

      <!-- Agent Stage Execution Card -->
      @if (currentStage(); as stage) {
        @if (stage.stageKind === 'agent') {
          <div class="gate-card agent-card">
            <div class="gate-head">
              <div>
                <strong>🤖 {{ stage.agentName || stage.title }}</strong>
                <span class="gate-sub">
                  Automated stage · Iteration #{{ card().agentRun?.iteration || 1 }}
                  @if (card().agentRun?.branchName) {
                    · <code>{{ card().agentRun?.branchName }}</code>
                  }
                </span>
              </div>
              <span class="status-pill" [class]="'st-' + (card().agentRun?.status || 'idle')">
                {{ card().agentRun?.status || 'idle' }}
              </span>
            </div>
            @if (card().agentRun?.summary) {
              <p class="gate-summary">{{ card().agentRun?.summary }}</p>
            }
            <div class="gate-actions">
              <button type="button" class="gate-btn primary" (click)="agentTrigger.emit({ action: 'run' })">
                ▶ Run {{ stage.agentName || 'Agent' }}
              </button>
              @if (stage.rejectColumnId) {
                <button type="button" class="gate-btn danger" (click)="agentTrigger.emit({ action: 'fail-bug' })">
                  🐞 Log Bug &amp; Return
                </button>
              }
            </div>
          </div>
        }

        <!-- Human Approval Gate Card -->
        @if (stage.stageKind === 'approval') {
          <div class="gate-card approval-card">
            <div class="gate-head">
              <div>
                <strong>🛡️ {{ stage.approverRole || 'Reviewer' }} Gate</strong>
                <span class="gate-sub">{{ stage.title }}</span>
              </div>
              <span class="status-pill" [class]="'ap-' + (card().approvalGate?.status || 'pending')">
                {{ card().approvalGate?.status || 'pending' }}
              </span>
            </div>
            <input
              type="text"
              class="gate-notes-input"
              placeholder="Approval comments or change request notes..."
              [ngModel]="approvalNotes()"
              (ngModelChange)="approvalNotes.set($event)"
            />
            <div class="gate-actions">
              <button type="button" class="gate-btn success" (click)="submitApproval('approved')">
                ✓ Approve &amp; Advance
              </button>
              <button type="button" class="gate-btn danger" (click)="submitApproval('rejected')">
                ✕ Request Changes
              </button>
            </div>
          </div>
        }
      }

      <!-- QA Test Report Summary -->
      @if (card().agentRun?.report; as report) {
        <div class="test-report-card" [class.has-failures]="report.failed > 0">
          <div class="report-head">
            <strong>🧪 QA Test Execution Report</strong>
            @if (report.coveragePct !== undefined) {
              <span class="coverage-badge">{{ report.coveragePct }}% coverage</span>
            }
          </div>
          <div class="report-metrics">
            <span class="m-pass">✓ {{ report.passed }} Passed</span>
            <span class="m-fail">✕ {{ report.failed }} Failed</span>
            <span class="m-total">Total {{ report.total }}</span>
          </div>
          @if (report.summary) {
            <p class="gate-summary">{{ report.summary }}</p>
          }
        </div>
      }

      <!-- Activity & Traceability Audit Log -->
      @if ((card().activityLog || []).length > 0) {
        <div class="activity-section">
          <h6>📜 Agent &amp; Gate Activity</h6>
          <div class="activity-list">
            @for (entry of card().activityLog || []; track entry.id) {
              <div class="activity-row">
                <span class="actor-badge" [class.is-agent]="entry.actorType === 'agent'">
                  {{ entry.actorType === 'agent' ? '🤖' : '👤' }} {{ entry.actor }}
                </span>
                <span class="activity-action">{{ entry.action }}</span>
                <span class="activity-time">{{ entry.timestamp | date: 'shortTime' }}</span>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .agent-sdlc-panel {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .pipeline-strip {
        display: flex;
        align-items: center;
        gap: 4px;
        overflow-x: auto;
        padding: 8px;
        border-radius: 8px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
      }
      .agent-sdlc-panel.dark .pipeline-strip,
      .agent-sdlc-panel.dark .gate-card,
      .agent-sdlc-panel.dark .test-report-card {
        background: #1e293b;
        border-color: #334155;
      }
      .pipe-node {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 7px;
        border-radius: 999px;
        font-size: 10px;
        font-weight: 600;
        color: #64748b;
        white-space: nowrap;
      }
      .pipe-dot {
        width: 15px;
        height: 15px;
        border-radius: 50%;
        background: rgba(148, 163, 184, 0.25);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 9px;
      }
      .pipe-node.completed {
        color: #059669;
      }
      .pipe-node.completed .pipe-dot {
        background: rgba(16, 185, 129, 0.18);
      }
      .pipe-node.active {
        background: rgba(79, 70, 229, 0.14);
        color: #4f46e5;
      }
      .pipe-node.active .pipe-dot {
        background: #4f46e5;
        color: #ffffff;
      }
      .agent-sdlc-panel.dark .pipe-node.active {
        color: #a5b4fc;
      }
      .gate-card,
      .test-report-card {
        border: 1px solid #e2e8f0;
        border-radius: 9px;
        padding: 10px 12px;
        background: #f8fafc;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .agent-card {
        border-left: 3px solid #6366f1;
      }
      .approval-card {
        border-left: 3px solid #f59e0b;
      }
      .test-report-card {
        border-left: 3px solid #10b981;
      }
      .test-report-card.has-failures {
        border-left-color: #ef4444;
      }
      .gate-head,
      .report-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 8px;
        font-size: 12.5px;
      }
      .gate-sub {
        display: block;
        font-size: 11px;
        color: #64748b;
        margin-top: 2px;
      }
      .status-pill,
      .coverage-badge {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(100, 116, 139, 0.14);
      }
      .st-passed,
      .ap-approved {
        background: rgba(16, 185, 129, 0.16);
        color: #059669;
      }
      .st-failed,
      .ap-rejected {
        background: rgba(239, 68, 68, 0.16);
        color: #dc2626;
      }
      .ap-pending,
      .st-running {
        background: rgba(245, 158, 11, 0.16);
        color: #d97706;
      }
      .gate-summary {
        margin: 0;
        font-size: 12px;
        color: #64748b;
        line-height: 1.4;
      }
      .gate-notes-input {
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        padding: 6px 9px;
        font-size: 12px;
        background: transparent;
        color: inherit;
      }
      .agent-sdlc-panel.dark .gate-notes-input {
        border-color: #475569;
      }
      .gate-actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .gate-btn {
        border: none;
        border-radius: 6px;
        padding: 5px 11px;
        font-size: 11.5px;
        font-weight: 650;
        cursor: pointer;
      }
      .gate-btn.primary {
        background: #4f46e5;
        color: #ffffff;
      }
      .gate-btn.success {
        background: #10b981;
        color: #ffffff;
      }
      .gate-btn.danger {
        background: rgba(239, 68, 68, 0.14);
        color: #dc2626;
      }
      .report-metrics {
        display: flex;
        gap: 12px;
        font-size: 11.5px;
        font-weight: 700;
      }
      .m-pass {
        color: #10b981;
      }
      .m-fail {
        color: #ef4444;
      }
      .activity-section h6 {
        margin: 0 0 6px;
        font-size: 11.5px;
        font-weight: 700;
        color: #64748b;
      }
      .activity-list {
        display: flex;
        flex-direction: column;
        gap: 5px;
        max-height: 140px;
        overflow-y: auto;
      }
      .activity-row {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 11px;
      }
      .actor-badge {
        font-weight: 700;
        white-space: nowrap;
      }
      .activity-action {
        flex: 1;
        color: #64748b;
      }
      .activity-time {
        font-size: 10px;
        color: #94a3b8;
      }
    `,
  ],
})
export class KanbanAgentPanelComponent {
  card = input.required<KanbanCard>();
  columns = input<KanbanColumn[]>([]);
  dark = input(false);

  agentTrigger = output<{ action: 'run' | 'fail-bug' }>();
  approvalSubmit = output<{ decision: 'approved' | 'rejected'; notes: string }>();

  approvalNotes = signal('');

  currentColIndex = computed(() => this.columns().findIndex(c => c.id === this.card().columnId));
  currentStage = computed(() => this.columns()[this.currentColIndex()] ?? null);

  submitApproval(decision: 'approved' | 'rejected'): void {
    this.approvalSubmit.emit({ decision, notes: this.approvalNotes().trim() });
    this.approvalNotes.set('');
  }
}
