import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import type { AIArtifact, AICitation, AIReasoningTrace, AIToolApproval, AgentStep } from '../models';

@Component({
  selector: 'ngx-ai-chat-message-extras',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Collapsible Reasoning / Chain-of-Thought Block -->
    @if (reasoning(); as r) {
      <div class="reasoning-box" [class.thinking]="r.isThinking">
        <button
          type="button"
          class="reasoning-trigger"
          [attr.aria-expanded]="!reasoningCollapsed()"
          (click)="toggleReasoning(r)"
        >
          <span class="reasoning-badge">
            @if (r.isThinking) {
              <span class="thinking-pulse"></span>
              <span>Thinking...</span>
            } @else {
              <span>🧠 Thought Process</span>
            }
          </span>
          @if (r.duration) {
            <span class="reasoning-duration">{{ r.duration }}</span>
          }
          <span class="reasoning-summary">{{ r.summary || 'View reasoning steps' }}</span>
          <span class="chevron" [class.expanded]="!reasoningCollapsed()">▾</span>
        </button>
        @if (!reasoningCollapsed()) {
          <div class="reasoning-content">{{ r.content }}</div>
        }
      </div>
    }

    <!-- Human-in-the-Loop Tool Approval Card -->
    @if (toolApproval(); as tool) {
      <div
        class="tool-approval-card"
        [class.approved]="tool.status === 'approved'"
        [class.rejected]="tool.status === 'rejected'"
      >
        <div class="tool-header">
          <div class="tool-title-wrap">
            <span class="tool-icon">🛡️</span>
            <div>
              <div class="tool-name">{{ tool.toolName }}</div>
              @if (tool.description) {
                <div class="tool-desc">{{ tool.description }}</div>
              }
            </div>
          </div>
          <span class="tool-status-pill" [class]="tool.status">
            {{ tool.status === 'pending' ? 'Approval Required' : tool.status === 'approved' ? 'Approved' : 'Rejected' }}
          </span>
        </div>

        @if (tool.parameters) {
          <pre class="tool-params"><code>{{ tool.parameters }}</code></pre>
        }

        @if (tool.status === 'pending') {
          <div class="tool-actions">
            <button type="button" class="tool-btn reject" (click)="toolDecision.emit('rejected')">Decline</button>
            <button type="button" class="tool-btn approve" (click)="toolDecision.emit('approved')">
              Approve &amp; Run
            </button>
          </div>
        }
      </div>
    }

    <!-- Side Artifact / Canvas Launch Card -->
    @if (artifact(); as art) {
      <button type="button" class="artifact-card-trigger" (click)="openArtifact.emit(art)">
        <div class="artifact-icon-box">✨</div>
        <div class="artifact-meta">
          <span class="artifact-title">{{ art.title }}</span>
          <span class="artifact-sub">{{ art.language || art.type | uppercase }} · Interactive Artifact</span>
        </div>
        <span class="artifact-cta">Open →</span>
      </button>
    }

    <!-- Citations & Sources Attribution Pills -->
    @if (citations() && citations()!.length > 0) {
      <div class="citations-bar">
        <span class="citations-label">Sources:</span>
        @for (cit of citations(); track cit.id; let idx = $index) {
          <button
            type="button"
            class="citation-chip"
            [title]="cit.snippet || cit.title"
            (click)="citationClick.emit(cit)"
          >
            <span class="citation-index">{{ cit.label || idx + 1 }}</span>
            <span class="citation-title">{{ cit.title }}</span>
            @if (cit.score !== undefined) {
              <span class="citation-score">{{ (cit.score * 100).toFixed(0) }}%</span>
            }
          </button>
        }
      </div>
    }

    <!-- Execution Agent Steps (Accordion) -->
    @if (steps() && steps()!.length > 0) {
      <div class="agent-steps-container">
        <div class="steps-header">
          <span class="steps-title-text">Execution Steps</span>
          <span class="steps-badge">{{ getCompletedStepsCount(steps()!) }}/{{ steps()!.length }}</span>
        </div>
        <div class="steps-list">
          @for (step of steps(); track step.id) {
            <div class="agent-step-item" [class.step-error]="step.status === 'error'">
              <div
                class="step-summary"
                role="button"
                tabindex="0"
                (click)="toggleStep(step)"
                (keydown.enter)="toggleStep(step)"
                (keydown.space)="$event.preventDefault(); toggleStep(step)"
              >
                <span
                  class="step-status-icon"
                  [class.running]="step.status === 'running'"
                  [class.success]="step.status === 'success'"
                  [class.error]="step.status === 'error'"
                >
                  @if (step.status === 'running') {
                    <span class="spinner"></span>
                  } @else if (step.status === 'success') {
                    ✓
                  } @else {
                    ✕
                  }
                </span>
                <span class="step-name">{{ step.name }}</span>
                @if (step.duration) {
                  <span class="step-duration">{{ step.duration }}</span>
                }
                <span class="step-chevron" [class.expanded]="!step.collapsed">▼</span>
              </div>

              @if (!step.collapsed) {
                <div class="step-details">
                  @if (step.input) {
                    <div class="step-detail-section">
                      <div class="detail-label">Input Parameters</div>
                      <pre class="detail-code"><code>{{ step.input }}</code></pre>
                    </div>
                  }
                  @if (step.output) {
                    <div class="step-detail-section">
                      <div class="detail-label">Output Result</div>
                      <pre class="detail-code"><code>{{ step.output }}</code></pre>
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      </div>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .reasoning-box {
        margin-top: 8px;
        border: 1px solid rgba(99, 102, 241, 0.25);
        border-radius: 8px;
        background: rgba(99, 102, 241, 0.04);
        overflow: hidden;
      }
      .reasoning-trigger {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 10px;
        background: transparent;
        border: none;
        cursor: pointer;
        text-align: left;
        color: inherit;
        font-family: inherit;
        font-size: 12px;
      }
      .reasoning-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-weight: 700;
        color: #4f46e5;
        white-space: nowrap;
      }
      .thinking-pulse {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #6366f1;
        animation: pulseRing 1.2s infinite;
      }
      .reasoning-duration {
        font-size: 11px;
        font-family: monospace;
        padding: 1px 6px;
        border-radius: 999px;
        background: rgba(99, 102, 241, 0.12);
        color: #4f46e5;
      }
      .reasoning-summary {
        flex: 1;
        font-size: 11px;
        opacity: 0.72;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .chevron {
        font-size: 11px;
        opacity: 0.65;
        transition: transform 0.2s;
      }
      .chevron.expanded {
        transform: rotate(180deg);
      }
      .reasoning-content {
        padding: 8px 12px 10px;
        font-size: 12px;
        line-height: 1.5;
        border-top: 1px solid rgba(99, 102, 241, 0.14);
        opacity: 0.85;
        white-space: pre-wrap;
      }
      .tool-approval-card {
        margin-top: 6px;
        border: 1px solid rgba(245, 158, 11, 0.4);
        background: rgba(245, 158, 11, 0.06);
        border-radius: 10px;
        padding: 10px 12px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .tool-approval-card.approved {
        border-color: rgba(16, 185, 129, 0.4);
        background: rgba(16, 185, 129, 0.06);
      }
      .tool-approval-card.rejected {
        border-color: rgba(239, 68, 68, 0.35);
        background: rgba(239, 68, 68, 0.05);
      }
      .tool-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 8px;
      }
      .tool-title-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .tool-icon {
        font-size: 16px;
      }
      .tool-name {
        font-size: 12px;
        font-weight: 700;
      }
      .tool-desc {
        font-size: 11px;
        opacity: 0.78;
      }
      .tool-status-pill {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
        text-transform: uppercase;
        white-space: nowrap;
      }
      .tool-status-pill.pending {
        background: rgba(245, 158, 11, 0.16);
        color: #b45309;
      }
      .tool-status-pill.approved {
        background: rgba(16, 185, 129, 0.16);
        color: #047857;
      }
      .tool-status-pill.rejected {
        background: rgba(239, 68, 68, 0.16);
        color: #b91c1c;
      }
      .tool-params {
        margin: 0;
        padding: 8px 10px;
        border-radius: 6px;
        background: #0f172a;
        color: #cbd5e1;
        font-size: 11px;
        overflow-x: auto;
      }
      .tool-actions {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
      }
      .tool-btn {
        border-radius: 6px;
        padding: 5px 12px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        border: 1px solid transparent;
      }
      .tool-btn.reject {
        background: transparent;
        border-color: rgba(100, 116, 139, 0.35);
        color: inherit;
      }
      .tool-btn.approve {
        background: #4f46e5;
        color: #ffffff;
      }
      .tool-btn.approve:hover {
        background: #4338ca;
      }
      .artifact-card-trigger {
        margin-top: 6px;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px 12px;
        border-radius: 10px;
        border: 1px solid rgba(59, 130, 246, 0.3);
        background: rgba(59, 130, 246, 0.06);
        color: inherit;
        cursor: pointer;
        text-align: left;
        transition: all 0.15s;
      }
      .artifact-card-trigger:hover {
        border-color: #3b82f6;
        background: rgba(59, 130, 246, 0.12);
      }
      .artifact-icon-box {
        width: 30px;
        height: 30px;
        border-radius: 8px;
        background: rgba(59, 130, 246, 0.16);
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .artifact-meta {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 1px;
      }
      .artifact-title {
        font-size: 12.5px;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .artifact-sub {
        font-size: 10.5px;
        opacity: 0.72;
      }
      .artifact-cta {
        font-size: 11px;
        font-weight: 700;
        color: #3b82f6;
      }
      .citations-bar {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 4px;
      }
      .citations-label {
        font-size: 11px;
        font-weight: 700;
        color: #64748b;
      }
      .citation-chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 8px;
        border-radius: 999px;
        border: 1px solid rgba(100, 116, 139, 0.25);
        background: rgba(148, 163, 184, 0.08);
        color: inherit;
        font-size: 11px;
        cursor: pointer;
        max-width: 210px;
      }
      .citation-chip:hover {
        border-color: #4f46e5;
      }
      .citation-index {
        font-size: 10px;
        font-weight: 700;
        width: 16px;
        height: 16px;
        border-radius: 50%;
        background: #4f46e5;
        color: #fff;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .citation-title {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-weight: 600;
      }
      .citation-score {
        font-size: 10px;
        color: #10b981;
        font-weight: 700;
      }
      :host-context(.dark-mode) .reasoning-badge,
      :host-context(.dark-mode) .reasoning-duration {
        color: #a5b4fc;
      }
      :host-context(.dark-mode) .tool-status-pill.pending {
        color: #fcd34d;
      }
      :host-context(.dark-mode) .tool-status-pill.approved {
        color: #6ee7b7;
      }
      :host-context(.dark-mode) .tool-status-pill.rejected {
        color: #fca5a5;
      }
      :host-context(.dark-mode) .artifact-cta {
        color: #93c5fd;
      }
      @keyframes pulseRing {
        0%,
        100% {
          opacity: 1;
          transform: scale(1);
        }
        50% {
          opacity: 0.45;
          transform: scale(0.8);
        }
      }
      .agent-steps-container {
        margin-top: 6px;
        border: 1px solid rgba(148, 163, 184, 0.25);
        border-radius: 8px;
        overflow: hidden;
        background: rgba(255, 255, 255, 0.04);
      }
      .steps-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 7px 11px;
        background: rgba(148, 163, 184, 0.1);
        border-bottom: 1px solid rgba(148, 163, 184, 0.12);
      }
      .steps-title-text {
        font-size: 11.5px;
        font-weight: 700;
        opacity: 0.85;
      }
      .steps-badge {
        font-size: 10px;
        font-weight: 700;
        background: rgba(148, 163, 184, 0.2);
        padding: 2px 6px;
        border-radius: 10px;
      }
      .agent-step-item {
        border-bottom: 1px solid rgba(148, 163, 184, 0.1);
      }
      .agent-step-item:last-child {
        border-bottom: none;
      }
      .step-summary {
        display: flex;
        align-items: center;
        padding: 7px 11px;
        cursor: pointer;
        font-size: 12px;
        gap: 8px;
      }
      .step-status-icon {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        font-weight: 700;
        color: #fff;
        flex-shrink: 0;
      }
      .step-status-icon.success {
        background: #10b981;
      }
      .step-status-icon.error {
        background: #ef4444;
      }
      .step-status-icon.running {
        background: #3b82f6;
      }
      .step-name {
        flex: 1;
        font-weight: 500;
      }
      .step-duration {
        font-size: 10px;
        opacity: 0.65;
      }
      .step-chevron {
        font-size: 9px;
        opacity: 0.55;
        transition: transform 0.2s;
      }
      .step-chevron.expanded {
        transform: rotate(180deg);
      }
      .step-details {
        padding: 8px 11px;
        background: rgba(0, 0, 0, 0.03);
        display: flex;
        flex-direction: column;
        gap: 6px;
        border-top: 1px solid rgba(148, 163, 184, 0.08);
      }
      .detail-label {
        font-size: 10px;
        font-weight: 600;
        opacity: 0.65;
        text-transform: uppercase;
      }
      .detail-code {
        margin: 2px 0 0;
        padding: 6px 8px;
        background: rgba(0, 0, 0, 0.06);
        border-radius: 4px;
        font-family: monospace;
        font-size: 11px;
        overflow-x: auto;
        white-space: pre-wrap;
        max-height: 120px;
      }
    `,
  ],
})
export class AIChatMessageExtrasComponent {
  reasoning = input<AIReasoningTrace | undefined>(undefined);
  toolApproval = input<AIToolApproval | undefined>(undefined);
  artifact = input<AIArtifact | undefined>(undefined);
  citations = input<AICitation[] | undefined>(undefined);
  steps = input<AgentStep[] | undefined>(undefined);

  toolDecision = output<'approved' | 'rejected'>();
  openArtifact = output<AIArtifact>();
  citationClick = output<AICitation>();

  private localCollapsedOverride = signal<boolean | null>(null);

  reasoningCollapsed(): boolean {
    const override = this.localCollapsedOverride();
    if (override !== null) return override;
    return this.reasoning()?.collapsed ?? true;
  }

  toggleReasoning(trace: AIReasoningTrace): void {
    const next = !this.reasoningCollapsed();
    this.localCollapsedOverride.set(next);
    trace.collapsed = next;
  }

  toggleStep(step: AgentStep): void {
    step.collapsed = !step.collapsed;
  }

  getCompletedStepsCount(steps: AgentStep[]): number {
    return steps.filter(s => s.status === 'success' || s.status === 'error').length;
  }
}
