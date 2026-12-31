import { Component, signal, computed, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  AIChatComponent,
  AIChatWidgetComponent,
  AIPromptEditorComponent,
  AIMessage,
  AICardAction,
  QuickReply,
  AICodeEditorComponent,
  AIAudioWaveComponent,
  AIModelCompareComponent,
  AIModel,
  AIRagInspectorComponent,
  RAGSource,
  AIChatConfig,
  AIContextOption,
  PromptModelOption,
  PromptPreset,
} from 'ngx-core-components/ai';

@Component({
  selector: 'app-ai-demo',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AIChatComponent,
    AIChatWidgetComponent,
    AIPromptEditorComponent,
    AICodeEditorComponent,
    AIAudioWaveComponent,
    AIModelCompareComponent,
    AIRagInspectorComponent,
  ],
  template: `
    <div class="demo-page">
      <div class="page-header">
        <div class="page-header-text">
          <h1>AI Chat &amp; Agentic Components</h1>
          <p>
            An interactive suite of agentic UI components including intermediate logging console, floating chatbot
            widgets, and dynamic prompt engineering studios.
          </p>
        </div>
        <div class="header-badges">
          <span class="badge badge-purple">Standalone</span>
          <span class="badge badge-blue">Interactive</span>
          <span class="badge badge-green">New</span>
        </div>
      </div>

      <!-- TAB NAV -->
      <div class="tab-nav">
        @for (tab of tabs; track tab) {
          <button class="tab-btn" [class.active]="activeTab() === tab" (click)="activeTab.set(tab)">{{ tab }}</button>
        }
      </div>

      <!-- ===== LIVE CONSOLE ===== -->
      @if (activeTab() === 'Live Console') {
        <div class="demo-layout">
          <!-- Live Play Area -->
          <div class="demo-card chat-showcase">
            <div class="card-header">
              <h3>Live Interactive Console</h3>
              <div class="console-controls">
                <label class="control-label">
                  <span>Theme:</span>
                  <select [ngModel]="chatTheme()" (ngModelChange)="chatTheme.set($event)" class="control-select">
                    <option value="light">Light Theme</option>
                    <option value="dark">Dark Theme</option>
                  </select>
                </label>
                <label class="control-label">
                  <span>Agent Name:</span>
                  <input
                    type="text"
                    [ngModel]="agentName()"
                    (ngModelChange)="agentName.set($event)"
                    class="control-input"
                  />
                </label>
                <label class="control-label">
                  <input type="checkbox" [ngModel]="showChatMetrics()" (ngModelChange)="showChatMetrics.set($event)" />
                  <span>Metrics</span>
                </label>
                <label class="control-label">
                  <input
                    type="checkbox"
                    [ngModel]="showChatCharCount()"
                    (ngModelChange)="showChatCharCount.set($event)"
                  />
                  <span>Char Count</span>
                </label>
                <label class="control-label">
                  <input type="checkbox" [ngModel]="submitOnEnter()" (ngModelChange)="submitOnEnter.set($event)" />
                  <span>Enter Sends</span>
                </label>
              </div>
            </div>
            <div class="chat-container-wrap">
              <ngx-ai-chat
                [messages]="messages()"
                [agentName]="agentName()"
                [isOnline]="isOnline()"
                [isTyping]="isTyping()"
                [isStreaming]="isStreaming()"
                [showSenderNames]="true"
                [availableModels]="consoleModels"
                [(selectedModel)]="consoleModel"
                [contextOptions]="contextOptions"
                [config]="chatConfig()"
                [suggestedPrompts]="suggestedPrompts"
                [theme]="chatTheme()"
                [quickReplies]="replies()"
                (sendMessage)="onSendMessage($event)"
                (editMessage)="onEditMessage($event)"
                (quickReplyClick)="onQuickReplyClick($event)"
                (cardActionClick)="onCardActionClick($event)"
                (clearHistory)="onClearHistory()"
                (messageFeedback)="onMessageFeedback($event)"
                (fileAttached)="onFileAttached($event)"
                (messageSent)="onMessageSentWithFiles($event)"
                (stopGeneration)="onStopGeneration()"
                (regenerateMessage)="onRegenerateMessage($event)"
                (toolDecision)="onToolDecision($event)"
                (citationClick)="onCitationClick($event)"
              />
            </div>
          </div>

          <!-- Documentation & Options Panel -->
          <div class="demo-card doc-panel">
            <h3>Component Capabilities</h3>
            <p>
              Traditional chat UIs only display user/assistant message pairs. For <strong>Agentic AI</strong>, showing
              intermediate steps (thoughts, tool runs, sub-processes) is vital.
            </p>

            <div class="feature-bullets">
              <div class="bullet-item">
                <div class="bullet-icon">🧠</div>
                <div>
                  <strong>Reasoning Traces &amp; Steps:</strong> Collapsible Thought Process accordions alongside nested
                  tool execution logs.
                </div>
              </div>
              <div class="bullet-item">
                <div class="bullet-icon">🛡️</div>
                <div>
                  <strong>Human-in-the-Loop Approvals:</strong> Approve or decline privileged tool executions inline
                  before the agent continues.
                </div>
              </div>
              <div class="bullet-item">
                <div class="bullet-icon">✨</div>
                <div>
                  <strong>Artifacts, Citations &amp; Slash Commands:</strong> Split-screen code/preview canvas, numbered
                  source pills, and <code>/</code> command palette.
                </div>
              </div>
            </div>

            <div class="section-label" style="margin-top: 24px;">Code Snippet</div>
            <pre class="code-block">{{ codeSample }}</pre>
          </div>
        </div>
      }

      <!-- ===== FLOATING CHAT WIDGET ===== -->
      @if (activeTab() === 'Floating Chat Widget') {
        <div class="demo-layout">
          <!-- Widget Control Panel -->
          <div class="demo-card">
            <div class="card-header">
              <h3>Widget Configurations</h3>
              <p>Configure and trigger the floating action button (FAB) in the bottom-right corner.</p>
            </div>

            <div class="widget-demo-form">
              <div class="form-group">
                <label class="control-label-block">Agent Name</label>
                <input
                  type="text"
                  [ngModel]="widgetAgentName()"
                  (ngModelChange)="widgetAgentName.set($event)"
                  class="control-input-large"
                />
              </div>

              <div class="form-group">
                <label class="control-label-block">Welcome Message</label>
                <textarea
                  [ngModel]="widgetWelcome()"
                  (ngModelChange)="widgetWelcome.set($event)"
                  rows="3"
                  class="control-textarea-large"
                ></textarea>
              </div>

              <div class="form-group">
                <label class="control-label-block">Quick Replies (Comma Separated)</label>
                <input
                  type="text"
                  [ngModel]="widgetRepliesCsv()"
                  (ngModelChange)="onWidgetRepliesCsvChange($event)"
                  class="control-input-large"
                />
              </div>

              <div class="widget-action-buttons">
                <button class="primary-action-btn" (click)="openWidget()">⚡ Open Chat Widget</button>
                <button class="secondary-action-btn" (click)="closeWidget()">✕ Close Widget</button>
              </div>
            </div>
          </div>

          <!-- Widget Event Logs -->
          <div class="demo-card logs-panel">
            <h3>Event Logs</h3>
            <p>Monitors events emitted by the floating chatbot overlay in real-time.</p>

            <div class="logs-container">
              @if (widgetLogs().length === 0) {
                <div class="empty-logs">No activity yet. Click the chat icon or trigger buttons to begin.</div>
              } @else {
                @for (log of widgetLogs(); track $index) {
                  <div
                    class="log-entry"
                    [class.log-user]="log.startsWith('[User]')"
                    [class.log-system]="log.startsWith('[Assistant]')"
                    [class.log-sys-act]="log.startsWith('System')"
                  >
                    <span class="log-time">[{{ logTime | date: 'HH:mm:ss' }}]</span> {{ log }}
                  </div>
                }
              }
            </div>
          </div>
        </div>
      }

      <!-- ===== PROMPT STUDIO PLAYGROUND ===== -->
      @if (activeTab() === 'Prompt Studio Playground') {
        <div class="prompt-playground-container">
          <div class="presets-section">
            <div class="presets-header">
              <h4>Load Prompt Template Preset:</h4>
              <div class="presets-list">
                @for (preset of promptPresets; track preset.name) {
                  <button
                    class="preset-select-btn"
                    [class.active]="currentTemplate() === preset.template"
                    (click)="selectPreset(preset)"
                  >
                    {{ preset.name }}
                  </button>
                }
              </div>
            </div>
          </div>

          <div class="studio-card-container">
            <ngx-ai-prompt-editor
              [initialTemplate]="currentTemplate()"
              [initialSystem]="currentSystem()"
              [initialVariables]="studioInitialVariables"
              [models]="studioModels"
              [presets]="studioPresets"
              [responseSchema]="studioResponseSchema"
              [theme]="demoCodeTheme()"
            />
          </div>
        </div>
      }

      <!-- ===== CODE COMPLETION EDITOR ===== -->
      @if (activeTab() === 'Code Completion Editor') {
        <div class="demo-layout">
          <div class="demo-card">
            <div class="card-header">
              <h3>Inline Code Completion Playground</h3>
              <div class="console-controls">
                <label class="control-label">
                  <span>Theme:</span>
                  <select
                    [ngModel]="demoCodeTheme()"
                    (ngModelChange)="demoCodeTheme.set($event)"
                    class="control-select"
                  >
                    <option value="light">Light Theme</option>
                    <option value="dark">Dark Theme</option>
                  </select>
                </label>
              </div>
            </div>

            <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 16px; line-height: 1.5;">
              Simulates a copilot editing session. Click inside the code editor area to focus and type. Faint suggestion
              text will show up at the cursor. Press <kbd class="editor-kbd">Tab</kbd> to accept it, or
              <kbd class="editor-kbd">Esc</kbd> to decline.
            </p>

            <ngx-ai-code-editor
              [code]="demoCode()"
              [suggestions]="demoSuggestions()"
              [language]="demoLanguage()"
              [theme]="demoCodeTheme()"
              [explanation]="demoExplanation()"
              (codeChange)="onCodeChange($event)"
              (acceptSuggestion)="onAcceptSuggestion()"
              (declineSuggestion)="onDeclineSuggestion()"
              (regenerate)="onRegenerateSuggestion()"
            />
          </div>

          <!-- Logs & Simulation details -->
          <div class="demo-card">
            <h3>Completion Activity Logs</h3>
            <p>Monitors events emitted by the AI Code Completion component in real-time.</p>
            <div class="logs-container" style="min-height: 250px;">
              @if (editorLogs().length === 0) {
                <div class="empty-logs">No activity yet. Try editing or accepting suggestions.</div>
              } @else {
                @for (log of editorLogs(); track $index) {
                  <div class="log-entry" style="color: #60a5fa;">
                    <span class="log-time">[{{ logTime | date: 'HH:mm:ss' }}]</span> {{ log }}
                  </div>
                }
              }
            </div>
          </div>
        </div>
      }

      <!-- ===== VOICE AUDIO WAVE ===== -->
      @if (activeTab() === 'Voice Audio Wave') {
        <div class="demo-layout">
          <div class="demo-card">
            <h3>Voice Streaming Wave Equalizer</h3>
            <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 16px; line-height: 1.5;">
              Renders a pulsing, responsive sound visualizer depicting AI voice agent interaction states. Toggle active
              states or mute microphone settings using the configuration forms.
            </p>

            <div style="margin-bottom: 24px;">
              <ngx-ai-audio-wave
                [state]="voiceState()"
                [theme]="demoCodeTheme()"
                [muted]="voiceMuted()"
                [autoCapture]="voiceAutoCapture()"
                (stateChange)="onVoiceStateChange($event)"
                (mutedChange)="onVoiceMutedChange($event)"
                (micToggle)="onVoiceMicToggle($event)"
              />
            </div>

            <!-- Configuration controls -->
            <div class="widget-demo-form">
              <div class="form-group">
                <label class="control-label-block">Agent State Control</label>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                  @for (st of voiceStates; track st) {
                    <button class="preset-select-btn" [class.active]="voiceState() === st" (click)="voiceState.set(st)">
                      {{ st | uppercase }}
                    </button>
                  }
                </div>
              </div>

              <div class="form-group" style="display: flex; gap: 12px; align-items: center; margin-top: 10px;">
                <label class="control-label" style="cursor: pointer;">
                  <input type="checkbox" [ngModel]="voiceMuted()" (ngModelChange)="voiceMuted.set($event)" />
                  <span>Mute Audio Output</span>
                </label>
                <label class="control-label" style="cursor: pointer; margin-left: 16px;">
                  <input
                    type="checkbox"
                    [ngModel]="voiceAutoCapture()"
                    (ngModelChange)="voiceAutoCapture.set($event)"
                  />
                  <span>🎤 Live Audio Input Capture (Web Audio API)</span>
                </label>
              </div>
            </div>
          </div>

          <!-- Logs -->
          <div class="demo-card">
            <h3>Voice Assistant Activity Logs</h3>
            <p>Monitors events emitted by the AI Audio Wave component.</p>
            <div class="logs-container" style="min-height: 250px;">
              @if (voiceLogs().length === 0) {
                <div class="empty-logs">No activity yet. Try switching states or toggle controls.</div>
              } @else {
                @for (log of voiceLogs(); track $index) {
                  <div class="log-entry" style="color: #34d399;">
                    <span class="log-time">[{{ logTime | date: 'HH:mm:ss' }}]</span> {{ log }}
                  </div>
                }
              }
            </div>
          </div>
        </div>
      }

      <!-- ===== MODEL MATRIX COMPARE ===== -->
      @if (activeTab() === 'Model Matrix Compare') {
        <div style="display: flex; flex-direction: column; gap: 20px;">
          <div class="demo-card">
            <h3>Model Capability & Pricing Comparison Matrix</h3>
            <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 16px; line-height: 1.5;">
              Compare pricing, relative response latency, parameter sizing, context window capabilities, and rating
              recommendations across various LLM model families.
            </p>

            <ngx-ai-model-compare
              [models]="comparisonModels()"
              [theme]="demoCodeTheme()"
              (modelSelected)="onModelSelected($event)"
            />
          </div>

          <!-- Detail Card -->
          <div
            class="demo-card"
            style="background: var(--border-light, #f1f5f9); border: 1px solid var(--border-color, #e2e8f0);"
          >
            <h3>Selected Model Insights</h3>
            @if (selectedModelInfo(); as m) {
              <div
                style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-top: 12px; font-family: var(--ngx-font-family, sans-serif);"
              >
                <div>
                  <span class="control-label-block">Model Name</span>
                  <strong style="font-size: 15px; color: var(--primary-color, #4f46e5);">{{ m.name }}</strong>
                </div>
                <div>
                  <span class="control-label-block">Provider</span>
                  <strong>{{ m.provider }}</strong>
                </div>
                <div>
                  <span class="control-label-block">Input / Output Pricing (per 1M)</span>
                  <strong style="color: #10b981;">\${{ m.pricingInput }} / \${{ m.pricingOutput }}</strong>
                </div>
                <div>
                  <span class="control-label-block">Average Latency</span>
                  <strong>{{ m.avgLatency }} seconds</strong>
                </div>
                <div>
                  <span class="control-label-block">Status / Quality</span>
                  <span
                    class="badge"
                    [class.badge-blue]="m.status === 'stable'"
                    [class.badge-purple]="m.status === 'beta'"
                  >
                    {{ m.status | uppercase }}
                  </span>
                </div>
              </div>
            } @else {
              <div
                style="color: var(--text-secondary, #475569); font-style: italic; padding: 12px 0; font-family: var(--ngx-font-family, sans-serif); font-size: 13px;"
              >
                Select a model row from the table above to view detailed insights.
              </div>
            }
          </div>
        </div>
      }

      <!-- ===== RAG CITATION INSPECTOR ===== -->
      @if (activeTab() === 'RAG Citation Inspector') {
        <div class="demo-layout">
          <div class="demo-card">
            <ngx-ai-rag-inspector
              [sources]="ragSources()"
              [theme]="demoCodeTheme()"
              [highConfidenceThreshold]="0.85"
              [maxContextTokens]="320"
              [query]="'signals'"
              [title]="'Retrieval Citations Inspector'"
            />
          </div>

          <div class="demo-card doc-panel">
            <h3>Enterprise RAG Citation Architecture</h3>
            <p>
              In large language model workflows, Hallucinations are mitigated by supplying document chunks from vector
              databases. The <strong>AIRagInspector</strong> parses:
            </p>
            <div class="feature-bullets">
              <div class="bullet-item">
                <div class="bullet-icon">📄</div>
                <div>
                  <strong>Similarity Scores:</strong> Real-time representation of vector distance relevance scores,
                  color-coded by strength.
                </div>
              </div>
              <div class="bullet-item">
                <div class="bullet-icon">🔎</div>
                <div>
                  <strong>Text Highlight Parsing:</strong> Inline dynamic highlighting matches search queries with
                  precise citation snippets.
                </div>
              </div>
              <div class="bullet-item">
                <div class="bullet-icon">👍</div>
                <div>
                  <strong>Feedback Loops:</strong> Native thumbs-up/down interaction controls allowing downstream model
                  reinforcement learning context loops.
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </div>

    <!-- The actual floating widget component -->
    <ngx-ai-chat-widget
      #chatWidget
      [agentName]="widgetAgentName()"
      [welcomeMessage]="widgetWelcome()"
      [quickReplies]="widgetReplies()"
      (messageSent)="onWidgetMessageSent($event)"
    />
  `,
  styles: [
    `
      .demo-page {
        padding: 24px 28px;
        max-width: 1200px;
        display: flex;
        flex-direction: column;
        gap: 20px;
        height: 100%;
        overflow-y: auto;
        box-sizing: border-box;
      }

      .page-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 16px;
        border-bottom: 1px solid #e9ecef;
      }

      .page-header-text h1 {
        margin: 0 0 6px;
        font-size: 24px;
        font-weight: 800;
        color: #1a1a2e;
      }

      .page-header-text p {
        margin: 0;
        font-size: 13px;
        color: #6c757d;
        line-height: 1.6;
        max-width: 700px;
      }

      .header-badges {
        display: flex;
        gap: 8px;
        flex-shrink: 0;
      }

      .badge {
        font-size: 11px;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 12px;
      }

      .badge-purple {
        background: #f3e8ff;
        color: #7c3aed;
      }
      .badge-blue {
        background: #e8f0fe;
        color: var(--primary-color, #0d9488);
      }
      .badge-green {
        background: #dcfce7;
        color: #166534;
      }

      .tab-nav {
        display: flex;
        gap: 8px;
        border-bottom: 2px solid var(--border-color, #e2e8f0);
        padding-bottom: 0px;
        margin-bottom: 12px;
      }
      .tab-btn {
        padding: 10px 18px;
        background: none;
        border: none;
        font-size: 14px;
        font-weight: 550;
        color: var(--text-secondary, #64748b);
        cursor: pointer;
        border-bottom: 3px solid transparent;
        margin-bottom: -2px;
        font-family: inherit;
        transition: all 0.2s ease;
      }
      .tab-btn:hover {
        color: var(--text-primary, #0f172a);
      }
      .tab-btn.active {
        color: var(--primary-color, #4f46e5);
        border-bottom-color: var(--primary-color, #4f46e5);
        font-weight: 700;
      }

      /* Widget form & playground styles */
      .widget-demo-form {
        display: flex;
        flex-direction: column;
        gap: 16px;
        margin-top: 12px;
      }
      .control-label-block {
        font-size: 11px;
        font-weight: 750;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--text-secondary, #64748b);
        margin-bottom: 6px;
        display: block;
      }
      .control-input-large {
        width: 100%;
        padding: 10px 12px;
        font-size: 13px;
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        background: var(--bg-primary, #f8fafc);
        color: var(--text-primary, #0f172a);
        outline: none;
        font-family: inherit;
      }
      .control-input-large:focus,
      .control-textarea-large:focus {
        border-color: var(--primary-color, #4f46e5);
      }
      .control-textarea-large {
        width: 100%;
        padding: 10px 12px;
        font-size: 13px;
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        background: var(--bg-primary, #f8fafc);
        color: var(--text-primary, #0f172a);
        outline: none;
        font-family: inherit;
        resize: vertical;
      }
      .widget-action-buttons {
        display: flex;
        gap: 12px;
        margin-top: 8px;
      }
      .primary-action-btn {
        background: var(--primary-gradient, linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%));
        color: #ffffff;
        border: none;
        padding: 10px 18px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(79, 70, 229, 0.2);
        transition: all 0.2s;
        font-family: inherit;
      }
      .primary-action-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 6px 16px rgba(79, 70, 229, 0.3);
      }
      .secondary-action-btn {
        background: var(--bg-primary, #f8fafc);
        color: var(--text-primary, #0f172a);
        border: 1px solid var(--border-color, #e2e8f0);
        padding: 10px 18px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
        font-family: inherit;
      }
      .secondary-action-btn:hover {
        background: var(--border-light, #f1f5f9);
      }

      /* Logs panel styles */
      .logs-panel {
        display: flex;
        flex-direction: column;
        height: 100%;
      }
      .logs-container {
        flex: 1;
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 8px;
        padding: 14px;
        background: #0f172a;
        color: #38bdf8;
        font-family: monospace;
        font-size: 12px;
        min-height: 300px;
        max-height: 450px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .empty-logs {
        color: #94a3b8;
        font-style: italic;
        text-align: center;
        margin-top: 40px;
      }
      .log-entry {
        line-height: 1.5;
        word-break: break-all;
      }
      .log-time {
        color: #64748b;
      }
      .log-user {
        color: #f472b6;
      }
      .log-system {
        color: #34d399;
      }
      .log-sys-act {
        color: #e2e8f0;
        font-weight: bold;
      }

      /* Prompt Playground Layout styles */
      .prompt-playground-container {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .presets-section {
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 12px;
        padding: 16px 20px;
        box-shadow: var(--shadow-sm);
      }
      .presets-header {
        display: flex;
        align-items: center;
        gap: 16px;
        flex-wrap: wrap;
      }
      .presets-header h4 {
        margin: 0;
        font-size: 13px;
        font-weight: 750;
        color: var(--text-secondary, #64748b);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .presets-list {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .preset-select-btn {
        padding: 6px 12px;
        background: var(--bg-primary, #f8fafc);
        border: 1px solid var(--border-color, #e2e8f0);
        color: var(--text-primary, #0f172a);
        font-size: 12px;
        font-weight: 600;
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.2s;
        font-family: inherit;
      }
      .preset-select-btn:hover {
        background: var(--border-light, #f1f5f9);
      }
      .preset-select-btn.active {
        background: var(--primary-color, #4f46e5);
        border-color: var(--primary-color, #4f46e5);
        color: #ffffff;
      }

      .demo-layout {
        display: grid;
        grid-template-columns: 1.2fr 1fr;
        gap: 24px;
        align-items: start;
      }

      @media (max-width: 960px) {
        .demo-layout {
          grid-template-columns: 1fr;
        }
      }

      .demo-card {
        background: #ffffff;
        border: 1px solid #e9ecef;
        border-radius: 12px;
        padding: 24px;
        box-shadow: 0 1px 3px rgba(0, 0, 0, 0.02);
      }

      .chat-showcase {
        display: flex;
        flex-direction: column;
        gap: 16px;
      }

      .card-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
      }

      .card-header h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
        color: #1a1a2e;
      }

      .console-controls {
        display: flex;
        gap: 12px;
        align-items: center;
      }

      .control-label {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: #495057;
        font-weight: 500;
      }

      .control-select,
      .control-input {
        padding: 4px 8px;
        font-size: 12px;
        border: 1px solid #ced4da;
        border-radius: 6px;
        background: #fff;
        color: #495057;
        outline: none;
      }

      .control-select:focus,
      .control-input:focus {
        border-color: var(--primary-color, #0d9488);
      }

      .chat-container-wrap {
        height: 550px;
        border-radius: 12px;
        overflow: hidden;
      }

      /* Documentation styling */
      .doc-panel h3 {
        margin: 0 0 10px;
        font-size: 16px;
        font-weight: 700;
        color: #1a1a2e;
      }

      .doc-panel p {
        font-size: 13px;
        color: #495057;
        line-height: 1.6;
        margin: 0 0 20px;
      }

      .feature-bullets {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .bullet-item {
        display: flex;
        gap: 12px;
        align-items: flex-start;
      }

      .bullet-icon {
        font-size: 16px;
        line-height: 1.2;
      }

      .bullet-item strong {
        display: block;
        font-size: 13px;
        color: #1e293b;
        margin-bottom: 2px;
      }

      .bullet-item div {
        font-size: 12px;
        color: #64748b;
        line-height: 1.5;
      }

      .section-label {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: #6c757d;
        margin-bottom: 8px;
      }

      .code-block {
        background: #1e1e1e;
        color: #d4d4d4;
        padding: 16px;
        border-radius: 8px;
        font-size: 11px;
        font-family: monospace;
        overflow-x: auto;
        white-space: pre;
        margin: 0;
      }
    `,
  ],
})
export class AiDemoComponent {
  // Tab states
  activeTab = signal('Live Console');
  tabs = [
    'Live Console',
    'Floating Chat Widget',
    'Prompt Studio Playground',
    'Code Completion Editor',
    'Voice Audio Wave',
    'Model Matrix Compare',
    'RAG Citation Inspector',
  ];

