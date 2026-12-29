import {
  Component,
  input,
  model,
  output,
  signal,
  computed,
  effect,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DEFAULT_EN_I18N, NgxCoreI18nService } from 'ngx-core-components/i18n';
import { computeLineDiff } from '../shared/ai-code-diff.util';
import { validateJsonSchema, type JsonSchemaIssue } from '../shared/ai-json-schema.util';

export interface PromptSnapshot {
  id: string;
  label: string;
  timestamp: Date;
  model: string;
  system: string;
  template: string;
  tokens: number;
}

export interface PromptModelOption {
  id: string;
  name: string;
  ratePer1k: number;
  maxContext: number;
}

export interface PromptPreset {
  id: string;
  name: string;
  system: string;
  template: string;
  variables?: Record<string, string>;
  model?: string;
  temperature?: number;
}

const DEFAULT_PROMPT_MODELS: PromptModelOption[] = [
  { id: 'gpt-4o', name: 'GPT-4o', ratePer1k: 0.0025, maxContext: 128000 },
  { id: 'gpt-4o-mini', name: 'GPT-4o-mini', ratePer1k: 0.00015, maxContext: 128000 },
  { id: 'o3-mini', name: 'o3-mini Reasoning', ratePer1k: 0.0011, maxContext: 200000 },
  { id: 'claude-3-5-sonnet', name: 'Claude 3.5 Sonnet', ratePer1k: 0.003, maxContext: 200000 },
  { id: 'claude-3-7-sonnet', name: 'Claude 3.7 Sonnet', ratePer1k: 0.003, maxContext: 200000 },
  { id: 'gemini-1-5-pro', name: 'Gemini 1.5 Pro', ratePer1k: 0.00125, maxContext: 2000000 },
  { id: 'gemini-2-5-pro', name: 'Gemini 2.5 Pro', ratePer1k: 0.00125, maxContext: 1000000 },
];

