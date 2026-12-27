import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { KanbanAgentActionType, KanbanCard, KanbanColumn } from '../models';

@Component({
  selector: 'ngx-kanban-agent-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="agent-sdlc-panel" [class.dark]="dark()">
      <!-- SDLC Pipeline Stepper -->
      @if (columns().length > 0) {
        <div class="pipeline-strip" aria-label="Workflow stages">
          @for (col of columns(); track col.id; let idx = $index) {
            <div
              class="pipe-node"
              [class.completed]="idx < currentColIndex()"
              [class.active]="col.id === card().columnId"
              [class.is-agent]="col.stageKind === 'agent'"
              [class.is-approval]="col.stageKind === 'approval'"
              [title]="
                col.title +
                (col.agentName ? ' (' + col.agentName + ')' : col.approverRole ? ' (' + col.approverRole + ')' : '')
              "
            >
              <span class="pipe-dot">
                @if (idx < currentColIndex()) {
                  ✓
                } @else if (col.stageKind === 'agent') {
                  AI
                } @else if (col.stageKind === 'approval') {
                  G
                } @else {
                  {{ idx + 1 }}
                }
              </span>
              <span class="pipe-name">{{ col.title }}</span>
            </div>
            @if (idx < columns().length - 1) {
              <span class="pipe-arrow" aria-hidden="true">›</span>
            }
          }
        </div>
      }

      <!-- Telemetry KPI Strip -->
      @if (card().agentRun; as run) {
        <div class="telemetry-strip">
          <div class="tele-cell">
            <span class="tele-lbl">Status</span>
            <span class="status-pill" [class]="'st-' + run.status">
              @if (run.status === 'running' || isRunning()) {
                <span class="pulse-dot"></span>
              }
              {{ isRunning() ? 'running' : run.status }}
            </span>
          </div>
          <div class="tele-cell">
            <span class="tele-lbl">Iteration</span>
            <span class="tele-val" [class.warn]="isNearMaxIterations()">
              #{{ run.iteration || 1 }}
              @if (maxIterations()) {
                /{{ maxIterations() }}
              }
            </span>
          </div>
          @if (run.model) {
            <div class="tele-cell">
              <span class="tele-lbl">Model</span>
              <code class="tele-code">{{ run.model }}</code>
            </div>
          }
          @if (run.durationMs !== undefined) {
            <div class="tele-cell">
              <span class="tele-lbl">Duration</span>
              <span class="tele-val">{{ formatDuration(run.durationMs) }}</span>
            </div>
          }
          @if (run.tokensUsed !== undefined) {
            <div class="tele-cell">
              <span class="tele-lbl">Tokens</span>
              <span class="tele-val">{{ formatTokens(run.tokensUsed) }}</span>
            </div>
          }
          @if (run.costUsd !== undefined) {
            <div class="tele-cell">
              <span class="tele-lbl">Cost</span>
              <span class="tele-val">\${{ run.costUsd.toFixed(3) }}</span>
            </div>
          }
          @if (run.confidencePct !== undefined) {
            <div class="tele-cell">
              <span class="tele-lbl">Confidence</span>
              <span class="tele-val" [class.good]="run.confidencePct >= 80" [class.warn]="run.confidencePct < 60">
                {{ run.confidencePct }}%
              </span>
            </div>
          }
        </div>
      }

      <!-- Agent Stage Execution Card -->
      @if (currentStage(); as stage) {
        @if (stage.stageKind === 'agent') {
          <div class="gate-card agent-card" [class.is-running]="effectiveRunning()">
            <div class="gate-head">
              <div>
                <strong class="gate-title">
                  <span class="agent-icon">🤖</span>
                  {{ stage.agentName || stage.title }}
                </strong>
                <span class="gate-sub">
                  @if (stage.autoAdvance) {
                    <span class="mini-badge auto">Auto-advance</span>
                  } @else {
                    <span class="mini-badge">Manual gate</span>
                  }
                  @if (card().agentRun?.runId) {
                    · <code>{{ card().agentRun?.runId }}</code>
                  }
                  @if (card().agentRun?.branchName) {
                    · <code>{{ card().agentRun?.branchName }}</code>
                  }
                </span>
              </div>
              @if (card().agentRun?.prStatus) {
                <span class="pr-chip" [class]="'pr-' + card().agentRun?.prStatus">
                  PR {{ card().agentRun?.prStatus | uppercase }}
                </span>
              }
            </div>

            @if (card().agentRun?.summary) {
              <p class="gate-summary">{{ card().agentRun?.summary }}</p>
            }

            @if (card().agentRun?.errorMessage) {
              <div class="error-callout" role="alert">
                <strong>Run Error:</strong> {{ card().agentRun?.errorMessage }}
              </div>
            }

            @if (effectiveRunning()) {
              <div class="running-bar" aria-label="Agent executing">
                <div class="running-bar-fill"></div>
              </div>
            }

            <div class="gate-actions">
              @if (effectiveRunning()) {
                <button
                  type="button"
                  class="gate-btn secondary"
                  [disabled]="!canRunAgents()"
                  (click)="agentTrigger.emit({ action: 'pause' })"
                >
                  ⏸ Pause
                </button>
                <button
                  type="button"
                  class="gate-btn danger"
                  [disabled]="!canRunAgents()"
                  (click)="agentTrigger.emit({ action: 'cancel' })"
                >
                  ■ Cancel Run
                </button>
              } @else if (card().agentRun?.status === 'paused') {
                <button
                  type="button"
                  class="gate-btn primary"
                  [disabled]="!canRunAgents()"
                  (click)="agentTrigger.emit({ action: 'resume' })"
                >
                  ▶ Resume Agent
                </button>
                <button
                  type="button"
                  class="gate-btn danger"
                  [disabled]="!canRunAgents()"
                  (click)="agentTrigger.emit({ action: 'cancel' })"
                >
                  ■ Cancel
                </button>
              } @else if (card().agentRun?.status === 'failed' || card().agentRun?.status === 'cancelled') {
                <button
                  type="button"
                  class="gate-btn primary"
                  [disabled]="!canRunAgents()"
                  (click)="agentTrigger.emit({ action: 'retry' })"
                >
                  ↻ Retry Run
                </button>
                <button
                  type="button"
                  class="gate-btn secondary"
                  [disabled]="!canRunAgents()"
                  (click)="agentTrigger.emit({ action: 'rollback' })"
                >
                  ↩ Rollback Stage
                </button>
              } @else {
                <button
                  type="button"
                  class="gate-btn primary"
                  [disabled]="!canRunAgents()"
                  [title]="
                    canRunAgents() ? 'Trigger automated stage agent' : 'Agent execution disabled by board permissions'
                  "
                  (click)="agentTrigger.emit({ action: 'run' })"
                >
                  ▶ Run {{ stage.agentName || 'Agent' }}
                </button>
              }
              @if (stage.rejectColumnId && !effectiveRunning()) {
                <button
                  type="button"
                  class="gate-btn danger"
                  [disabled]="!canRunAgents()"
                  (click)="agentTrigger.emit({ action: 'fail-bug' })"
                >
                  Log Bug &amp; Return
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
                <strong class="gate-title">🛡️ {{ stage.approverRole || 'Reviewer' }} Approval Gate</strong>
                <span class="gate-sub">
                  {{ stage.title }}
                  @if (stage.slaMinutes) {
                    · SLA {{ stage.slaMinutes }}m
                  }
                  @if ((card().agentRun?.artifacts || []).length > 0) {
                    · {{ card().agentRun?.artifacts?.length }} artifact(s) ready for review
                  }
                </span>
              </div>
              <span class="status-pill" [class]="'ap-' + (card().approvalGate?.status || 'pending')">
                {{ card().approvalGate?.status || 'pending' }}
              </span>
            </div>
            @if (card().approvalGate?.notes) {
              <p class="gate-summary"><em>Last review note:</em> {{ card().approvalGate?.notes }}</p>
            }
            <textarea
              rows="2"
              class="gate-notes-input"
              aria-label="Approval notes"
              placeholder="Add review notes, feedback, or change request instructions for the agent..."
              [ngModel]="approvalNotes()"
              (ngModelChange)="approvalNotes.set($event)"
            ></textarea>
            <div class="gate-actions">
              <button
                type="button"
                class="gate-btn success"
                [disabled]="!canApprove()"
                [title]="canApprove() ? 'Approve gate and advance' : 'Approvals disabled by board permissions'"
                (click)="submitApproval('approved')"
              >
                ✓ Approve &amp; Advance
              </button>
              <button
                type="button"
                class="gate-btn danger"
                [disabled]="!canApprove()"
                (click)="submitApproval('rejected')"
              >
                ✕ Request Changes
              </button>
            </div>
          </div>
        }
      }

      <!-- Agent Artifacts & Diff Preview -->
      @if ((card().agentRun?.artifacts || []).length > 0) {
        <div class="panel-block">
          <div class="block-head">
            <h6>Generated Artifacts &amp; Diffs ({{ card().agentRun?.artifacts?.length }})</h6>
          </div>
          <div class="artifact-list">
            @for (art of card().agentRun?.artifacts || []; track art.id) {
              <div class="artifact-card">
                <div class="artifact-head">
                  <div class="artifact-title-row">
                    <span class="art-kind-pill" [class]="'ak-' + art.kind">{{ art.kind }}</span>
                    <strong>{{ art.title }}</strong>
                  </div>
                  <div class="artifact-actions">
                    @if (art.preview) {
                      <button type="button" class="mini-link-btn" (click)="toggleArtifact(art.id)">
                        {{ expandedArtifactId() === art.id ? 'Hide Preview' : 'Preview' }}
                      </button>
                    }
                    @if (safeUrl(art.url); as href) {
                      <a class="mini-link-btn" [href]="href" target="_blank" rel="noopener noreferrer">Open ↗</a>
                    }
                  </div>
                </div>
                @if (art.preview && expandedArtifactId() === art.id) {
                  <pre class="artifact-preview" [class.is-diff]="art.kind === 'diff'">{{ art.preview }}</pre>
                }
              </div>
            }
          </div>
        </div>
      }

      <!-- Live Terminal Log Stream -->
      @if ((card().agentRun?.logs || []).length > 0) {
        <div class="terminal-box">
          <div class="terminal-head">
            <div class="term-title-group">
              <span class="term-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <strong>Agent Execution Logs</strong>
              <span class="term-count">{{ filteredLogs().length }}</span>
            </div>
            <div class="term-controls">
              <select
                class="term-select"
                aria-label="Filter log level"
                [ngModel]="logLevelFilter()"
                (ngModelChange)="logLevelFilter.set($event)"
              >
                <option value="all">All</option>
                <option value="info">Info</option>
                <option value="tool">Tool</option>
                <option value="diff">Diff</option>
                <option value="warn">Warn</option>
                <option value="error">Error</option>
              </select>
              <button type="button" class="term-btn" (click)="copyLogs()">
                {{ logsCopied() ? 'Copied' : 'Copy' }}
              </button>
            </div>
          </div>
          <div class="terminal-body" role="log" aria-live="polite">
            @for (entry of filteredLogs(); track entry.id) {
              <div class="log-row" [class]="'lvl-' + entry.level">
                <span class="log-ts">{{ entry.timestamp | date: 'HH:mm:ss' }}</span>
                <span class="log-lvl">{{ entry.level | uppercase }}</span>
                @if (entry.toolName) {
                  <span class="log-tool">[{{ entry.toolName }}]</span>
                }
                <span class="log-msg">{{ entry.message }}</span>
              </div>
            }
          </div>
        </div>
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
          <div class="qa-bar">
            <div class="qa-bar-pass" [style.width.%]="qaPassPct(report.passed, report.total)"></div>
            <div class="qa-bar-fail" [style.width.%]="qaPassPct(report.failed, report.total)"></div>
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

      <!-- Iteration Run History -->
      @if ((card().agentRun?.runHistory || []).length > 0) {
        <div class="panel-block">
          <h6>Execution History ({{ card().agentRun?.runHistory?.length }})</h6>
          <div class="history-list">
            @for (h of card().agentRun?.runHistory || []; track h.id) {
              <div class="history-row">
                <span class="hist-iter">#{{ h.iteration }}</span>
                <span class="hist-agent">{{ h.agentName }}</span>
                <span class="status-pill" [class]="'st-' + h.status">{{ h.status }}</span>
                <span class="hist-meta">
                  @if (h.durationMs !== undefined) {
                    {{ formatDuration(h.durationMs) }}
                  }
                  @if (h.tokensUsed !== undefined) {
                    · {{ formatTokens(h.tokensUsed) }} tok
                  }
                  @if (h.costUsd !== undefined) {
                    · \${{ h.costUsd.toFixed(3) }}
                  }
                </span>
                @if (h.summary) {
                  <span class="hist-summary">{{ h.summary }}</span>
                }
              </div>
            }
          </div>
        </div>
      }

      <!-- Activity & Traceability Audit Log -->
      @if (showActivity() && (card().activityLog || []).length > 0) {
        <div class="panel-block">
          <h6>Agent &amp; Gate Activity</h6>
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
        gap: 12px;
      }
      .pipeline-strip {
        display: flex;
        align-items: center;
        gap: 2px;
        overflow-x: auto;
        padding: 8px 10px;
        border-radius: 10px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
      }
      .pipe-arrow {
        color: #94a3b8;
        font-size: 13px;
        padding: 0 2px;
      }
      .pipe-node {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 8px;
        border-radius: 999px;
        font-size: 10.5px;
        font-weight: 600;
        color: #64748b;
        white-space: nowrap;
      }
      .pipe-dot {
        width: 17px;
        height: 17px;
        border-radius: 50%;
        background: rgba(148, 163, 184, 0.25);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        font-size: 8.5px;
        font-weight: 800;
      }
      .pipe-node.completed {
        color: #059669;
      }
      .pipe-node.completed .pipe-dot {
        background: rgba(16, 185, 129, 0.2);
      }
      .pipe-node.active {
        background: rgba(79, 70, 229, 0.14);
        color: #4f46e5;
      }
      .pipe-node.active .pipe-dot {
        background: #4f46e5;
        color: #fff;
      }
      .telemetry-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding: 9px 12px;
        border-radius: 10px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
      }
      .tele-cell {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 68px;
      }
      .tele-lbl {
        font-size: 9.5px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.4px;
        color: #64748b;
      }
      .tele-val {
        font-size: 12px;
        font-weight: 700;
      }
      .tele-val.good {
        color: #059669;
      }
      .tele-val.warn {
        color: #d97706;
      }
      .tele-code {
        font-size: 10.5px;
        font-weight: 600;
        padding: 1px 5px;
        border-radius: 4px;
        background: rgba(99, 102, 241, 0.1);
        color: #4f46e5;
      }
      .gate-card,
      .test-report-card,
      .panel-block {
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 11px 13px;
        background: #f8fafc;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .agent-card {
        border-left: 3px solid #6366f1;
      }
      .agent-card.is-running {
        border-color: rgba(99, 102, 241, 0.55);
        box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1);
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
      .report-head,
      .block-head {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 8px;
        font-size: 12.5px;
      }
      .gate-title {
        display: inline-flex;
        align-items: center;
        gap: 5px;
      }
      .gate-sub {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px;
        font-size: 11px;
        color: #64748b;
        margin-top: 3px;
      }
      .mini-badge,
      .pr-chip,
      .art-kind-pill,
      .status-pill,
      .coverage-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.3px;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(100, 116, 139, 0.14);
        width: fit-content;
      }
      .mini-badge.auto {
        background: rgba(99, 102, 241, 0.14);
        color: #4f46e5;
      }
      .pr-open {
        background: rgba(59, 130, 246, 0.14);
        color: #2563eb;
      }
      .pr-approved {
        background: rgba(16, 185, 129, 0.16);
        color: #059669;
      }
      .pr-merged {
        background: rgba(139, 92, 246, 0.16);
        color: #7c3aed;
      }
      .st-passed,
      .ap-approved {
        background: rgba(16, 185, 129, 0.16);
        color: #059669;
      }
      .st-failed,
      .ap-rejected,
      .st-cancelled {
        background: rgba(239, 68, 68, 0.16);
        color: #dc2626;
      }
      .ap-pending,
      .st-paused,
      .st-awaiting-approval {
        background: rgba(245, 158, 11, 0.16);
        color: #b45309;
      }
      .st-running,
      .st-queued {
        background: rgba(99, 102, 241, 0.18);
        color: #4f46e5;
      }
      .pulse-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
        animation: pulseGlow 1.1s ease-in-out infinite;
      }
      @keyframes pulseGlow {
        0%,
        100% {
          opacity: 1;
          transform: scale(1);
        }
        50% {
          opacity: 0.35;
          transform: scale(0.75);
        }
      }
      .running-bar {
        height: 4px;
        border-radius: 999px;
        background: rgba(99, 102, 241, 0.18);
        overflow: hidden;
      }
      .running-bar-fill {
        width: 42%;
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #6366f1, #06b6d4, #6366f1);
        animation: slideBar 1.2s ease-in-out infinite;
      }
      @keyframes slideBar {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(260%);
        }
      }
      .error-callout {
        padding: 7px 10px;
        border-radius: 7px;
        background: rgba(239, 68, 68, 0.1);
        border: 1px solid rgba(239, 68, 68, 0.28);
        color: #b91c1c;
        font-size: 11.5px;
      }
      .gate-summary {
        margin: 0;
        font-size: 12px;
        color: #64748b;
        line-height: 1.45;
      }
      .gate-notes-input {
        border: 1px solid #cbd5e1;
        border-radius: 7px;
        padding: 7px 10px;
        font-size: 12px;
        font-family: inherit;
        background: transparent;
        color: inherit;
        resize: vertical;
      }
      .gate-actions {
        display: flex;
        gap: 7px;
        flex-wrap: wrap;
      }
      .gate-btn {
        border: none;
        border-radius: 7px;
        padding: 6px 11px;
        font-size: 11.5px;
        font-weight: 650;
        cursor: pointer;
        transition: opacity 0.15s;
      }
      .gate-btn:hover:not(:disabled) {
        opacity: 0.9;
      }
      .gate-btn.primary {
        background: #4f46e5;
        color: #fff;
      }
      .gate-btn.success {
        background: #10b981;
        color: #fff;
      }
      .gate-btn.secondary {
        background: rgba(100, 116, 139, 0.16);
        color: inherit;
      }
      .gate-btn.danger {
        background: rgba(239, 68, 68, 0.14);
        color: #dc2626;
      }
      .gate-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .artifact-list {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .artifact-card {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: #fff;
        padding: 8px 10px;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .artifact-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        font-size: 12px;
      }
      .artifact-title-row,
      .artifact-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .ak-diff {
        background: rgba(59, 130, 246, 0.14);
        color: #2563eb;
      }
      .ak-spec,
      .ak-arch {
        background: rgba(139, 92, 246, 0.14);
        color: #7c3aed;
      }
      .ak-pr {
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
      }
      .ak-test-report {
        background: rgba(236, 72, 153, 0.14);
        color: #be185d;
      }
      .mini-link-btn {
        border: 1px solid #cbd5e1;
        background: transparent;
        color: #4f46e5;
        border-radius: 5px;
        padding: 2px 7px;
        font-size: 10.5px;
        font-weight: 650;
        text-decoration: none;
        cursor: pointer;
      }
      .artifact-preview {
        margin: 0;
        padding: 9px 10px;
        border-radius: 7px;
        background: #0f172a;
        color: #e2e8f0;
        font-family: 'SF Mono', Consolas, monospace;
        font-size: 11px;
        line-height: 1.5;
        overflow-x: auto;
        max-height: 200px;
      }
      .terminal-box {
        border-radius: 10px;
        overflow: hidden;
        border: 1px solid #1e293b;
        background: #0b1120;
        color: #e2e8f0;
      }
      .terminal-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 7px 11px;
        background: #111827;
        border-bottom: 1px solid #1f2937;
        font-size: 11.5px;
      }
      .term-title-group,
      .term-controls {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .term-dots {
        display: inline-flex;
        gap: 3px;
      }
      .term-dots i {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #475569;
        display: block;
      }
      .term-count {
        font-size: 10px;
        color: #94a3b8;
        background: #1e293b;
        padding: 1px 6px;
        border-radius: 999px;
      }
      .term-select,
      .term-btn {
        border: 1px solid #334155;
        background: #1e293b;
        color: #e2e8f0;
        border-radius: 5px;
        padding: 2px 7px;
        font-size: 10.5px;
        cursor: pointer;
      }
      .terminal-body {
        max-height: 190px;
        overflow-y: auto;
        padding: 8px 11px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-family: 'SF Mono', Consolas, Monaco, monospace;
        font-size: 11px;
        line-height: 1.45;
      }
      .log-row {
        display: flex;
        align-items: flex-start;
        gap: 7px;
      }
      .log-ts {
        color: #64748b;
        flex-shrink: 0;
      }
      .log-lvl {
        font-weight: 700;
        font-size: 9.5px;
        padding: 0 4px;
        border-radius: 3px;
        flex-shrink: 0;
        background: rgba(148, 163, 184, 0.16);
        color: #94a3b8;
      }
      .lvl-tool .log-lvl {
        background: rgba(56, 189, 248, 0.18);
        color: #38bdf8;
      }
      .lvl-diff .log-lvl {
        background: rgba(167, 139, 250, 0.2);
        color: #c4b5fd;
      }
      .lvl-warn .log-lvl {
        background: rgba(245, 158, 11, 0.2);
        color: #fcd34d;
      }
      .lvl-error .log-lvl {
        background: rgba(239, 68, 68, 0.22);
        color: #fca5a5;
      }
      .log-tool {
        color: #38bdf8;
        font-weight: 600;
      }
      .log-msg {
        color: #e2e8f0;
        word-break: break-word;
      }
      .qa-bar {
        display: flex;
        height: 6px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.25);
        overflow: hidden;
      }
      .qa-bar-pass {
        background: #10b981;
      }
      .qa-bar-fail {
        background: #ef4444;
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
      h6 {
        margin: 0;
        font-size: 11.5px;
        font-weight: 700;
        color: #64748b;
      }
      .history-list,
      .activity-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
        max-height: 150px;
        overflow-y: auto;
      }
      .history-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        font-size: 11px;
        padding: 5px 8px;
        border-radius: 6px;
        background: rgba(148, 163, 184, 0.08);
      }
      .hist-iter {
        font-family: monospace;
        font-weight: 700;
        color: #6366f1;
      }
      .hist-agent {
        font-weight: 700;
      }
      .hist-meta {
        color: #64748b;
        margin-left: auto;
      }
      .hist-summary {
        width: 100%;
        color: #64748b;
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
      .agent-sdlc-panel.dark .pipeline-strip,
      .agent-sdlc-panel.dark .telemetry-strip,
      .agent-sdlc-panel.dark .gate-card,
      .agent-sdlc-panel.dark .test-report-card,
      .agent-sdlc-panel.dark .panel-block {
        background: #1e293b;
        border-color: #334155;
      }
      .agent-sdlc-panel.dark .artifact-card {
        background: #0f172a;
        border-color: #334155;
      }
      .agent-sdlc-panel.dark .gate-notes-input,
      .agent-sdlc-panel.dark .mini-link-btn {
        border-color: #475569;
      }
      .agent-sdlc-panel.dark .pipe-node.active,
      .agent-sdlc-panel.dark .tele-code,
      .agent-sdlc-panel.dark .mini-link-btn {
        color: #a5b4fc;
      }
      .agent-sdlc-panel.dark .error-callout {
        color: #fca5a5;
      }
    `,
  ],
})
export class KanbanAgentPanelComponent {
  card = input.required<KanbanCard>();
  columns = input<KanbanColumn[]>([]);
  dark = input(false);
  canRunAgents = input(true);
  canApprove = input(true);
  isRunning = input(false);
  showActivity = input(true);

  agentTrigger = output<{ action: KanbanAgentActionType }>();
  approvalSubmit = output<{ decision: 'approved' | 'rejected'; notes: string }>();

  approvalNotes = signal('');
  logLevelFilter = signal<'all' | 'info' | 'tool' | 'diff' | 'warn' | 'error'>('all');
  expandedArtifactId = signal<string | null>(null);
  logsCopied = signal(false);

  currentColIndex = computed(() => this.columns().findIndex(c => c.id === this.card().columnId));
  currentStage = computed(() => this.columns()[this.currentColIndex()] ?? null);
  effectiveRunning = computed(() => this.isRunning() || this.card().agentRun?.status === 'running');
  maxIterations = computed(() => this.card().agentRun?.maxIterations ?? this.currentStage()?.maxIterations ?? 0);
  isNearMaxIterations = computed(() => {
    const max = this.maxIterations();
    const cur = this.card().agentRun?.iteration ?? 1;
    return max > 0 && cur >= max;
  });

  filteredLogs = computed(() => {
    const logs = this.card().agentRun?.logs ?? [];
    const level = this.logLevelFilter();
    return level === 'all' ? logs : logs.filter(l => l.level === level);
  });

  toggleArtifact(id: string): void {
    this.expandedArtifactId.update(cur => (cur === id ? null : id));
  }

  submitApproval(decision: 'approved' | 'rejected'): void {
    this.approvalSubmit.emit({ decision, notes: this.approvalNotes().trim() });
    this.approvalNotes.set('');
  }

  qaPassPct(value: number, total: number): number {
    return total > 0 ? Math.round((value / total) * 100) : 0;
  }

  formatDuration(ms: number): string {
    if (ms < 1000) return `${ms}ms`;
    const secs = ms / 1000;
    return secs < 60 ? `${secs.toFixed(1)}s` : `${Math.floor(secs / 60)}m ${Math.round(secs % 60)}s`;
  }

  formatTokens(tokens: number): string {
    return tokens >= 1000 ? `${(tokens / 1000).toFixed(1)}k` : `${tokens}`;
  }

  safeUrl(url?: string): string | null {
    if (!url) return null;
    try {
      const parsed = new URL(url, 'https://placeholder.local');
      return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? url : null;
    } catch {
      return null;
    }
  }

  copyLogs(): void {
    const lines = this.filteredLogs().map(
      l => `[${l.level.toUpperCase()}] ${l.toolName ? `[${l.toolName}] ` : ''}${l.message}`
    );
    const text = lines.join('\n');
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => undefined);
    }
    this.logsCopied.set(true);
    setTimeout(() => this.logsCopied.set(false), 1500);
  }
}