  // Floating Chat Widget setup
  widgetAgentName = signal('Sales Bot');
  widgetWelcome = signal('Hello! Interested in enterprise packages? Ask me anything!');
  widgetRepliesCsv = signal('View Pricing, Request Demo, Talk to Human');
  widgetReplies = computed(() => {
    return this.widgetRepliesCsv()
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  });
  widgetLogs = signal<string[]>([]);
  logTime = new Date();

  @ViewChild('chatWidget') chatWidget!: AIChatWidgetComponent;

  // Prompt engineering playground setup
  currentTemplate = signal('Write a marketing email for {{product_name}} targeting {{audience}}.');
  currentSystem = signal('You are an encouraging and helpful copywriter.');

  promptPresets = [
    {
      name: 'Marketing Copy',
      system: 'You are an encouraging and helpful copywriter.',
      template: 'Write a marketing email for {{product_name}} targeting {{audience}}.',
    },
    {
      name: 'Data Schema Query',
      system: 'You are a Senior database administrator. Output ONLY valid SQL queries.',
      template: 'Write a SQL query to get {{fields}} from table {{table}} where {{conditions}}.',
    },
    {
      name: 'Security Code Audit',
      system: 'You are a strict security auditor and code reviewer.',
      template: 'Review the following {{language}} code for vulnerabilities:\n\n{{code}}',
    },
  ];