@Component({
  selector: 'ngx-ai-prompt-editor',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="prompt-studio-wrapper" [class.dark]="theme() === 'dark'">
      <div class="prompt-studio-grid">
        <!-- Left Panel: Prompt Configuration -->
        <div class="studio-config-card">
          <div class="card-header">
            <div class="header-top-row">
              <div>
                <h3>{{ i18n().promptEditorTitle }}</h3>
                <p>Design instructions, parse template variables, and estimate token costs.</p>
              </div>
              <div class="header-right-tools">
                @if (presets().length > 0) {
                  <div class="model-select-wrap">
                    <label class="model-label" [attr.for]="uid + '-preset'">Preset</label>
                    <select
                      class="studio-select preset-select"
                      [id]="uid + '-preset'"
                      [ngModel]="activePresetId()"
                      (ngModelChange)="applyPresetById($event)"
                      [disabled]="disabled()"
                    >
                      <option value="">Custom</option>
                      @for (p of presets(); track p.id) {
                        <option [value]="p.id">{{ p.name }}</option>
                      }
                    </select>
                  </div>
                }
                @if (showModelSelect() && models().length > 0) {
                  <div class="model-select-wrap">
                    <label class="model-label" [attr.for]="uid + '-model'">Model Engine</label>
                    <select
                      class="studio-select"
                      [id]="uid + '-model'"
                      [ngModel]="selectedModel()"
                      (ngModelChange)="selectedModel.set($event)"
                      [disabled]="disabled()"
                    >
                      @for (m of models(); track m.id) {
                        <option [value]="m.id">{{ m.name }} (\${{ m.ratePer1k }}/1k)</option>
                      }
                    </select>
                  </div>
                }
                @if (showFormatToggle()) {
                  <div class="model-select-wrap">
                    <span class="model-label">Output Format</span>
                    <div class="format-pill-group">
                      <button
                        type="button"
                        [class.active]="responseFormat() === 'text'"
                        [disabled]="disabled()"
                        (click)="responseFormat.set('text')"
                      >
                        Text
                      </button>
                      <button
                        type="button"
                        [class.active]="responseFormat() === 'json'"
                        [disabled]="disabled()"
                        (click)="responseFormat.set('json')"
                      >
                        JSON
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>

            @if (showCostMetrics()) {
              <!-- Token & Cost Metrics Banner -->
              <div class="metrics-banner">
                <div class="metric-card">
                  <span class="metric-val">{{ systemTokens() }}</span>
                  <span class="metric-lbl">System Tokens</span>
                </div>
                <div class="metric-card">
                  <span class="metric-val">{{ compiledTokens() }}</span>
                  <span class="metric-lbl">Prompt Tokens</span>
                </div>
                <div class="metric-card highlight">
                  <span class="metric-val">{{ totalPromptTokens() }}</span>
                  <span class="metric-lbl">Total Tokens</span>
                </div>
                <div class="metric-card cost">
                  <span class="metric-val">{{ estimatedCost() }}</span>
                  <span class="metric-lbl">Est. Cost / Run</span>
                </div>
              </div>

              <!-- Context Window Usage Bar -->
              <div class="context-meter">
                <div class="context-meter-labels">
                  <span>Context Window Utilization</span>
                  <span>{{ totalPromptTokens() }} / {{ currentModelMaxContext() | number }} tok</span>
                </div>
                <div class="context-meter-track">
                  <div class="context-meter-fill" [style.width.%]="contextUsagePct()"></div>
                </div>
              </div>
            }
          </div>

          <div class="config-body">
            <!-- System Instructions -->
            <div class="form-group">
              <label class="group-label" [attr.for]="uid + '-system'">System Instructions</label>
              <textarea
                class="studio-textarea"
                [id]="uid + '-system'"
                rows="3"
                [ngModel]="systemPrompt"
                (ngModelChange)="onSystemPromptChange($event)"
                [disabled]="disabled()"
                placeholder="You are a helpful and precise assistant..."
              ></textarea>
            </div>

            <!-- Prompt Template -->
            <div class="form-group">
              <div class="label-with-tools">
                <label class="group-label" [attr.for]="uid + '-template'">Prompt Template</label>
                <button
                  type="button"
                  class="add-var-btn"
                  [disabled]="disabled()"
                  (click)="showAddVarInput.set(!showAddVarInput())"
                >
                  + Add {{ '{' }}{{ '{' }}var{{ '}' }}{{ '}' }}
                </button>
              </div>
              @if (showAddVarInput()) {
                <div class="inline-var-creator">
                  <input
                    type="text"
                    class="studio-input"
                    [ngModel]="newVarName()"
                    (ngModelChange)="newVarName.set($event)"
                    (keydown.enter)="confirmNewVariable()"
                    placeholder="Variable name (e.g. customer_tier)"
                  />
                  <button type="button" class="add-var-btn" (click)="confirmNewVariable()">Insert</button>
                </div>
              }
              <div class="help-text">
                Use double braces <code>{{ '{' }}{{ '{' }}variable{{ '}' }}{{ '}' }}</code> to define dynamic
                parameters.
              </div>
              <textarea
                class="studio-textarea template-textarea"
                [id]="uid + '-template'"
                rows="6"
                [ngModel]="templateText()"
                (ngModelChange)="onTemplateChange($event)"
                [disabled]="disabled()"
                placeholder="Write your template here..."
              ></textarea>
            </div>

            <!-- Parameters Grid -->
            <div class="parameters-grid">
              <div class="form-group">
                <label class="group-label" [attr.for]="uid + '-temp'">Temperature: {{ temperature() }}</label>
                <input
                  [id]="uid + '-temp'"
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  [ngModel]="temperature()"
                  (input)="onTempChange($event)"
                  [disabled]="disabled()"
                  class="studio-slider"
                />
              </div>

              <div class="form-group">
                <label class="group-label" [attr.for]="uid + '-max-tokens'">Max Output Tokens</label>
                <input
                  [id]="uid + '-max-tokens'"
                  type="number"
                  [ngModel]="maxTokens()"
                  (ngModelChange)="maxTokens.set(+$event || 1)"
                  [disabled]="disabled()"
                  class="studio-input"
                  min="1"
                  [max]="maxTokensLimit()"
                />
              </div>
            </div>

            <!-- Dynamic Variables -->
            @if (parsedVariables().length > 0) {
              <div class="form-group variables-section">
                <span class="group-label">Parsed Template Variables</span>
                <div class="variables-grid">
                  @for (v of parsedVariables(); track v) {
                    <div class="var-row">
                      <span class="var-name">{{ v }}</span>
                      <input
                        type="text"
                        [value]="getVarValue(v)"
                        (input)="setVarValue(v, $event)"
                        class="studio-input var-input"
                        [placeholder]="'Value for ' + v"
                      />
                    </div>
                  }
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Right Panel: Live Compiler & Simulator -->
        <div class="studio-output-card">
          <div class="card-header output-header-row">
            <div>
              <h3>Live Preview &amp; Test</h3>
              <p>Inspect compiled prompt outputs, save snapshots, and test generations.</p>
            </div>
            <div class="snapshot-actions">
              <button type="button" class="mini-studio-btn" (click)="copyCompiledPrompt()">
                {{ copiedCompiled() ? '✓ Copied' : 'Copy Prompt' }}
              </button>
              <button type="button" class="mini-studio-btn" (click)="copyConfigJson()">
                {{ copiedJson() ? '✓ JSON Copied' : 'Export JSON' }}
              </button>
              <button type="button" class="mini-studio-btn" [disabled]="disabled()" (click)="resetEditor()">
                Reset
              </button>
              @if (showSnapshots()) {
                <button type="button" class="mini-studio-btn accent" (click)="saveSnapshot()">
                  Save Version ({{ snapshots().length }})
                </button>
              }
            </div>
          </div>

          <div class="output-body">
            <!-- Snapshot History Strip -->
            @if (showSnapshots() && snapshots().length > 0) {
              <div class="snapshots-strip">
                @for (snap of snapshots(); track snap.id) {
                  <button
                    type="button"
                    class="snapshot-chip"
                    (click)="restoreSnapshot(snap)"
                    [title]="'Restore ' + snap.label + ' (' + snap.model + ')'"
                  >
                    <span>{{ snap.label }}</span>
                    <span class="snap-meta">{{ snap.tokens }}t</span>
                  </button>
                }
                @if (snapshots().length >= 2) {
                  <button
                    type="button"
                    class="snapshot-chip compare-toggle-chip"
                    [class.active]="showSnapshotDiff()"
                    (click)="toggleSnapshotDiff()"
                  >
                    {{ showSnapshotDiff() ? 'Hide Diff' : 'Compare A/B' }}
                  </button>
                }
              </div>
            }

            @if (showSnapshotDiff() && snapshots().length >= 2) {
              <div class="snapshot-diff-panel">
                <div class="snapshot-diff-selectors">
                  <select
                    class="studio-input snap-select"
                    [ngModel]="diffBaseId()"
                    (ngModelChange)="diffBaseId.set($event)"
                    aria-label="Baseline snapshot"
                  >
                    @for (snap of snapshots(); track snap.id) {
                      <option [value]="snap.id">A: {{ snap.label }} ({{ snap.model }})</option>
                    }
                  </select>
                  <span class="vs-badge">vs</span>
                  <select
                    class="studio-input snap-select"
                    [ngModel]="diffTargetId()"
                    (ngModelChange)="diffTargetId.set($event)"
                    aria-label="Target snapshot"
                  >
                    @for (snap of snapshots(); track snap.id) {
                      <option [value]="snap.id">B: {{ snap.label }} ({{ snap.model }})</option>
                    }
                  </select>
                </div>
                <div class="snapshot-diff-lines">
                  @for (dl of snapshotDiffLines(); track $index) {
                    <div
                      class="snap-diff-line"
                      [class.added]="dl.kind === 'added'"
                      [class.removed]="dl.kind === 'removed'"
                    >
                      <span class="snap-diff-sign">{{
                        dl.kind === 'added' ? '+' : dl.kind === 'removed' ? '-' : ' '
                      }}</span>
                      <span>{{ dl.text }}</span>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Compiled Output Box -->
            <div class="preview-group">
              <span class="group-label">Compiled Prompt Preview ({{ responseFormat() | uppercase }} mode)</span>
              <div class="prompt-preview-box">
                @if (compiledPrompt()) {
                  <p class="compiled-text">{{ compiledPrompt() }}</p>
                } @else {
                  <span class="empty-text">Write a template to preview compiled text...</span>
                }
              </div>
            </div>

            @if (showSimulator()) {
              <!-- Run Control -->
              <div class="run-control-row">
                <button class="run-btn" [disabled]="effectiveRunning() || disabled()" (click)="triggerRun()">
                  {{ effectiveRunning() ? 'Generating Response...' : '⚡ Run Simulation' }}
                </button>
              </div>

              <!-- Simulated Output Response -->
              <div class="preview-group flex-fill">
                <div class="label-with-tools">
                  <span class="group-label">Simulated AI Response</span>
                  @if (schemaValidationState(); as vs) {
                    <span class="schema-badge" [class.valid]="vs.valid" [class.invalid]="!vs.valid">
                      {{ vs.valid ? '✓ Schema Valid' : '✕ ' + vs.issues.length + ' Schema Issue(s)' }}
                    </span>
                  }
                </div>
                <div class="simulation-response-box" [class.loading]="effectiveRunning()">
                  @if (effectiveRunning()) {
                    <div class="pulse-loader"><span></span><span></span><span></span></div>
                  } @else if (effectiveResponse()) {
                    <div class="response-text">{{ effectiveResponse() }}</div>
                  } @else {
                    <span class="empty-text">Click Run Simulation to generate a mock response.</span>
                  }
                </div>
                @if (schemaValidationState(); as vs) {
                  @if (!vs.valid) {
                    <ul class="schema-issues-list">
                      @for (issue of vs.issues; track $index) {
                        <li>
                          <code>{{ issue.path }}</code
                          >: {{ issue.message }}
                        </li>
                      }
                    </ul>
                  }
                }
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .prompt-studio-wrapper {
        width: 100%;
        height: 100%;
        padding: 4px;
        font-family: inherit;
      }
      .compare-toggle-chip.active {
        background: #4f46e5;
        color: #fff;
        border-color: #4f46e5;
      }
      .snapshot-diff-panel {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 10px;
        background: #f8fafc;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .snapshot-diff-selectors {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .snap-select {
        flex: 1;
        padding: 4px 8px;
        font-size: 12px;
      }
      .vs-badge {
        font-size: 11px;
        font-weight: 700;
        color: #64748b;
        text-transform: uppercase;
      }
      .snapshot-diff-lines {
        font-family: 'Cascadia Code', Consolas, monospace;
        font-size: 11px;
        max-height: 160px;
        overflow-y: auto;
        background: #fff;
        border: 1px solid #e2e8f0;
        border-radius: 6px;
      }
      .snap-diff-line {
        display: flex;
        gap: 6px;
        padding: 1px 8px;
        white-space: pre-wrap;
      }
      .snap-diff-line.added {
        background: #ecfdf5;
        color: #065f46;
      }
      .snap-diff-line.removed {
        background: #fef2f2;
        color: #991b1b;
      }
      .snap-diff-sign {
        width: 10px;
        font-weight: 700;
        user-select: none;
      }
      .schema-badge {
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
      }
      .schema-badge.valid {
        background: #dcfce7;
        color: #166534;
      }
      .schema-badge.invalid {
        background: #fee2e2;
        color: #991b1b;
      }
      .schema-issues-list {
        margin: 6px 0 0;
        padding: 8px 12px 8px 26px;
        background: #fef2f2;
        border: 1px solid #fecaca;
        border-radius: 6px;
        font-size: 11px;
        color: #991b1b;
      }

      .prompt-studio-grid {
        display: grid;
        grid-template-columns: 1.2fr 1fr;
        gap: 24px;
        align-items: stretch;
      }
      @media (max-width: 960px) {
        .prompt-studio-grid {
          grid-template-columns: 1fr;
        }
      }

      /* Cards layouts */
      .studio-config-card,
      .studio-output-card {
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 12px;
        box-shadow: var(--shadow-sm);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }

      .card-header {
        padding: 16px 20px;
        border-bottom: 1px solid var(--border-color, #e2e8f0);
      }
      .header-top-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
        flex-wrap: wrap;
      }
      .card-header h3 {
        margin: 0 0 4px;
        font-size: 16px;
        font-weight: 800;
        color: var(--text-primary, #0f172a);
      }
      .card-header p {
        margin: 0;
        font-size: 12px;
        color: var(--text-secondary, #64748b);
      }

      .model-select-wrap {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .model-label {
        font-size: 10px;
        font-weight: 700;
        text-transform: uppercase;
        color: #64748b;
      }
      .studio-select {
        background: var(--bg-primary, #f8fafc);
        color: var(--text-primary, #0f172a);
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 6px;
        padding: 4px 8px;
        font-size: 12px;
        font-weight: 600;
        outline: none;
      }

      .metrics-banner {
        display: flex;
        gap: 12px;
        margin-top: 14px;
        flex-wrap: wrap;
      }
      .metric-card {
        flex: 1;
        min-width: 90px;
        background: var(--bg-primary, #f8fafc);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        padding: 8px 10px;
        display: flex;
        flex-direction: column;
        align-items: center;
      }
      .metric-card.highlight {
        background: rgba(79, 70, 229, 0.08);
        border-color: rgba(79, 70, 229, 0.3);
      }
      .metric-card.cost {
        background: rgba(16, 185, 129, 0.08);
        border-color: rgba(16, 185, 129, 0.3);
      }
      .metric-val {
        font-size: 14px;
        font-weight: 800;
        color: var(--text-primary, #0f172a);
      }
      .metric-card.cost .metric-val {
        color: #059669;
      }
      .metric-card.highlight .metric-val {
        color: #4f46e5;
      }
      .metric-lbl {
        font-size: 10px;
        font-weight: 600;
        color: #64748b;
        margin-top: 2px;
      }

      .label-with-tools {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .add-var-btn {
        background: transparent;
        border: 1px solid #4f46e5;
        color: #4f46e5;
        border-radius: 4px;
        padding: 2px 8px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
      }
      .add-var-btn:hover {
        background: #4f46e5;
        color: #ffffff;
      }

      .config-body,
      .output-body {
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        flex: 1;
      }
      .flex-fill {
        flex: 1;
        display: flex;
        flex-direction: column;
      }

      /* Forms */
      .form-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .group-label {
        font-size: 11px;
        font-weight: 750;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--text-secondary, #64748b);
      }
      .help-text {
        font-size: 11px;
        color: var(--text-secondary, #64748b);
        margin-bottom: 2px;
      }
      .help-text code {
        background: var(--border-light, #f1f5f9);
        padding: 1px 4px;
        border-radius: 3px;
        font-family: monospace;
        font-weight: 700;
      }

      /* Input elements */
      .studio-textarea {
        width: 100%;
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        padding: 10px 12px;
        font-size: 13px;
        outline: none;
        background: var(--bg-primary, #f8fafc);
        color: var(--text-primary, #0f172a);
        font-family: inherit;
        resize: vertical;
        transition: border-color 0.15s;
      }
      .template-textarea {
        font-family: 'Cascadia Code', Consolas, Monaco, monospace;
        font-size: 12px;
      }
      .studio-textarea:focus,
      .studio-input:focus {
        border-color: var(--primary-color, #4f46e5);
      }

      .studio-input {
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        padding: 8px 12px;
        font-size: 13px;
        background: var(--bg-primary, #f8fafc);
        color: var(--text-primary, #0f172a);
        outline: none;
        transition: border-color 0.15s;
        font-family: inherit;
      }

      .parameters-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }

      .studio-slider {
        width: 100%;
        cursor: pointer;
        accent-color: var(--primary-color, #4f46e5);
        margin-top: 6px;
      }

      /* Variables settings */
      .variables-section {
        border-top: 1px dashed var(--border-color, #e2e8f0);
        padding-top: 16px;
        margin-top: 8px;
      }
      .variables-grid {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 6px;
      }
      .var-row {
        display: grid;
        grid-template-columns: 100px 1fr;
        align-items: center;
        gap: 12px;
      }
      .var-name {
        font-family: monospace;
        font-size: 12px;
        font-weight: 700;
        color: var(--primary-color, #4f46e5);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .var-input {
        padding: 6px 12px;
      }

      /* Live Output Box styling */
      .preview-group {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .prompt-preview-box,
      .simulation-response-box {
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        padding: 12px 14px;
        background: var(--bg-primary, #f8fafc);
        min-height: 80px;
        max-height: 180px;
        overflow-y: auto;
        font-size: 13px;
        line-height: 1.5;
      }
      .prompt-preview-box {
        font-family: monospace;
        font-size: 12px;
        color: var(--text-primary, #0f172a);
      }
      .simulation-response-box {
        flex: 1;
        display: flex;
        align-items: flex-start;
      }
      .simulation-response-box.loading {
        align-items: center;
        justify-content: center;
      }
      .empty-text {
        color: var(--text-secondary, #64748b);
        font-style: italic;
      }
      .compiled-text,
      .response-text {
        margin: 0;
        white-space: pre-wrap;
      }

      /* Buttons */
      .run-control-row {
        display: flex;
        justify-content: flex-end;
      }
      .run-btn {
        background: var(--primary-gradient, linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%));
        color: #ffffff;
        border: none;
        padding: 10px 20px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(79, 70, 229, 0.25);
        transition: all 0.2s;
        font-family: inherit;
      }
      .run-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        box-shadow: 0 6px 16px rgba(79, 70, 229, 0.35);
      }
      .run-btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
      }

      /* Loader animations */
      .pulse-loader {
        display: flex;
        gap: 6px;
      }
      .pulse-loader span {
        width: 8px;
        height: 8px;
        background: var(--primary-color, #4f46e5);
        border-radius: 50%;
        animation: bounce 1.4s infinite ease-in-out both;
      }
      .pulse-loader span:nth-child(1) {
        animation-delay: -0.32s;
      }
      .pulse-loader span:nth-child(2) {
        animation-delay: -0.16s;
      }

      @keyframes bounce {
        0%,
        80%,
        100% {
          transform: scale(0);
        }
        40% {
          transform: scale(1);
        }
      }
      .header-right-tools {
        display: flex;
        gap: 10px;
        align-items: flex-end;
        flex-wrap: wrap;
      }
      .format-pill-group {
        display: inline-flex;
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 6px;
        overflow: hidden;
      }
      .format-pill-group button {
        border: none;
        background: var(--bg-primary, #f8fafc);
        color: var(--text-secondary, #64748b);
        padding: 4px 10px;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
      }
      .format-pill-group button.active {
        background: var(--primary-color, #4f46e5);
        color: #ffffff;
      }
      .context-meter {
        margin-top: 12px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .context-meter-labels {
        display: flex;
        justify-content: space-between;
        font-size: 10.5px;
        font-weight: 600;
        color: #64748b;
      }
      .context-meter-track {
        height: 5px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.2);
        overflow: hidden;
      }
      .context-meter-fill {
        height: 100%;
        min-width: 2%;
        border-radius: 999px;
        background: linear-gradient(90deg, #4f46e5, #06b6d4);
        transition: width 0.2s;
      }
      .inline-var-creator {
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .output-header-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
        flex-wrap: wrap;
      }
      .snapshot-actions {
        display: flex;
        gap: 6px;
      }
      .mini-studio-btn {
        border: 1px solid var(--border-color, #cbd5e1);
        background: var(--bg-primary, #f8fafc);
        color: var(--text-primary, #0f172a);
        border-radius: 6px;
        padding: 5px 10px;
        font-size: 11px;
        font-weight: 650;
        cursor: pointer;
      }
      .mini-studio-btn.accent {
        border-color: rgba(79, 70, 229, 0.35);
        color: #4f46e5;
      }
      .snapshots-strip {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }
      .snapshot-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 9px;
        border-radius: 999px;
        border: 1px solid rgba(79, 70, 229, 0.25);
        background: rgba(79, 70, 229, 0.06);
        color: inherit;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .snap-meta {
        font-size: 10px;
        color: #64748b;
        font-family: monospace;
      }
      .prompt-studio-wrapper.dark .studio-config-card,
      .prompt-studio-wrapper.dark .studio-output-card {
        background: #0f172a;
        border-color: #334155;
        color: #f8fafc;
      }
      .prompt-studio-wrapper.dark .card-header {
        border-bottom-color: #1e293b;
      }
      .prompt-studio-wrapper.dark .card-header h3,
      .prompt-studio-wrapper.dark .metric-val,
      .prompt-studio-wrapper.dark .group-label,
      .prompt-studio-wrapper.dark .compiled-text,
      .prompt-studio-wrapper.dark .response-text {
        color: #f8fafc;
      }
      .prompt-studio-wrapper.dark .metric-card,
      .prompt-studio-wrapper.dark .studio-select,
      .prompt-studio-wrapper.dark .studio-textarea,
      .prompt-studio-wrapper.dark .studio-input,
      .prompt-studio-wrapper.dark .prompt-preview-box,
      .prompt-studio-wrapper.dark .simulation-response-box,
      .prompt-studio-wrapper.dark .mini-studio-btn,
      .prompt-studio-wrapper.dark .format-pill-group button:not(.active) {
        background: #1e293b;
        border-color: #334155;
        color: #e2e8f0;
      }
      .prompt-studio-wrapper.dark .mini-studio-btn.accent {
        color: #a5b4fc;
      }
    `,
  ],
})
export class AIPromptEditorComponent {
  private readonly i18nService = inject(NgxCoreI18nService);
  protected readonly i18n = computed(() => this.i18nService.translations().ai ?? DEFAULT_EN_I18N.ai!);
  private static nextId = 0;
  readonly uid = `ngx-pe-${AIPromptEditorComponent.nextId++}`;
  // Inputs Binds
  initialTemplate = input<string>(
    'Write a greeting letter to {{user_name}} recommending dynamic integrations for {{product_name}}.'
  );
  initialSystem = input<string>('You are an encouraging and helpful product specialist.');
  initialVariables = input<Record<string, string>>({
    user_name: 'John Doe',
    product_name: 'ngx-core-components',
  });
  models = input<PromptModelOption[]>(DEFAULT_PROMPT_MODELS);
  presets = input<PromptPreset[]>([]);
  theme = input<'light' | 'dark'>('light');
  disabled = input(false);
  maxTokensLimit = input<number>(8192);
  showModelSelect = input(true);
  showFormatToggle = input(true);
  showCostMetrics = input(true);
  showSnapshots = input(true);
  showSimulator = input(true);
  externalResponse = input<string | null>(null);
  externalRunning = input<boolean | null>(null);
  /** Optional JSON Schema used to validate outputs when responseFormat is 'json'. */
  responseSchema = input<Record<string, unknown> | null>(null);

  // Two-way bindable configuration controls
  selectedModel = model<string>('gpt-4o');
  responseFormat = model<'text' | 'json'>('text');
  temperature = model<number>(0.7);
  maxTokens = model<number>(512);

  promptRun = output<{
    model: string;
    system: string;
    prompt: string;
    format: 'text' | 'json';
    temperature: number;
    maxTokens: number;
    variables: Record<string, string>;
  }>();
  promptChange = output<{
    model: string;
    system: string;
    template: string;
    compiledPrompt: string;
    variables: Record<string, string>;
    temperature: number;
    maxTokens: number;
    format: 'text' | 'json';
  }>();
  snapshotsChange = output<PromptSnapshot[]>();

  // Component Internal State Signals
  systemPromptSignal = signal('');
  get systemPrompt(): string {
    return this.systemPromptSignal();
  }
  set systemPrompt(val: string) {
    this.systemPromptSignal.set(val || '');
  }

  templateText = signal('');
  activePresetId = signal('');
  showAddVarInput = signal(false);
  newVarName = signal('');
  copiedCompiled = signal(false);
  copiedJson = signal(false);
  snapshots = signal<PromptSnapshot[]>([]);
  showSnapshotDiff = signal(false);
  diffBaseId = signal('');
  diffTargetId = signal('');
  varValues = signal<Record<string, string>>({});
  isRunning = signal(false);
  simulatedResponse = signal('');

  effectiveRunning = computed(() => this.externalRunning() ?? this.isRunning());
  effectiveResponse = computed(() => this.externalResponse() ?? this.simulatedResponse());

  snapshotDiffLines = computed(() => {
    const list = this.snapshots();
    if (list.length < 2) return [];
    const base = list.find(s => s.id === this.diffBaseId()) ?? list[1];
    const target = list.find(s => s.id === this.diffTargetId()) ?? list[0];
    return computeLineDiff(base.template, target.template);
  });

  schemaValidationState = computed<{ valid: boolean; issues: JsonSchemaIssue[] } | null>(() => {
    const schema = this.responseSchema();
    const raw = this.effectiveResponse();
    if (!schema || this.responseFormat() !== 'json' || !raw.trim()) return null;
    try {
      const parsed = JSON.parse(raw) as unknown;
      const issues = validateJsonSchema(parsed, schema);
      return { valid: issues.length === 0, issues };
    } catch (err) {
      return {
        valid: false,
        issues: [{ path: '$', message: `Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}` }],
      };
    }
  });

  currentModelOption = computed(() => {
    const list = this.models();
    return list.find(m => m.id === this.selectedModel()) ?? list[0] ?? DEFAULT_PROMPT_MODELS[0];
  });

  currentModelMaxContext = computed(() => this.currentModelOption()?.maxContext || 128000);
  contextUsagePct = computed(() => Math.min(100, (this.totalPromptTokens() / this.currentModelMaxContext()) * 100));

  // Real-time Token Count Calculations (~4 chars per token)
  systemTokens = computed(() => Math.ceil((this.systemPromptSignal() || '').length / 4));
  compiledTokens = computed(() => Math.ceil((this.compiledPrompt() || '').length / 4));
  totalPromptTokens = computed(() => this.systemTokens() + this.compiledTokens());

  // Real-time Cost Estimation ($ per request)
  estimatedCost = computed(() => {
    const rate = this.currentModelOption()?.ratePer1k ?? 0.0025;
    const total = this.totalPromptTokens();
    const cost = (total / 1000) * rate;
    return cost < 0.00005 ? '< $0.0001' : `$${cost.toFixed(5)}`;
  });

  constructor() {
    // Populate defaults on initialize and when initial inputs change
    effect(() => {
      this.templateText.set(this.initialTemplate());
      this.systemPromptSignal.set(this.initialSystem());
      this.varValues.set({ ...this.initialVariables() });
    });

    effect(() => {
      this.promptChange.emit({
        model: this.selectedModel(),
        system: this.systemPromptSignal(),
        template: this.templateText(),
        compiledPrompt: this.compiledPrompt(),
        variables: this.resolvedVariablesMap(),
        temperature: this.temperature(),
        maxTokens: this.maxTokens(),
        format: this.responseFormat(),
      });
    });
  }

  onSystemPromptChange(text: string): void {
    this.systemPromptSignal.set(text || '');
  }

  // Parse variables from template string dynamically
  parsedVariables = computed(() => {
    const text = this.templateText();
    const matches = text.match(/\{\{([^}]+)\}\}/g) || [];
    // Deduplicate array values
    const unique = [...new Set(matches.map(m => m.replace(/[{}]/g, '').trim()))];
    return unique;
  });

  resolvedVariablesMap = computed(() => {
    const merged: Record<string, string> = {};
    const defaults = this.initialVariables();
    const edits = this.varValues();
    for (const v of this.parsedVariables()) {
      merged[v] = edits[v] ?? defaults[v] ?? '';
    }
    return merged;
  });

  // Compiled dynamic prompt preview
  compiledPrompt = computed(() => {
    let t = this.templateText();
    const dict = this.resolvedVariablesMap();

    this.parsedVariables().forEach(v => {
      const placeholder = `{{${v}}}`;
      const val = dict[v] ?? '';
      t = t.split(placeholder).join(val);
    });

    return t;
  });

  onTemplateChange(text: string): void {
    this.templateText.set(text);
  }

  onTempChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.temperature.set(Number(val));
  }

  getVarValue(vName: string): string {
    const values = this.varValues();
    if (values[vName] !== undefined) return values[vName];
    return this.initialVariables()[vName] ?? '';
  }

  setVarValue(vName: string, event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.varValues.update(dict => ({ ...dict, [vName]: val }));
  }

  addNewVariable(): void {
    this.showAddVarInput.set(true);
  }

  confirmNewVariable(): void {
    const clean = this.newVarName()
      .trim()
      .replace(/[^a-zA-Z0-9_]/g, '');
    if (clean) {
      this.templateText.update(t => t + (t.endsWith(' ') || t === '' ? '' : ' ') + `{{${clean}}}`);
      this.newVarName.set('');
      this.showAddVarInput.set(false);
    }
  }

  applyPresetById(presetId: string): void {
    this.activePresetId.set(presetId);
    const preset = this.presets().find(p => p.id === presetId);
    if (!preset) return;
    this.systemPromptSignal.set(preset.system);
    this.templateText.set(preset.template);
    if (preset.variables) {
      this.varValues.set({ ...preset.variables });
    }
    if (preset.model) {
      this.selectedModel.set(preset.model);
    }
    if (preset.temperature !== undefined) {
      this.temperature.set(preset.temperature);
    }
  }

  resetEditor(): void {
    this.activePresetId.set('');
    this.systemPromptSignal.set(this.initialSystem());
    this.templateText.set(this.initialTemplate());
    this.varValues.set({ ...this.initialVariables() });
    this.simulatedResponse.set('');
  }

  copyCompiledPrompt(): void {
    const text = `System: ${this.systemPromptSignal()}\n\nUser: ${this.compiledPrompt()}`;
    navigator.clipboard?.writeText(text).then(() => {
      this.copiedCompiled.set(true);
      setTimeout(() => this.copiedCompiled.set(false), 1800);
    });
  }

  copyConfigJson(): void {
    const payload = {
      model: this.selectedModel(),
      temperature: this.temperature(),
      maxTokens: this.maxTokens(),
      responseFormat: this.responseFormat(),
      system: this.systemPromptSignal(),
      template: this.templateText(),
      variables: this.resolvedVariablesMap(),
    };
    navigator.clipboard?.writeText(JSON.stringify(payload, null, 2)).then(() => {
      this.copiedJson.set(true);
      setTimeout(() => this.copiedJson.set(false), 1800);
    });
  }

  saveSnapshot(): void {
    const nextIdx = this.snapshots().length + 1;
    const snap: PromptSnapshot = {
      id: `v-${nextIdx}-${Date.now()}`,
      label: `v${nextIdx}`,
      timestamp: new Date(),
      model: this.selectedModel(),
      system: this.systemPromptSignal(),
      template: this.templateText(),
      tokens: this.totalPromptTokens(),
    };
    this.snapshots.update(list => {
      const updated = [snap, ...list].slice(0, 6);
      this.snapshotsChange.emit(updated);
      return updated;
    });
  }

  restoreSnapshot(snap: PromptSnapshot): void {
    this.systemPromptSignal.set(snap.system);
    this.templateText.set(snap.template);
    if (this.models().some(m => m.id === snap.model)) {
      this.selectedModel.set(snap.model);
    }
  }

  toggleSnapshotDiff(): void {
    const opening = !this.showSnapshotDiff();
    this.showSnapshotDiff.set(opening);
    if (opening) {
      const list = this.snapshots();
      if (list.length >= 2) {
        if (!this.diffTargetId()) this.diffTargetId.set(list[0].id);
        if (!this.diffBaseId()) this.diffBaseId.set(list[1].id);
      }
    }
  }

  triggerRun(): void {
    if (this.effectiveRunning() || this.disabled()) return;
    const vars = this.resolvedVariablesMap();
    this.promptRun.emit({
      model: this.selectedModel(),
      system: this.systemPromptSignal(),
      prompt: this.compiledPrompt(),
      format: this.responseFormat(),
      temperature: this.temperature(),
      maxTokens: this.maxTokens(),
      variables: vars,
    });

    if (this.externalResponse() !== null || this.externalRunning() !== null) {
      return;
    }

    this.isRunning.set(true);
    this.simulatedResponse.set('');

    // Simulate Streaming response output
    setTimeout(() => {
      this.isRunning.set(false);
      const firstVar = Object.values(vars).find(Boolean) || 'Customer';
      const secondVar = Object.values(vars)[1] || 'ngx-core-components';

      if (this.responseFormat() === 'json') {
        this.simulatedResponse.set(
          JSON.stringify(
            {
              model: this.selectedModel(),
              variables: vars,
              confidence: 0.96,
              summary: 'Signal-driven standalone Angular components with zero UI runtime dependencies.',
            },
            null,
            2
          )
        );
        return;
      }

      this.simulatedResponse.set(
        `Dear ${firstVar},\n\n` +
          `Thank you for exploring ${secondVar}! We are thrilled to assist you. ` +
          `Implementing our modular Angular components will instantly modernize your user interface and ensure 100% signal-driven reactive state transitions.\n\n` +
          `Best regards,\n` +
          `The Product Specialist Team`
      );
    }, 900);
  }
}