  selectPreset(preset: (typeof this.promptPresets)[0]): void {
    this.currentTemplate.set(preset.template);
    this.currentSystem.set(preset.system);
  }

  // Code Completion Setup
  studioResponseSchema: Record<string, unknown> = {
    type: 'object',
    required: ['model', 'summary', 'confidence'],
    properties: {
      model: { type: 'string' },
      summary: { type: 'string', minLength: 5 },
      confidence: { type: 'number', minimum: 0, maximum: 1 },
    },
  };

  demoCode = signal(`// Define a binary search function
function binarySearch(arr: number[], target: number): number {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (arr[mid] === target) {
      return mid;
    }
    `);
  demoSuggestions = signal<string[]>([
    `if (arr[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  return -1;`,
    `if (arr[mid] > target) {
      right = mid - 1;
    } else {
      left = mid + 1;
    }
  }
  return -1;`,
    `const val = arr[mid];
    if (val < target) left = mid + 1;
    else right = mid - 1;
  }
  return -1;`,
  ]);
  demoLanguage = signal('typescript');
  demoCodeTheme = signal<'light' | 'dark'>('light');
  demoExplanation = signal(
    'This snippet implements the core logic of a binary search algorithm. It checks the mid-point element: if it matches the target, it returns the index. If the mid-point value is less than the target, it narrows the search space to the right half; otherwise, it narrows it to the left half. If the loop completes without finding the target, it returns -1.'
  );
  editorLogs = signal<string[]>([]);

  onCodeChange(val: string) {
    this.demoCode.set(val);
    this.editorLogs.update(logs => [...logs, `Code Edited: size ${val.length} chars`]);
  }

  onAcceptSuggestion() {
    this.editorLogs.update(logs => [...logs, `✨ AI Suggestion Accepted!`]);
  }

  onDeclineSuggestion() {
    this.editorLogs.update(logs => [...logs, `✕ AI Suggestion Declined`]);
  }

  onRegenerateSuggestion() {
    this.editorLogs.update(logs => [...logs, `⚡ Triggered AI suggestion regeneration`]);
    this.demoCode.set(
      `// Define a binary search function\nfunction binarySearch(arr: number[], target: number): number {\n  let left = 0;\n  let right = arr.length - 1;\n\n  while (left <= right) {\n    const mid = Math.floor((left + right) / 2);\n    if (arr[mid] === target) {\n      return mid;\n    }\n    `
    );
    this.demoSuggestions.set([
      `if (arr[mid] < target) {\n      left = mid + 1;\n    } else {\n      right = mid - 1;\n    }\n  }\n  return -1;`,
      `if (arr[mid] > target) {\n      right = mid - 1;\n    } else {\n      left = mid + 1;\n    }\n  }\n  return -1;`,
      `const val = arr[mid];\n    if (val < target) left = mid + 1;\n    else right = mid - 1;\n  }\n  return -1;`,
    ]);
  }

  // Voice Equalizer Setup
  voiceState = signal<'idle' | 'listening' | 'thinking' | 'speaking'>('idle');
  voiceStates: ('idle' | 'listening' | 'thinking' | 'speaking')[] = ['idle', 'listening', 'thinking', 'speaking'];
  voiceMuted = signal<boolean>(false);
  voiceAutoCapture = signal<boolean>(true);
  voiceColor = signal<string>('');
  voiceLogs = signal<string[]>([]);

  onVoiceStateChange(st: any) {
    this.voiceLogs.update(logs => [...logs, `State updated to: ${st}`]);
  }

  onVoiceMutedChange(mt: boolean) {
    this.voiceLogs.update(logs => [...logs, mt ? '🔇 Audio muted' : '🔊 Audio unmuted']);
  }

  onVoiceMicToggle(mic: boolean) {
    this.voiceLogs.update(logs => [...logs, mic ? '🎙️ Mic enabled' : '🎙️ Mic disabled']);
  }

  onMessageFeedback(event: any) {
    this.voiceLogs.update(logs => [...logs, `Feedback received: message ${event.messageId} rated as ${event.rating}`]);
  }

  onFileAttached(event: any) {
    this.voiceLogs.update(logs => [
      ...logs,
      `File attachment registered: ${event.name} (${(event.size / 1024).toFixed(1)} KB)`,
    ]);
  }

  onMessageSentWithFiles(event: any) {
    if (event.attachments && event.attachments.length > 0) {
      this.messages.update(msgs => {
        const last = msgs[msgs.length - 1];
        if (last && last.role === 'user' && !last.attachments) {
          return [...msgs.slice(0, -1), { ...last, attachments: event.attachments }];
        }
        return msgs;
      });
    }
  }

  // RAG Citation Inspector mock data
  ragSources = signal<RAGSource[]>([
    {
      id: 'src-1',
      title: 'Angular Signals Technical Specification.pdf',
      sourceType: 'pdf',
      score: 0.94,
      snippet:
        'Signals are the new reactive primitive in Angular. They track consumer execution contexts automatically and schedule precise DOM updates when their underlying values change, eliminating the need for global Zone.js digest cycles.',
      metadata: {
        pageNumber: 4,
        filePath: '/docs/spec/angular_signals_v16.pdf',
        chunkIndex: 12,
      },
    },
    {
      id: 'src-2',
      title: 'Enterprise Architecture Deployment Guide.docx',
      sourceType: 'docx',
      score: 0.81,
      snippet:
        'For hybrid cloud deployments, it is recommended to run the ngx-core-components library in server-side rendered (SSR) mode using Angular Universal. Set the caching header max-age value to 3600 for optimized static bundle distributions.',
      metadata: {
        pageNumber: 27,
        filePath: '/internal/architecture/deployment_guide_2026.docx',
        chunkIndex: 89,
      },
    },
    {
      id: 'src-3',
      title: 'Model Sizing & Pricing Benchmarks.csv',
      sourceType: 'csv',
      score: 0.68,
      snippet:
        'Antigravity-Large-1.5,DeepMind,405B,2M,$3.00,$9.00,1.8s,text|code|vision,5,stable,true\\nAntigravity-Flash-2.0,DeepMind,8B,1M,$0.15,$0.60,0.45s,text|code|vision|audio,5,stable,false',
      metadata: {
        filePath: '/assets/data/llm_pricing_matrix.csv',
        chunkIndex: 2,
      },
    },
    {
      id: 'src-4',
      title: 'DeepMind Antigravity Release Notes',
      sourceType: 'web',
      score: 0.52,
      snippet:
        'The new Antigravity series represents a leap in agentic capabilities, natively reasoning through sub-task decomposition loops, tool usages, and citation inspections for verified citation sources.',
      metadata: {
        filePath: 'https://deepmind.google/blog/antigravity-releases',
        chunkIndex: 1,
      },
    },
  ]);

  // Model Compare Setup
  comparisonModels = signal<AIModel[]>([
    {
      name: 'Antigravity-Large-1.5',
      provider: 'DeepMind',
      parameters: '405B',
      contextWindow: '2M',
      pricingInput: 3.0,
      pricingOutput: 9.0,
      avgLatency: 1.8,
      capabilities: ['text', 'code', 'vision'],
      rating: 5,
      status: 'stable',
      recommended: true,
    },
    {
      name: 'Antigravity-Flash-2.0',
      provider: 'DeepMind',
      parameters: '8B',
      contextWindow: '1M',
      pricingInput: 0.15,
      pricingOutput: 0.6,
      avgLatency: 0.45,
      capabilities: ['text', 'code', 'vision', 'audio'],
      rating: 5,
      status: 'stable',
    },
    {
      name: 'Gemini-2.0-Pro',
      provider: 'Google',
      parameters: 'MoE',
      contextWindow: '2M',
      pricingInput: 2.5,
      pricingOutput: 7.5,
      avgLatency: 1.4,
      capabilities: ['text', 'code', 'vision'],
      rating: 5,
      status: 'stable',
      recommended: true,
    },
    {
      name: 'Llama-3-70B-Instruct',
      provider: 'Meta',
      parameters: '70B',
      contextWindow: '128K',
      pricingInput: 0.7,
      pricingOutput: 0.9,
      avgLatency: 0.95,
      capabilities: ['text', 'code'],
      rating: 4,
      status: 'stable',
    },
    {
      name: 'Mistral-Large-2',
      provider: 'Mistral',
      parameters: '123B',
      contextWindow: '128K',
      pricingInput: 2.0,
      pricingOutput: 6.0,
      avgLatency: 1.6,
      capabilities: ['text', 'code'],
      rating: 4,
      status: 'stable',
    },
    {
      name: 'Agent-Specialist-Beta',
      provider: 'OpenSource',
      parameters: '34B',
      contextWindow: '32K',
      pricingInput: 0.4,
      pricingOutput: 0.4,
      avgLatency: 2.6,
      capabilities: ['text', 'code'],
      rating: 3,
      status: 'beta',
    },
  ]);
  selectedModelInfo = signal<AIModel | null>(null);

  onModelSelected(model: AIModel) {
    this.selectedModelInfo.set(model);
  }

  // Widget Actions
  openWidget(): void {
    if (this.chatWidget) {
      this.chatWidget.isOpen.set(true);
      if (this.chatWidget.messages().length === 0) {
        this.chatWidget.messages.set([{ sender: 'assistant', text: this.widgetWelcome(), timestamp: new Date() }]);
      }
      this.widgetLogs.update(logs => [...logs, 'System: Widget Opened']);
    }
  }

  closeWidget(): void {
    if (this.chatWidget) {
      this.chatWidget.isOpen.set(false);
      this.widgetLogs.update(logs => [...logs, 'System: Widget Closed']);
    }
  }

  onWidgetRepliesCsvChange(value: string): void {
    this.widgetRepliesCsv.set(value);
  }

  onWidgetMessageSent(content: string): void {
    this.widgetLogs.update(logs => [...logs, `[User]: ${content}`]);

    // Simulate automated response
    setTimeout(() => {
      let reply = '';
      const lower = content.toLowerCase();
      if (lower.includes('pricing') || lower.includes('cost')) {
        reply = 'Our enterprise tier starts at $49/user/month billed annually. Contact sales for custom bundles!';
      } else if (lower.includes('demo') || lower.includes('preview')) {
        reply =
          'I have scheduled your demo preview! One of our team specialists will reach out via your registered email.';
      } else if (lower.includes('human') || lower.includes('support')) {
        reply = 'Connecting you to a human agent... Please hold for 1-2 minutes.';
      } else {
        reply = `Thanks for asking about "${content}". I am simulating an automated sales flow response. Let me know if you would like to view pricing or schedule a demo!`;
      }
      this.chatWidget.addAssistantReply(reply);
      this.widgetLogs.update(logs => [...logs, `[Assistant]: ${reply}`]);
    }, 1000);
  }

  // Live Console States
  agentName = signal('Antigravity Core');
  isOnline = signal(true);
  isTyping = signal(false);
  isStreaming = signal(false);
  chatTheme = signal<'light' | 'dark'>('light');
  showChatMetrics = signal(true);
  showChatCharCount = signal(true);
  submitOnEnter = signal(true);
  chatConfig = computed<AIChatConfig>(() => ({
    showMetrics: this.showChatMetrics(),
    showCharCount: this.showChatCharCount(),
    submitOnEnter: this.submitOnEnter(),
    enablePiiGuard: true,
    piiGuardMode: 'warn',
    maxLength: 2000,
    maxAttachments: 5,
  }));
  contextOptions: AIContextOption[] = [
    { id: 'ctx-grid', label: 'data-grid.component.ts', kind: 'file', description: 'Signals grid API' },
    { id: 'ctx-sched', label: 'scheduler.component.ts', kind: 'file', description: 'Resource timeline' },
    { id: 'ctx-rag', label: 'architecture-docs', kind: 'knowledge', description: 'Indexed library docs' },
  ];
  studioModels: PromptModelOption[] = [
    { id: 'claude-3-7-sonnet', name: 'Claude 3.7 Sonnet', ratePer1k: 0.003, maxContext: 200000 },
    { id: 'gemini-2-5-pro', name: 'Gemini 2.5 Pro', ratePer1k: 0.00125, maxContext: 1000000 },
    { id: 'gpt-4o', name: 'GPT-4o', ratePer1k: 0.0025, maxContext: 128000 },
    { id: 'local-llama-3', name: 'Local Llama 3.3 70B', ratePer1k: 0, maxContext: 128000 },
  ];
  studioInitialVariables: Record<string, string> = {
    user_name: 'Engineering Lead',
    product_name: 'ngx-core-components',
    audience: 'Angular Enterprise Teams',
  };
  studioPresets: PromptPreset[] = [
    {
      id: 'preset-release',
      name: 'Release Announcement',
      system: 'You are a concise developer advocate.',
      template: 'Draft release notes for {{product_name}} highlighting Signals support for {{audience}}.',
      variables: { product_name: 'ngx-core-components', audience: 'Enterprise Angular Devs' },
      model: 'claude-3-7-sonnet',
      temperature: 0.4,
    },
    {
      id: 'preset-rag',
      name: 'RAG Grounding Check',
      system: 'Answer strictly from provided citations. Return JSON.',
      template: 'Verify claim "{{claim}}" against {{source_doc}}.',
      variables: { claim: 'Zero UI runtime dependencies', source_doc: 'README.md' },
      model: 'gemini-2-5-pro',
      temperature: 0.1,
    },
  ];
  consoleModels = ['claude-3-7-sonnet', 'gemini-2-5-pro', 'gpt-4o'];
  consoleModel = signal('claude-3-7-sonnet');
  private streamTimerId?: ReturnType<typeof setInterval>;

  suggestedPrompts = [
    {
      label: 'Generate DataGrid Config',
      prompt: '/code Generate a DataGrid config with Signals',
      description: 'Opens interactive Artifact canvas',
    },
    {
      label: 'Test HITL Tool Approval',
      prompt: 'Deploy staging preview build',
      description: 'Requires manual approve/reject step',
    },
    {
      label: 'Simulate Agent Steps',
      prompt: 'Test Agent Workflow Simulation',
      description: 'Streams multi-step diagnostics',
    },
  ];

  messages = signal<AIMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content:
        'Hello! I am your **Agentic AI Console**. Try typing `/` for slash commands, inspecting the thought trace below, or opening the interactive Artifact canvas.',
      timestamp: new Date(Date.now() - 3600000),
      senderName: 'Antigravity Core',
      model: 'claude-3-7-sonnet',
    },
    {
      id: '2',
      role: 'user',
      content: 'Show how to wire NgxSchedulerComponent in Day Resource Timeline mode.',
      contextTags: [{ id: 'ctx-1', label: 'scheduler.component.ts' }],
      timestamp: new Date(Date.now() - 3500000),
    },
    {
      id: '3',
      role: 'assistant',
      content:
        "Here is a standalone **Signals-first** setup for vertical resource rows with horizontal hours:\n\n```typescript\nimport { SchedulerComponent } from 'ngx-core-components/views';\n\nconst viewMode = signal<'day'>('day');\n```\n\n- Pass `[resources]` in Day mode to render sticky team rows\n- Open the **Artifact Card** below for the complete template",
      timestamp: new Date(Date.now() - 3400000),
      senderName: 'Antigravity Core',
      model: 'claude-3-7-sonnet',
      metrics: { tokens: 342, latencyMs: 780 },
      reasoning: {
        summary: 'Verified Day Resource Timeline inputs and Signal bindings',
        duration: '0.78s',
        collapsed: true,
        content:
          '1. Checked views/scheduler/scheduler.component.ts public inputs.\n2. Confirmed isResourceTimelineView triggers when activeMode === "day" and resources.length > 0.',
      },
      artifact: {
        id: 'art-scheduler-1',
        title: 'team-scheduler.component.ts',
        type: 'code',
        language: 'typescript',
        content:
          "import { Component, signal } from '@angular/core';\nimport { SchedulerComponent, SchedulerResource } from 'ngx-core-components/views';\n\n@Component({\n  standalone: true,\n  imports: [SchedulerComponent],\n  template: `<ngx-scheduler [viewMode]=\"'day'\" [resources]=\"team\" [showWorkHoursOnly]=\"true\" />`,\n})\nexport class TeamSchedulerComponent {\n  team: SchedulerResource[] = [\n    { id: 'a1', name: 'Alice Vance', description: 'UX Designer' },\n    { id: 'b2', name: 'Bob Smith', description: 'Lead Dev' },\n  ];\n}",
      },
      citations: [
        {
          id: 'cit-1',
          title: 'SchedulerComponent API Docs',
          score: 0.96,
          snippet: 'Inputs: events, currentDate, viewMode, resources, showWorkHoursOnly',
        },
        {
          id: 'cit-2',
          title: 'Angular Signals Guide',
          score: 0.89,
          snippet: 'Use computed() and input() for zero-zone reactive change detection.',
        },
      ],
      steps: [
        {
          id: 'step-1',
          name: 'Inspect Library Modules',
          status: 'success',
          duration: '340ms',
          input: 'query: scheduler resource timeline\npath: projects/ngx-core-components/views',
          output: 'Found: SchedulerComponent, SchedulerResourceTimelineComponent',
        },
      ],
      cards: [
        {
          title: 'Gantt Chart Component',
          subtitle: 'ngx-gantt-chart',
          description:
            'Renders tasks, baseline estimates, dependencies, and supports custom tooltips with high-res timestamp options.',
          imageUrl: 'https://images.unsplash.com/photo-1507925921958-8a62f3d1a50d?auto=format&fit=crop&w=400&q=80',
          actions: [{ label: 'View Gantt Docs', value: 'view_gantt', variant: 'primary' }],
        },
      ],
    },
  ]);

  replies = signal<QuickReply[]>([
    { label: 'Deploy Staging Preview (HITL)', value: 'hitl_deploy', icon: '🛡️' },
    { label: 'Test Agent Workflow Simulation', value: 'simulate_workflow', icon: '🤖' },
    { label: 'Clear Console Logs', value: 'clear_logs', icon: '🗑️' },
  ]);

  onSendMessage(content: string): void {
    const userMsg: AIMessage = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
    };
    this.messages.update(msgs => [...msgs, userMsg]);

    if (content.toLowerCase().includes('deploy') || content.toLowerCase().includes('hitl')) {
      this.simulateHitlApproval();
    } else if (content.toLowerCase().includes('simulate') || content.includes('simulate_workflow')) {
      this.simulateAgentWorkflow();
    } else {
      this.simulateStreamingResponse(content);
    }
  }

  onStopGeneration(): void {
    if (this.streamTimerId) {
      clearInterval(this.streamTimerId);
      this.streamTimerId = undefined;
    }
    this.isStreaming.set(false);
    this.isTyping.set(false);
  }

  onRegenerateMessage(msg: AIMessage): void {
    this.simulateStreamingResponse(`Regenerated insight for message "${msg.content.slice(0, 40)}..."`);
  }

  onEditMessage(evt: { messageId: string; content: string }): void {
    this.messages.update(msgs => msgs.map(m => (m.id === evt.messageId ? { ...m, content: evt.content } : m)));
    this.simulateStreamingResponse(evt.content);
  }

  onToolDecision(evt: { messageId: string; approval: any; decision: 'approved' | 'rejected' }): void {
    this.messages.update(msgs =>
      msgs.map(m =>
        m.id === evt.messageId && m.toolApproval
          ? { ...m, toolApproval: { ...m.toolApproval, status: evt.decision } }
          : m
      )
    );
    if (evt.decision === 'approved') {
      this.simulateStreamingResponse('Staging preview deployed cleanly to preview-04.example.dev!');
    }
  }

  onCitationClick(cit: { title: string }): void {
    this.voiceLogs.update(logs => [...logs, `Opened citation: ${cit.title}`]);
  }

  private simulateHitlApproval(): void {
    const msgId = `hitl-${Date.now()}`;
    this.messages.update(msgs => [
      ...msgs,
      {
        id: msgId,
        role: 'assistant',
        content: 'I prepared a staging deployment command. Please review and approve before execution:',
        timestamp: new Date(),
        senderName: this.agentName(),
        model: this.consoleModel(),
        toolApproval: {
          id: 'tool-deploy-1',
          toolName: 'deploy_preview_environment',
          description: 'Builds demo bundle and publishes ephemeral staging URL',
          parameters: '{\n  "target": "staging-preview",\n  "branch": "feature/ui-updates"\n}',
          status: 'pending',
        },
      },
    ]);
  }

  private simulateStreamingResponse(userQuery: string): void {
    this.onStopGeneration();
    const id = `stream-${Date.now()}`;
    const fullText = `Analyzed **"${userQuery}"** using **${this.consoleModel()}**.\n\n- Streaming token output with live cursor\n- Zero external chart/UI dependencies\n\n\`\`\`typescript\nconst status = signal('ready');\n\`\`\``;
    this.isStreaming.set(true);
    this.messages.update(msgs => [
      ...msgs,
      {
        id,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        senderName: this.agentName(),
        model: this.consoleModel(),
      },
    ]);

    let cursor = 0;
    this.streamTimerId = setInterval(() => {
      cursor += 8;
      const done = cursor >= fullText.length;
      const chunk = fullText.slice(0, cursor);
      this.messages.update(msgs =>
        msgs.map(m =>
          m.id === id
            ? {
                ...m,
                content: chunk,
                ...(done ? { metrics: { tokens: 128, latencyMs: 640 } } : {}),
              }
            : m
        )
      );
      if (done) {
        this.onStopGeneration();
      }
    }, 35);
  }

  onQuickReplyClick(reply: QuickReply): void {
    if (reply.value === 'clear_logs') {
      this.onClearHistory();
      return;
    }
    this.onSendMessage(reply.label);
  }

  onCardActionClick(action: AICardAction): void {
    alert(`Triggered card action: ${action.label} (${action.value})`);
  }

  onClearHistory(): void {
    this.messages.set([]);
  }

  private simulateAgentWorkflow(): void {
    const messageId = Date.now().toString();
    const assistantMsg: AIMessage = {
      id: messageId,
      role: 'assistant',
      content: 'Analyzing workflow request...',
      timestamp: new Date(),
      senderName: this.agentName(),
      steps: [
        {
          id: 's-1',
          name: 'Planner: Decompose Task',
          status: 'running',
          collapsed: false,
        },
      ],
    };

    this.messages.update(msgs => [...msgs, assistantMsg]);

    setTimeout(() => {
      this.messages.update(msgs => {
        return msgs.map(m => {
          if (m.id === messageId && m.steps) {
            const steps = [...m.steps];
            steps[0] = {
              ...steps[0],
              status: 'success',
              duration: '420ms',
              output:
                'Goal: Run diagnostics on UI component layout.\n1. Run layout lint checks\n2. Compute responsive breakpoint ratios',
            };
            steps.push({
              id: 's-2',
              name: 'Tool: CSS Breakpoint Analyzer',
              status: 'running',
              input: 'path: projects/demo/src/styles.scss\nbreakpoints: [480, 768, 1024]',
              collapsed: false,
            });
            return {
              ...m,
              content: 'Running component diagnostics...',
              steps,
            };
          }
          return m;
        });
      });
    }, 1500);

    setTimeout(() => {
      this.messages.update(msgs => {
        return msgs.map(m => {
          if (m.id === messageId && m.steps) {
            const steps = [...m.steps];
            steps[1] = {
              ...steps[1],
              status: 'success',
              duration: '850ms',
              output:
                'Result:\n- 480px: Mobile shell conforms to 100vw width\n- 768px: Sidebar collapses successfully\n- 1024px: Column-count auto-scales with correct gap ratio.',
            };
            return {
              ...m,
              content:
                '✅ **Layout Diagnostics Complete**\n\nThe CSS breakpoint analysis succeeded. Responsive grid rendering matches standard flex ratios across all breakpoints.',
              steps,
            };
          }
          return m;
        });
      });
    }, 3200);
  }

  codeSample = `
import { AIChatComponent, AIMessage } from 'ngx-core-components/ai';

@Component({
  imports: [AIChatComponent],
  template: \`
    <ngx-ai-chat
      [messages]="messages"
      [agentName]="'Antigravity Agent'"
      [isTyping]="isTyping"
      [theme]="'light'"
      (sendMessage)="onSendMessage($event)"
    />
  \`
})
export class ChatPage {
  messages: AIMessage[] = [...];
  isTyping = false;

  onSendMessage(text: string) {
    // Process input
  }
}
  `;
}
