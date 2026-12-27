import { Component, DestroyRef, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  KanbanAgentActionType,
  KanbanBoardConfig,
  KanbanBoardExportEvent,
  KanbanBulkActionEvent,
  KanbanCard,
  KanbanCardMoveEvent,
  KanbanColumn,
  KanbanComponent,
  KanbanMoveRejectedEvent,
  KanbanSwimlane,
  DEFAULT_AGENTIC_SDLC_COLUMNS,
  DEFAULT_WORK_ITEM_TYPES,
} from 'ngx-core-components';

interface ApiRow {
  name: string;
  type: string;
  default: string;
  description: string;
}

@Component({
  selector: 'app-kanban-demo',
  standalone: true,
  imports: [CommonModule, FormsModule, KanbanComponent],
  template: `
    <div class="demo-page">
      <!-- Page Header -->
      <div class="page-header">
        <div class="page-header-text">
          <h1>Kanban Board</h1>
          <p>
            An enterprise workflow tracker featuring HTML5 native drag-and-drop, inline card addition, priority tags,
            overdue alerts, custom header status indicators, and detailed assignee tags.
          </p>
        </div>
        <div class="header-badges">
          <span class="badge badge-purple">HTML5 Drag &amp; Drop</span>
          <span class="badge badge-blue">Reactive Signals</span>
          <span class="badge badge-green">Zero Ext Deps</span>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="tab-nav">
        @for (tab of tabs; track tab) {
          <button class="tab-btn" [class.active]="activeTab() === tab" (click)="activeTab.set(tab)">
            {{ tab }}
          </button>
        }
      </div>

      <div class="tab-content">
        <!-- ===== BOARD VIEW ===== -->
        @if (activeTab() === 'Interactive Board') {
          <div class="scenario-panel">
            <div class="panel-desc-row">
              <div class="panel-desc-text">
                <h3>Agile Project Board Playground</h3>
                <p>
                  Drag and drop cards across columns to change task status. Click "Add Card" on columns to create new
                  tasks instantly, or double-click to view logs. Click card trashcans to delete tasks.
                </p>
              </div>
              <div class="panel-controls">
                <button class="action-btn" (click)="switchBoardPreset(boardMode() === 'agile' ? 'agentic' : 'agile')">
                  {{ boardMode() === 'agile' ? '🤖 Agentic SDLC' : '📋 Agile Board' }}
                </button>
                @if (boardMode() === 'agentic') {
                  <button
                    class="action-btn"
                    [class.active-ctrl]="streamingDemoActive()"
                    (click)="simulateAgentStream()"
                    title="Stream live agent logs, token usage, and test report onto SDLC-103"
                  >
                    {{ streamingDemoActive() ? '■ Stop Stream' : '▶ Stream Live Run' }}
                  </button>
                }
                <button
                  class="action-btn"
                  [class.active-ctrl]="syncMode() === 'pessimistic'"
                  (click)="toggleSyncMode()"
                  title="Switch between instant optimistic updates and simulated REST backend confirmation"
                >
                  {{ syncMode() === 'optimistic' ? '⚡ Optimistic UI' : '🌐 Backend Confirmed' }}
                </button>
                <label class="demo-toggle">
                  <input type="checkbox" [ngModel]="enforceRules()" (ngModelChange)="toggleEnforceRules($event)" />
                  <span>Enforce Rules</span>
                </label>
                <label class="demo-toggle">
                  <input
                    type="checkbox"
                    [ngModel]="simulateApiError()"
                    (ngModelChange)="simulateApiError.set($event)"
                  />
                  <span>Sim API Error</span>
                </label>
                <label class="demo-toggle">
                  <input type="checkbox" [ngModel]="showSwimlanes()" (ngModelChange)="showSwimlanes.set($event)" />
                  <span>Swimlanes</span>
                </label>
                <button class="action-btn" (click)="toggleJsonConfig()">
                  {{ showConfigEditor() ? 'Hide JSON Config' : '🧩 JSON Config' }}
                </button>
                <button class="action-btn" (click)="boardTheme.set(boardTheme() === 'light' ? 'dark' : 'light')">
                  {{ boardTheme() === 'light' ? '🌙 Dark' : '☀️ Light' }}
                </button>
                <button class="action-btn" (click)="resetBoard()">Reset</button>
                <button class="action-btn" (click)="clearLogs()">Clear Logs</button>
              </div>
            </div>

            @if (showConfigEditor()) {
              <div class="config-editor-panel">
                <div class="config-editor-head">
                  <strong>Dynamic Backend Board Config (<code>[config]</code> JSON)</strong>
                  <div class="config-editor-actions">
                    <button type="button" class="action-btn" (click)="applyJsonConfig()">Apply Config</button>
                    <button type="button" class="action-btn" (click)="resetJsonConfig()">Reset JSON</button>
                  </div>
                </div>
                <textarea
                  rows="10"
                  class="config-json-textarea"
                  aria-label="KanbanBoardConfig JSON editor"
                  [ngModel]="configJsonDraft()"
                  (ngModelChange)="configJsonDraft.set($event)"
                ></textarea>
                @if (configJsonError()) {
                  <div class="config-json-err">Invalid JSON: {{ configJsonError() }}</div>
                }
              </div>
            }

            <!-- Kanban Component Container -->
            <div class="demo-kanban-container" [class.dark]="boardTheme() === 'dark'">
              <ngx-kanban
                [columns]="activeColumns()"
                [cards]="cards()"
                [swimlanes]="showSwimlanes() ? swimlanes : []"
                [config]="boardConfig()"
                [optimisticUpdates]="syncMode() === 'optimistic'"
                [syncingCardIds]="syncingCardIds()"
                [errorMessage]="syncError()"
                [theme]="boardTheme()"
                [asyncAgentDelayMs]="550"
                (cardMoved)="onCardMoved($event)"
                (cardMoveRejected)="onCardMoveRejected($event)"
                (cardClicked)="onCardClicked($event)"
                (cardAdded)="onCardAdded($event)"
                (cardUpdated)="onCardUpdated($event)"
                (cardDeleted)="onCardDeleted($event)"
                (columnsChange)="onColumnsChange($event)"
                (stageAdded)="onStageAdded($event)"
                (stageUpdated)="onStageUpdated($event)"
                (stageDeleted)="onStageDeleted($event)"
                (agentAction)="onAgentAction($event)"
                (approvalDecision)="onApprovalDecision($event)"
                (bulkAction)="onBulkAction($event)"
                (boardExport)="onBoardExport($event)"
              />
            </div>

            <!-- Event Log Feed -->
            <div class="log-panel">
              <div class="log-header">
                <span>Drag &amp; Drop Event Logger stream</span>
                <span class="log-count">{{ logs().length }} entries</span>
              </div>
              <div class="log-entries">
                @if (logs().length === 0) {
                  <div class="log-empty">No board events captured yet. Drag a card or add a new task...</div>
                }
                @for (log of logs(); track $index) {
                  <div class="log-line">{{ log }}</div>
                }
              </div>
            </div>
          </div>
        }

        <!-- ===== HOW TO USE ===== -->
        @if (activeTab() === 'How to Use') {
          <div class="doc-panel">
            <div class="doc-section">
              <h3>1. Import Secondary Entry Point</h3>
              <p>Import the Kanban component and interfaces from the views entry point:</p>
              <div class="code-wrapper">
                <pre><code>{{ importCode }}</code></pre>
                <button class="copy-code-btn" (click)="copyCode(importCode, $event)">Copy Snippet</button>
              </div>
            </div>

            <div class="doc-section">
              <h3>2. Add Component Markup</h3>
              <p>Bind the columns config and cards array in your template:</p>
              <div class="code-wrapper">
                <pre><code>{{ templateCode }}</code></pre>
                <button class="copy-code-btn" (click)="copyCode(templateCode, $event)">Copy Snippet</button>
              </div>
            </div>

            <div class="doc-section">
              <h3>3. Bind Properties and Listen to Events</h3>
              <p>Manage cards using signals and handle drag/drop event triggers:</p>
              <div class="code-wrapper">
                <pre><code>{{ bindCode }}</code></pre>
                <button class="copy-code-btn" (click)="copyCode(bindCode, $event)">Copy Snippet</button>
              </div>
            </div>
          </div>
        }

        <!-- ===== BACKEND & DATA FLOW ===== -->
        @if (activeTab() === 'Backend & Data Flow') {
          <div class="doc-panel">
            <h3>Backend Architecture &amp; Dynamic Data Flow</h3>
            <p class="doc-intro">
              <code>ngx-kanban</code> is intentionally backend-agnostic. It takes state and schema configuration via
              inputs (<code>[columns]</code>, <code>[cards]</code>, <code>[config]</code>,
              <code>[syncingCardIds]</code>) and emits strongly typed intent events for REST, GraphQL, or WebSocket
              sync.
            </p>

            <div class="flow-diagram" aria-label="Kanban backend data flow">
              <div class="flow-node">
                <span class="flow-step">1</span>
                <strong>Backend DB / API</strong>
                <small>GET /api/boards/:id<br />Returns columns, cards &amp; JSON config</small>
              </div>
              <span class="flow-arrow" aria-hidden="true">→</span>
              <div class="flow-node">
                <span class="flow-step">2</span>
                <strong>Angular Store / Service</strong>
                <small>Holds signals, RBAC, loading &amp; syncingCardIds[]</small>
              </div>
              <span class="flow-arrow" aria-hidden="true">→</span>
              <div class="flow-node highlight">
                <span class="flow-step">3</span>
                <strong>&lt;ngx-kanban&gt;</strong>
                <small>Validates rules, WIP, permissions &amp; renders customFields</small>
              </div>
              <span class="flow-arrow" aria-hidden="true">→</span>
              <div class="flow-node">
                <span class="flow-step">4</span>
                <strong>Intent Outputs</strong>
                <small>(cardMoved), (cardUpdated), (agentAction), (bulkAction)</small>
              </div>
              <span class="flow-arrow" aria-hidden="true">→</span>
              <div class="flow-node">
                <span class="flow-step">5</span>
                <strong>PATCH / SSE / Webhook</strong>
                <small>Persist changes, bump version, or run AI agents</small>
              </div>
            </div>

            <div class="doc-section">
              <h3>Pattern A: Load Dynamic Config &amp; Schema from Backend</h3>
              <p>
                Serve board columns, custom fields, RBAC permissions, workflow rules, and work item types as a single
                JSON payload so new boards need zero frontend code changes:
              </p>
              <div class="code-wrapper">
                <pre><code>{{ backendConfigCode }}</code></pre>
                <button class="copy-code-btn" (click)="copyCode(backendConfigCode, $event)">Copy Snippet</button>
              </div>
            </div>

            <div class="doc-section">
              <h3>Pattern B: Optimistic vs. Backend-Confirmed (Pessimistic) Sync</h3>
              <p>
                Set <code>[optimisticUpdates]="false"</code> when your API enforces server-side state machines,
                concurrency checks (<code>card.version</code>), or audit logs. Add the card ID to
                <code>[syncingCardIds]</code> while awaiting the HTTP response so the card shows a live syncing pill:
              </p>
              <div class="code-wrapper">
                <pre><code>{{ pessimisticSyncCode }}</code></pre>
                <button class="copy-code-btn" (click)="copyCode(pessimisticSyncCode, $event)">Copy Snippet</button>
              </div>
            </div>

            <div class="doc-section">
              <h3>Pattern C: Agentic SDLC Webhook / Orchestrator Flow</h3>
              <p>
                Connect <code>(agentAction)</code> and <code>(approvalDecision)</code> to your backend agent runner
                (LangGraph, Temporal, GitHub Actions, etc.) and push updated <code>agentRun</code> /
                <code>report</code> state back into <code>cards</code> via SSE or WebSocket:
              </p>
              <div class="code-wrapper">
                <pre><code>{{ agenticBackendCode }}</code></pre>
                <button class="copy-code-btn" (click)="copyCode(agenticBackendCode, $event)">Copy Snippet</button>
              </div>
            </div>
          </div>
        }

        <!-- ===== API REFERENCE ===== -->
        @if (activeTab() === 'API Reference') {
          <div class="doc-panel">
            <h3>API Reference Documentation</h3>

            <div class="section-label">ngx-kanban Inputs</div>
            <div class="api-table-wrapper">
              <table class="api-table">
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Type</th>
                    <th>Default</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of inputs; track row.name) {
                    <tr>
                      <td class="api-name">{{ row.name }}</td>
                      <td class="api-type">{{ row.type }}</td>
                      <td class="api-default">{{ row.default }}</td>
                      <td>{{ row.description }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="section-label">ngx-kanban Outputs</div>
            <div class="api-table-wrapper">
              <table class="api-table">
                <thead>
                  <tr>
                    <th>Output Event</th>
                    <th>Payload Type</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of outputs; track row.name) {
                    <tr>
                      <td class="api-name">{{ row.name }}</td>
                      <td class="api-type">{{ row.type }}</td>
                      <td>{{ row.description }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="section-label">KanbanBoardConfig ([config]) Schema</div>
            <div class="api-table-wrapper">
              <table class="api-table">
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Type</th>
                    <th>Default</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of configFields; track row.name) {
                    <tr>
                      <td class="api-name">{{ row.name }}</td>
                      <td class="api-type">{{ row.type }}</td>
                      <td class="api-default">{{ row.default }}</td>
                      <td>{{ row.description }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="section-label">KanbanColumn Stage Fields</div>
            <div class="api-table-wrapper">
              <table class="api-table">
                <thead>
                  <tr>
                    <th>Field Name</th>
                    <th>Type</th>
                    <th>Default</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of columnFields; track row.name) {
                    <tr>
                      <td class="api-name">{{ row.name }}</td>
                      <td class="api-type">{{ row.type }}</td>
                      <td class="api-default">{{ row.default }}</td>
                      <td>{{ row.description }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            <div class="section-label">KanbanCard Model Fields</div>
            <div class="api-table-wrapper">
              <table class="api-table">
                <thead>
                  <tr>
                    <th>Field Name</th>
                    <th>Type</th>
                    <th>Default</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  @for (row of modelFields; track row.name) {
                    <tr>
                      <td class="api-name">{{ row.name }}</td>
                      <td class="api-type">{{ row.type }}</td>
                      <td class="api-default">{{ row.default }}</td>
                      <td>{{ row.description }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        overflow-y: auto;
      }

      .demo-page {
        padding: 24px 28px;
        max-width: 1480px;
        margin: 0 auto;
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 28px;
      }

      /* Page Header */
      .page-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 20px;
        padding-bottom: 24px;
        border-bottom: 2px solid rgba(226, 232, 240, 0.8);
      }
      .page-header-text h1 {
        margin: 0 0 8px;
        font-size: 28px;
        font-weight: 800;
        color: var(--text-primary);
        letter-spacing: -0.5px;
      }
      .page-header-text p {
        margin: 0;
        font-size: 14px;
        color: var(--text-secondary);
        line-height: 1.6;
        max-width: 750px;
      }
      .header-badges {
        display: flex;
        gap: 10px;
        flex-shrink: 0;
        flex-wrap: wrap;
      }

      /* Tabs Nav */
      .tab-nav {
        display: flex;
        gap: 0;
        border-bottom: 2px solid var(--border-color);
        overflow-x: auto;
        padding-bottom: 0;
      }
      .tab-btn {
        padding: 12px 20px;
        background: none;
        border: none;
        font-size: 14px;
        font-weight: 500;
        color: var(--text-secondary);
        cursor: pointer;
        border-bottom: 3px solid transparent;
        margin-bottom: -2px;
        font-family: inherit;
        transition: all 0.2s ease;
        white-space: nowrap;
      }
      .tab-btn:hover {
        color: var(--text-primary);
        background: rgba(79, 70, 229, 0.05);
      }
      .tab-btn.active {
        color: var(--primary-color);
        border-bottom-color: var(--primary-color);
        font-weight: 600;
        background: rgba(79, 70, 229, 0.04);
      }

      /* Tab Contents */
      .tab-content {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }
      .scenario-panel,
      .doc-panel {
        display: flex;
        flex-direction: column;
        gap: 20px;
        background: var(--bg-secondary);
        border: 1px solid var(--border-color);
        border-radius: 12px;
        padding: 24px;
        box-shadow: var(--shadow-sm);
      }

      .panel-desc-row {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 20px;
        flex-wrap: wrap;
      }
      .panel-desc-text h3 {
        margin: 0 0 6px;
        font-size: 18px;
        font-weight: 700;
        color: var(--text-primary);
      }
      .panel-desc-text p {
        margin: 0;
        font-size: 13px;
        color: var(--text-secondary);
        max-width: 700px;
        line-height: 1.5;
      }

      .panel-controls {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-wrap: wrap;
      }

      .action-btn {
        background: var(--bg-secondary);
        border: 1px solid var(--border-color);
        border-radius: 6px;
        padding: 7px 14px;
        font-size: 12px;
        font-weight: 600;
        color: var(--text-secondary);
        cursor: pointer;
        font-family: inherit;
        transition: all 0.15s ease;
      }
      .action-btn:hover {
        border-color: var(--primary-color);
        color: var(--primary-color);
        background: var(--primary-glow);
      }

      /* Demo Kanban Container height */
      .demo-kanban-container {
        height: 640px;
        border: 1px solid var(--border-color);
        border-radius: 12px;
        background: var(--border-light);
        padding: 12px;
      }
      .demo-kanban-container.dark {
        background: #090d16;
        border-color: #1e293b;
      }

      /* Event Logs */
      .log-panel {
        border: 1px solid var(--border-color);
        border-radius: 8px;
        overflow: hidden;
        background: var(--bg-secondary);
        display: flex;
        flex-direction: column;
        height: 160px;
      }
      .log-header {
        background: var(--border-light);
        padding: 10px 16px;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        color: var(--text-secondary);
        display: flex;
        justify-content: space-between;
        border-bottom: 1px solid var(--border-color);
        flex-shrink: 0;
      }
      .log-count {
        color: var(--primary-color);
      }
      .log-entries {
        flex: 1;
        overflow-y: auto;
        padding: 8px 16px;
        font-family: 'SF Mono', Consolas, Monaco, monospace;
        font-size: 12px;
        line-height: 1.6;
      }
      .log-line {
        padding: 3px 0;
        color: var(--text-secondary);
        border-bottom: 1px solid var(--border-light);
      }
      .log-line:last-child {
        border-bottom: none;
      }
      .log-empty {
        font-style: italic;
        color: var(--text-secondary);
        text-align: center;
        margin-top: 16px;
      }

      /* How to Use Section */
      .doc-section {
        margin-bottom: 32px;
      }
      .doc-section:last-child {
        margin-bottom: 0;
      }
      .doc-section h3 {
        font-size: 16px;
        font-weight: 700;
        margin: 0 0 8px;
        color: var(--text-primary);
      }
      .doc-section p {
        font-size: 13px;
        color: var(--text-secondary);
        margin: 0 0 12px;
      }

      .code-wrapper {
        position: relative;
        border-radius: 8px;
        overflow: hidden;
        border: 1px solid #2d3748;
      }
      .code-wrapper pre {
        margin: 0;
        background: #1e293b;
        color: #f8fafc;
        padding: 18px 24px;
        font-family: 'Fira Code', Consolas, Monaco, monospace;
        font-size: 13px;
        line-height: 1.6;
        overflow-x: auto;
      }
      .copy-code-btn {
        position: absolute;
        top: 10px;
        right: 10px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.15);
        border-radius: 4px;
        color: #f8fafc;
        padding: 4px 8px;
        font-size: 11px;
        cursor: pointer;
        font-family: inherit;
        transition: all 0.2s;
      }
      .copy-code-btn:hover {
        background: rgba(255, 255, 255, 0.18);
      }

      /* API Documentation Tables */
      .section-label {
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 1px;
        color: var(--text-secondary);
        border-bottom: 2px solid var(--border-color);
        padding-bottom: 6px;
        margin: 28px 0 12px;
      }
      .section-label:first-of-type {
        margin-top: 0;
      }

      .api-table-wrapper {
        overflow-x: auto;
        border: 1px solid var(--border-color);
        border-radius: 8px;
        box-shadow: var(--shadow-sm);
        margin-bottom: 20px;
      }
      .api-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .api-table thead tr {
        background: var(--border-light);
      }
      .api-table th {
        padding: 12px 16px;
        text-align: left;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        color: var(--text-secondary);
        border-bottom: 1px solid var(--border-color);
        white-space: nowrap;
      }
      .api-table td {
        padding: 12px 16px;
        border-bottom: 1px solid var(--border-light);
        color: var(--text-primary);
        vertical-align: top;
        line-height: 1.5;
      }
      .api-table tbody tr:last-child td {
        border-bottom: none;
      }
      .api-table tbody tr:hover td {
        background: rgba(79, 70, 229, 0.02);
      }
      .api-name {
        color: var(--primary-color) !important;
        font-family: monospace;
        font-weight: 700;
        white-space: nowrap;
      }
      .api-type {
        color: #8e44ad !important;
        font-family: monospace;
        white-space: nowrap;
      }
      .api-default {
        color: #ef4444;
        font-family: monospace;
        white-space: nowrap;
        font-weight: 500;
      }
      .active-ctrl {
        background: #4f46e5 !important;
        color: #fff !important;
        border-color: #4f46e5 !important;
      }
      .config-editor-panel {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 12px 14px;
        border-radius: 10px;
        border: 1px solid #cbd5e1;
        background: var(--bg-primary, #f8fafc);
      }
      .config-editor-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        font-size: 13px;
      }
      .config-editor-actions {
        display: flex;
        gap: 8px;
      }
      .config-json-textarea {
        width: 100%;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 12px;
        padding: 10px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #0f172a;
        color: #e2e8f0;
        box-sizing: border-box;
      }
      .config-json-err {
        font-size: 12px;
        color: #dc2626;
        font-weight: 600;
      }
      .doc-intro {
        font-size: 14px;
        color: var(--text-secondary);
        margin: 0 0 18px;
        line-height: 1.6;
      }
      .flow-diagram {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
        margin-bottom: 24px;
        padding: 16px;
        border-radius: 12px;
        border: 1px solid var(--border-color);
        background: var(--bg-primary, #f8fafc);
      }
      .flow-node {
        flex: 1 1 150px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 12px;
        border-radius: 10px;
        border: 1px solid var(--border-color);
        background: var(--bg-secondary, #fff);
        font-size: 12.5px;
      }
      .flow-node.highlight {
        border-color: #4f46e5;
        background: rgba(79, 70, 229, 0.06);
      }
      .flow-node small {
        font-size: 11px;
        color: var(--text-secondary);
        line-height: 1.4;
      }
      .flow-step {
        width: 20px;
        height: 20px;
        border-radius: 999px;
        background: #4f46e5;
        color: #fff;
        font-size: 11px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .flow-arrow {
        font-size: 18px;
        font-weight: 800;
        color: #4f46e5;
      }
    `,
  ],
})
export class KanbanDemoComponent {
  tabs = ['Interactive Board', 'Backend & Data Flow', 'How to Use', 'API Reference'];
  activeTab = signal('Interactive Board');
  logs = signal<string[]>([]);
  boardTheme = signal<'light' | 'dark'>('light');
  boardMode = signal<'agile' | 'agentic'>('agentic');
  showSwimlanes = signal(false);
  syncMode = signal<'optimistic' | 'pessimistic'>('optimistic');
  enforceRules = signal(false);
  simulateApiError = signal(false);
  syncingCardIds = signal<string[]>([]);
  syncError = signal<string | null>(null);
  showConfigEditor = signal(false);
  configJsonDraft = signal('');
  configJsonError = signal<string | null>(null);

  private readonly defaultBoardConfig: KanbanBoardConfig = {
    boardId: 'enterprise-sdlc',
    title: 'Enterprise SDLC Pipeline',
    workItemTypes: DEFAULT_WORK_ITEM_TYPES,
    customFields: [
      { key: 'environment', label: 'Env', type: 'select', options: ['Dev', 'Staging', 'Prod'], showOnCard: true },
      { key: 'costCenter', label: 'Cost Center', type: 'text', placeholder: 'e.g. PLAT-101', showOnCard: false },
      { key: 'securitySignoff', label: 'Sec Sign-off', type: 'boolean', showOnCard: true },
    ],
    suggestedTags: ['auth', 'security', 'performance', 'api', 'ui', 'agentic'],
    permissions: {
      canCreateCard: true,
      canEditCard: true,
      canDeleteCard: true,
      canDragCards: true,
      canManageStages: true,
      canApprove: true,
      canRunAgents: true,
    },
    rules: {
      enforceTransitions: false,
      preventBlockedAdvance: false,
      requireApprovalBeforeAdvance: false,
    },
    features: {
      showToolbar: true,
      showSearch: true,
      showFilters: true,
      showQuickCreate: true,
      showListView: true,
      showAnalytics: true,
      allowExport: true,
      allowBulkActions: true,
    },
  };

  boardConfig = signal<KanbanBoardConfig>(structuredClone(this.defaultBoardConfig));

  swimlanes: KanbanSwimlane[] = [
    { id: 'lane-core', title: 'Core Platform', description: 'Architecture & runtime reliability tasks' },
    { id: 'lane-ui', title: 'UI & Experience', description: 'Theming, components & accessibility' },
  ];

  // Columns Configuration
  columns: KanbanColumn[] = [
    { id: 'col-backlog', title: 'Product Backlog', color: '#6c757d' },
    { id: 'col-todo', title: 'To Do', color: '#38bdf8' },
    { id: 'col-progress', title: 'In Progress', color: '#fbbf24', wipLimit: 3 },
    { id: 'col-review', title: 'In Review', color: '#a78bfa' },
    { id: 'col-done', title: 'Completed', color: '#34d399' },
  ];

  activeColumns = signal<KanbanColumn[]>(DEFAULT_AGENTIC_SDLC_COLUMNS);

  // Cards Configuration
  cards = signal<KanbanCard[]>([]);
  streamingDemoActive = signal(false);
  private readonly destroyRef = inject(DestroyRef);
  private streamTimer: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.configJsonDraft.set(JSON.stringify(this.boardConfig(), null, 2));
    this.resetBoard();
    this.destroyRef.onDestroy(() => this.stopAgentStream());
  }

  simulateAgentStream(): void {
    if (this.streamingDemoActive()) {
      this.stopAgentStream();
      return;
    }
    const targetId = this.cards().find(c => c.id === 'sdlc-103')?.id ?? this.cards()[0]?.id;
    if (!targetId) return;

    const steps: {
      level: 'info' | 'tool' | 'diff' | 'warn';
      toolName?: string;
      message: string;
      tokens: number;
      cost: number;
    }[] = [
      { level: 'info', message: 'Initializing sandbox worker (run-stream-live)...', tokens: 600, cost: 0.002 },
      {
        level: 'tool',
        toolName: 'git_checkout',
        message: 'Synced feat/sdlc-103-virtual-grid at HEAD',
        tokens: 850,
        cost: 0.003,
      },
      {
        level: 'tool',
        toolName: 'playwright_e2e',
        message: 'Running 50,000-row virtual scroll benchmark (target < 16ms)...',
        tokens: 1400,
        cost: 0.005,
      },
      {
        level: 'diff',
        toolName: 'patch_check',
        message: 'Confirmed overscan buffer keeps p99 frame time at 11.4ms',
        tokens: 1200,
        cost: 0.004,
      },
      {
        level: 'info',
        message: 'All E2E assertions green (6/6 passed, 95% coverage). Ready to merge!',
        tokens: 950,
        cost: 0.003,
      },
    ];

    let stepIdx = 0;
    this.streamingDemoActive.set(true);
    this.cards.update(list =>
      list.map(c =>
        c.id === targetId
          ? {
              ...c,
              agentRun: {
                agentName: c.agentRun?.agentName || 'QA Testing Agent',
                ...c.agentRun,
                status: 'running',
                lastRunAt: new Date(),
              },
            }
          : c
      )
    );
    this.logEvent(`▶ Live stream started on ${targetId} — open the card's "Agent & Logs" tab to watch.`);

    this.streamTimer = setInterval(() => {
      const step = steps[stepIdx++];
      if (!step) {
        this.cards.update(list =>
          list.map(c =>
            c.id === targetId && c.agentRun
              ? {
                  ...c,
                  agentRun: {
                    ...c.agentRun,
                    status: 'passed',
                    confidencePct: 96,
                    report: {
                      total: 6,
                      passed: 6,
                      failed: 0,
                      coveragePct: 95,
                      summary: 'Live streaming run completed with zero regressions.',
                      generatedAt: new Date(),
                    },
                  },
                }
              : c
          )
        );
        this.logEvent(`✓ Live stream completed on ${targetId}.`);
        this.stopAgentStream();
        return;
      }

      this.cards.update(list =>
        list.map(c => {
          if (c.id !== targetId) return c;
          const prev = c.agentRun ?? { agentName: 'QA Testing Agent', status: 'running' as const };
          return {
            ...c,
            agentRun: {
              ...prev,
              status: 'running',
              tokensUsed: (prev.tokensUsed ?? 0) + step.tokens,
              costUsd: Number(((prev.costUsd ?? 0) + step.cost).toFixed(4)),
              durationMs: (prev.durationMs ?? 0) + 550,
              logs: [
                ...(prev.logs ?? []),
                {
                  id: `stream-${Date.now()}-${stepIdx}`,
                  timestamp: new Date(),
                  level: step.level,
                  toolName: step.toolName,
                  message: step.message,
                },
              ],
            },
          };
        })
      );
    }, 650);
  }

  private stopAgentStream(): void {
    if (this.streamTimer) {
      clearInterval(this.streamTimer);
      this.streamTimer = null;
    }
    this.streamingDemoActive.set(false);
  }

  toggleSyncMode(): void {
    const next = this.syncMode() === 'optimistic' ? 'pessimistic' : 'optimistic';
    this.syncMode.set(next);
    this.syncError.set(null);
    this.logEvent(
      next === 'pessimistic'
        ? '🌐 Switched to Backend-Confirmed mode (simulated 500ms REST API with [syncingCardIds]).'
        : '⚡ Switched to Optimistic UI mode (instant client updates + background emit).'
    );
  }

  toggleEnforceRules(enabled: boolean): void {
    this.enforceRules.set(enabled);
    this.boardConfig.update(cfg => ({
      ...cfg,
      rules: {
        ...cfg.rules,
        preventBlockedAdvance: enabled,
        requireApprovalBeforeAdvance: enabled,
      },
    }));
    this.configJsonDraft.set(JSON.stringify(this.boardConfig(), null, 2));
    this.logEvent(`Rules engine ${enabled ? 'ENABLED' : 'DISABLED'} (blocks advancing blocked or unapproved items).`);
  }

  toggleJsonConfig(): void {
    const next = !this.showConfigEditor();
    this.showConfigEditor.set(next);
    if (next) {
      this.configJsonDraft.set(JSON.stringify(this.boardConfig(), null, 2));
      this.configJsonError.set(null);
    }
  }

  applyJsonConfig(): void {
    try {
      const parsed = JSON.parse(this.configJsonDraft()) as KanbanBoardConfig;
      this.boardConfig.set(parsed);
      this.configJsonError.set(null);
      this.logEvent('Applied custom JSON [config] dynamically to board.');
    } catch (err) {
      this.configJsonError.set(err instanceof Error ? err.message : 'Unable to parse JSON');
    }
  }

  resetJsonConfig(): void {
    const fresh = structuredClone(this.defaultBoardConfig);
    this.boardConfig.set(fresh);
    this.configJsonDraft.set(JSON.stringify(fresh, null, 2));
    this.configJsonError.set(null);
    this.enforceRules.set(false);
    this.logEvent('Reset dynamic [config] JSON to defaults.');
  }

  private simulateBackendCommit(cardId: string, label: string, apply: () => void): void {
    this.syncError.set(null);
    this.syncingCardIds.update(ids => (ids.includes(cardId) ? ids : [...ids, cardId]));
    setTimeout(() => {
      this.syncingCardIds.update(ids => ids.filter(id => id !== cardId));
      if (this.simulateApiError()) {
        const msg = `HTTP 409 Conflict: Failed to persist "${label}" (simulated backend error). State unchanged.`;
        this.syncError.set(msg);
        this.logEvent(`❌ ${msg}`);
        return;
      }
      apply();
      this.logEvent(`✅ Server confirmed: ${label}`);
    }, 500);
  }

  switchBoardPreset(mode: 'agile' | 'agentic'): void {
    this.boardMode.set(mode);
    this.activeColumns.set(mode === 'agentic' ? DEFAULT_AGENTIC_SDLC_COLUMNS : this.columns);
    this.resetBoard();
  }

  resetBoard(): void {
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    const overdueDate = new Date();
    overdueDate.setDate(today.getDate() - 3);

    if (this.boardMode() === 'agentic') {
      this.cards.set([
        {
          id: 'sdlc-101',
          key: 'SDLC-101',
          itemType: 'story',
          title: 'Multi-tenant SSO login & audit webhook',
          description: 'User story submitted by PM. Ready for Story Refiner Agent to add acceptance criteria.',
          columnId: 'sdlc-refine',
          swimlaneId: 'lane-core',
          epicName: 'Enterprise Identity',
          epicColor: '#6366f1',
          priority: 'high',
          storyPoints: 5,
          loggedHours: 2.5,
          tags: ['auth', 'sso'],
          customFields: { environment: 'Staging', securitySignoff: true },
          assignee: { name: 'Story Refiner Agent', initials: 'SR' },
          acceptanceCriteria: [
            'Support SAML 2.0 & OIDC IdP discovery per tenant slug',
            'Emit signed audit webhook on login success/failure',
          ],
          agentRun: { agentName: 'Story Refiner Agent', status: 'idle', iteration: 1 },
          subtasks: [
            {
              id: 'sub-1',
              title: 'Validate SAML & OIDC discovery endpoints',
              done: false,
              status: 'in-progress',
              assignee: 'SR',
              priority: 'high',
              kind: 'checklist',
              estimateHours: 2,
            },
          ],
          links: [{ id: 'lnk-1', label: 'PRD Spec', url: 'https://example.com/prd-sso' }],
          activityLog: [
            { id: 'a-1', actor: 'Product Owner', actorType: 'human', action: 'Created user story', timestamp: today },
          ],
        },
        {
          id: 'sdlc-102',
          key: 'SDLC-102',
          itemType: 'story',
          title: 'Streaming token usage meter in AI Chat',
          description: 'Acceptance criteria drafted by Story Refiner Agent. Waiting for BA sign-off.',
          columnId: 'sdlc-ba-approval',
          swimlaneId: 'lane-ui',
          priority: 'medium',
          storyPoints: 3,
          tags: ['ai-suite', 'telemetry'],
          assignee: { name: 'Business Analyst', initials: 'BA' },
          approvalGate: { role: 'Business Analyst', status: 'pending' },
          agentRun: {
            agentName: 'Story Refiner Agent',
            status: 'awaiting-approval',
            runId: 'run-ref-8841',
            model: 'claude-sonnet-4',
            durationMs: 4200,
            tokensUsed: 6420,
            costUsd: 0.031,
            confidencePct: 92,
            iteration: 1,
            maxIterations: 3,
            summary: 'Refined user story into 4 testable acceptance criteria and flagged SSE edge cases.',
            artifacts: [
              {
                id: 'art-spec-1',
                kind: 'spec',
                title: 'Refined Acceptance Criteria Spec',
                preview:
                  'Given an active SSE stream\nWhen each token chunk arrives\nThen update prompt/completion token counters without layout shift.\n\nEdge case: show cached estimate if stream aborts mid-response.',
              },
            ],
            logs: [
              { id: 'lg-1', timestamp: today, level: 'info', message: 'Loaded story context from backlog (SDLC-102)' },
              {
                id: 'lg-2',
                timestamp: today,
                level: 'tool',
                toolName: 'repo_search',
                message: 'Scanned projects/ngx-core-components/ai/ai-chat for token emitters',
              },
              {
                id: 'lg-3',
                timestamp: today,
                level: 'info',
                message: 'Generated 4 AC criteria; routed to BA Approval',
              },
            ],
          },
          activityLog: [
            {
              id: 'a-2',
              actor: 'Story Refiner Agent',
              actorType: 'agent',
              action: 'Added 4 AC criteria & moved to BA Approval',
              timestamp: today,
            },
          ],
        },
        {
          id: 'sdlc-103',
          key: 'SDLC-103',
          itemType: 'agent-task',
          title: 'Virtual scroll optimization for 50k grid rows',
          description: 'PR #412 ready for Testing & QA Agent execution. Click Run QA or Bug to test failure loop!',
          columnId: 'sdlc-testing',
          swimlaneId: 'lane-core',
          priority: 'high',
          storyPoints: 8,
          tags: ['grid', 'performance'],
          assignee: { name: 'QA Testing Agent', initials: 'QA' },
          agentRun: {
            agentName: 'QA Testing Agent',
            status: 'idle',
            runId: 'run-qa-9012',
            model: 'gemini-2.5-pro',
            durationMs: 18400,
            tokensUsed: 24800,
            costUsd: 0.084,
            confidencePct: 89,
            branchName: 'feat/sdlc-103-virtual-grid',
            prUrl: 'https://github.com/prajaktadube/ngx-core-components/pull/412',
            prStatus: 'approved',
            iteration: 2,
            maxIterations: 3,
            summary: 'Coding Agent patched row recycling window; awaiting automated QA regression run.',
            artifacts: [
              {
                id: 'art-diff-1',
                kind: 'diff',
                title: 'data-grid-viewport.patch (+42 / -19)',
                preview:
                  '@@ -112,7 +112,9 @@ export class DataGridViewport {\n-  visibleRows = computed(() => this.rows().slice(start, end));\n+  visibleRows = computed(() => {\n+    const buffer = this.overscanRows();\n+    return this.rows().slice(Math.max(0, start - buffer), end + buffer);\n+  });',
              },
              {
                id: 'art-pr-1',
                kind: 'pr',
                title: 'PR #412: Virtual scroll frame-budget optimization',
                url: 'https://github.com/prajaktadube/ngx-core-components/pull/412',
              },
            ],
            logs: [
              { id: 'lg-10', timestamp: today, level: 'info', message: 'Checked out feat/sdlc-103-virtual-grid' },
              {
                id: 'lg-11',
                timestamp: today,
                level: 'diff',
                message: 'Applied patch to data-grid-viewport.component.ts (+42/-19)',
              },
              {
                id: 'lg-12',
                timestamp: today,
                level: 'tool',
                toolName: 'karma_runner',
                message: 'Previous run: 519/520 passed (1 scroll-position assertion flaked)',
              },
            ],
            runHistory: [
              {
                id: 'rh-1',
                agentName: 'Coding Agent',
                iteration: 1,
                status: 'passed',
                model: 'claude-sonnet-4',
                durationMs: 28100,
                tokensUsed: 18400,
                costUsd: 0.062,
                summary: 'Initial viewport recycling implementation & PR opened.',
                finishedAt: new Date(today.getTime() - 3600000),
              },
              {
                id: 'rh-2',
                agentName: 'QA Testing Agent',
                iteration: 1,
                status: 'failed',
                model: 'gemini-2.5-pro',
                durationMs: 14200,
                tokensUsed: 9600,
                costUsd: 0.028,
                summary: 'Caught PageDown focus loss at row 49,950.',
                finishedAt: new Date(today.getTime() - 1800000),
              },
            ],
          },
          subtasks: [
            {
              id: 'tc-1',
              title: 'Render 50,000 rows under 16ms frame budget',
              done: false,
              kind: 'test-case',
              testResult: 'pending',
              estimateHours: 1.5,
            },
            {
              id: 'tc-2',
              title: 'Keyboard PageDown focus retention',
              done: false,
              kind: 'test-case',
              testResult: 'pending',
              estimateHours: 1,
            },
          ],
        },
        {
          id: 'sdlc-104',
          key: 'SDLC-104',
          itemType: 'bug',
          title: 'Fix Safari date-picker popup clipping on scroll',
          description: 'Coding Agent hit a test assertion failure on iteration 3/3. Inspect logs & click Retry.',
          columnId: 'sdlc-coding',
          swimlaneId: 'lane-ui',
          priority: 'high',
          storyPoints: 5,
          tags: ['overlay', 'safari'],
          assignee: { name: 'Coding Agent', initials: 'CA' },
          agentRun: {
            agentName: 'Coding Agent',
            status: 'failed',
            runId: 'run-code-7731',
            model: 'claude-sonnet-4',
            durationMs: 22600,
            tokensUsed: 15100,
            costUsd: 0.049,
            confidencePct: 48,
            iteration: 3,
            maxIterations: 3,
            errorMessage: 'Expected popup top offset >= 8px on Safari viewport resize, received -14px.',
            logs: [
              { id: 'lg-20', timestamp: today, level: 'info', message: 'Reproducing clipping bug in headless WebKit' },
              {
                id: 'lg-21',
                timestamp: today,
                level: 'warn',
                message: 'Iteration limit reached (3/3) — human intervention recommended',
              },
              {
                id: 'lg-22',
                timestamp: today,
                level: 'error',
                message: 'AssertionError: expected -14 to be at least 8 in date-picker.spec.ts:142',
              },
            ],
          },
        },
        {
          id: 'sdlc-105',
          key: 'SDLC-105',
          itemType: 'story',
          title: 'OAuth2 SAML SSO enterprise connector',
          description: 'Awaiting IdP sandbox credentials before Architect Agent can validate token exchange.',
          columnId: 'sdlc-architect',
          swimlaneId: 'lane-core',
          priority: 'high',
          storyPoints: 13,
          blocked: true,
          blockedReason: 'Waiting for Okta tenant keys',
          tags: ['security', 'sso'],
          assignee: { name: 'Architect Agent', initials: 'AA' },
        },
      ]);
      this.logEvent(
        'Agentic SDLC Pipeline loaded (Story -> Refiner -> BA -> Architect -> Coding -> PR -> QA -> Merge).'
      );
      return;
    }

    this.cards.set([
      {
        id: 'c1',
        title: 'Define API signature for User auth',
        description: 'Detail endpoints for signup, signin, token refresh, and signout flows.',
        columnId: 'col-backlog',
        swimlaneId: 'lane-core',
        priority: 'high',
        storyPoints: 5,
        tags: ['auth', 'backend'],
        customFields: { environment: 'Dev', securitySignoff: false },
        assignee: { name: 'Sarah Connor', initials: 'SC' },
        subtasks: [
          { id: 's1', title: 'Draft OpenAPI JWT contract', done: true },
          { id: 's2', title: 'Review refresh token rotation', done: false },
        ],
        links: [{ id: 'l1', label: 'RFC Auth Spec', url: 'https://example.com/rfc-auth' }],
        comments: [
          {
            id: 'cm1',
            author: 'Sarah Connor',
            initials: 'SC',
            text: 'Added PKCE flow notes for public SPA clients.',
            createdAt: new Date(today.getTime() - 7200000),
          },
        ],
      },
      {
        id: 'c2',
        title: 'Write unit tests for Router outlet',
        description: 'Verify dynamic routing activation and nested route child outlets.',
        columnId: 'col-todo',
        swimlaneId: 'lane-core',
        priority: 'medium',
        storyPoints: 3,
        tags: ['routing', 'testing'],
        dueDate: tomorrow,
        assignee: { name: 'Alex Murphy', initials: 'AM' },
        attachments: [{ id: 'at1', name: 'router-coverage.json', size: 18420 }],
      },
      {
        id: 'c3',
        title: 'Implement Dark Mode CSS Variables',
        description: 'Design responsive slate-900 background overrides and typography tokens.',
        columnId: 'col-progress',
        swimlaneId: 'lane-ui',
        priority: 'high',
        tags: ['styles', 'theming'],
        dueDate: today,
        assignee: { name: 'Neo Reeves', initials: 'NR' },
      },
      {
        id: 'c4',
        title: 'Review Kanban Board Drag Enter lag',
        description: 'Check requestAnimationFrame triggers and pointer event latency indicators.',
        columnId: 'col-review',
        swimlaneId: 'lane-ui',
        priority: 'high',
        tags: ['performance', 'drag-drop'],
        dueDate: overdueDate,
        assignee: { name: 'Sarah Connor', initials: 'SC' },
      },
      {
        id: 'c5',
        title: 'Draft landing page wireframes',
        description: 'Mockup landing hero section and visual statistical metrics grid.',
        columnId: 'col-done',
        swimlaneId: 'lane-ui',
        priority: 'low',
        tags: ['design', 'UX'],
        assignee: { name: 'Alex Murphy', initials: 'AM' },
      },
    ]);
    this.logEvent('Board state reset to default mock tasks.');
  }

  clearLogs(): void {
    this.logs.set([]);
  }

  private logEvent(msg: string): void {
    const time = new Date().toLocaleTimeString('en-US', { hour12: false });
    this.logs.update(logs => [`[${time}] ${msg}`, ...logs.slice(0, 24)]);
  }

  // Events Handlers
  onCardMoved(event: KanbanCardMoveEvent): void {
    const cols = this.activeColumns();
    const card = this.cards().find(c => c.id === event.cardId);
    const fromCol = cols.find(c => c.id === event.fromColumnId);
    const toCol = cols.find(c => c.id === event.toColumnId);
    const label = `"${card?.title || event.cardId}" [${fromCol?.title || event.fromColumnId}] ➔ [${toCol?.title || event.toColumnId}]`;

    if (this.syncMode() === 'pessimistic') {
      this.simulateBackendCommit(event.cardId, `Move ${label}`, () => {
        this.cards.update(list =>
          list.map(c =>
            c.id === event.cardId ? { ...c, columnId: event.toColumnId, version: (c.version ?? 1) + 1 } : c
          )
        );
      });
      return;
    }

    this.logEvent(`Card moved: ${label}`);
  }

  onCardMoveRejected(event: KanbanMoveRejectedEvent): void {
    this.logEvent(`🚫 Move rejected (${event.reason}): ${event.message || event.cardId}`);
  }

  onCardClicked(card: KanbanCard): void {
    this.logEvent(`Card Clicked: "${card.title}" (${card.priority || 'no'} priority)`);
  }

  onCardAdded(event: { columnId: string; title: string; card: KanbanCard }): void {
    const col = this.activeColumns().find(c => c.id === event.columnId);
    if (this.syncMode() === 'pessimistic') {
      this.simulateBackendCommit(event.card.id, `Create "${event.title}"`, () => {
        this.cards.update(list => [...list, event.card]);
      });
      return;
    }
    this.logEvent(`Card Created: "${event.title}" inside [${col?.title || event.columnId}] column.`);
  }

  onCardDeleted(cardId: string): void {
    if (this.syncMode() === 'pessimistic') {
      this.simulateBackendCommit(cardId, `Delete "${cardId}"`, () => {
        this.cards.update(list => list.filter(c => c.id !== cardId));
      });
      return;
    }
    this.logEvent(`Card Deleted: ID "${cardId}" removed from board state.`);
  }

  onCardUpdated(card: KanbanCard): void {
    if (this.syncMode() === 'pessimistic') {
      this.simulateBackendCommit(card.id, `Update "${card.title}"`, () => {
        this.cards.update(list =>
          list.map(c => (c.id === card.id ? { ...card, version: (card.version ?? 1) + 1 } : c))
        );
      });
      return;
    }
    this.logEvent(
      `Card Updated: "${card.title}" (${(card.comments || []).length} comments, ${(card.tags || []).length} tags)`
    );
  }

  onColumnsChange(next: KanbanColumn[]): void {
    if (this.syncMode() === 'pessimistic') {
      this.logEvent(`Columns layout update emitted (${next.length} stages) — persist via PUT /api/boards/:id/columns`);
      return;
    }
    this.activeColumns.set(next);
  }

  onStageAdded(stage: KanbanColumn): void {
    this.logEvent(`Stage Added: "${stage.title}"`);
  }

  onStageUpdated(stage: KanbanColumn): void {
    this.logEvent(`Stage Updated: "${stage.title}"`);
  }

  onStageDeleted(stageId: string): void {
    this.logEvent(`Stage Deleted: "${stageId}"`);
  }

  onAgentAction(evt: { card: KanbanCard; stage: KanbanColumn; action: KanbanAgentActionType }): void {
    this.logEvent(
      `🤖 Agent "${evt.stage.agentName || evt.stage.title}" triggered (${evt.action}) on ${evt.card.key || evt.card.title}`
    );
  }

  onApprovalDecision(evt: { card: KanbanCard; stage: KanbanColumn; decision: 'approved' | 'rejected' }): void {
    this.logEvent(
      `🛡️ ${evt.stage.approverRole || 'Reviewer'} ${evt.decision.toUpperCase()} "${evt.card.key || evt.card.title}"`
    );
  }

  onBulkAction(evt: KanbanBulkActionEvent): void {
    this.logEvent(
      `📦 Bulk ${evt.action.toUpperCase()} on ${evt.cardIds.length} card(s)${evt.value ? ` -> ${evt.value}` : ''}`
    );
  }

  onBoardExport(evt: KanbanBoardExportEvent): void {
    this.logEvent(`↓ Exported ${evt.cards.length} cards as ${evt.format.toUpperCase()}.`);
  }

  // Code copy helpers
  copyCode(text: string, event: MouseEvent): void {
    navigator.clipboard.writeText(text).then(() => {
      const btn = event.target as HTMLButtonElement;
      const original = btn.innerText;
      btn.innerText = 'Copied!';
      btn.style.background = '#27ae60';
      btn.style.borderColor = '#27ae60';
      setTimeout(() => {
        btn.innerText = original;
        btn.style.background = '';
        btn.style.borderColor = '';
      }, 1500);
    });
  }

  // Code snippets for docs
  importCode = `import { Component } from '@angular/core';
import { KanbanComponent } from 'ngx-core-components/views';

@Component({
  selector: 'app-my-board',
  standalone: true,
  imports: [KanbanComponent],
  templateUrl: './my-board.component.html',
})
export class MyBoardComponent {}`;

  templateCode = `<ngx-kanban
  [columns]="columns"
  [cards]="cards"
  (cardMoved)="onCardMoved($event)"
  (cardClicked)="onCardClicked($event)"
  (cardAdded)="onCardAdded($event)"
  (cardDeleted)="onCardDeleted($event)"
/>`;

  bindCode = `import { Component, DestroyRef, inject, signal } from '@angular/core';
import { KanbanColumn, KanbanCard } from 'ngx-core-components/views';

@Component({ ... })
export class MyBoardComponent {
  columns: KanbanColumn[] = [
    { id: 'todo', title: 'To Do', color: '#38bdf8' },
    { id: 'progress', title: 'In Progress', color: '#fbbf24' },
    { id: 'done', title: 'Done', color: '#34d399' }
  ];

  cards = signal<KanbanCard[]>([
    { id: 'c1', title: 'Design Mockups', columnId: 'todo', priority: 'high' }
  ]);

  onCardMoved(event: any) {
    console.log('Card moved', event);
  }
}`;

  backendConfigCode = `// GET /api/boards/enterprise-sdlc
{
  "columns": [
    {
      "id": "ba-approval",
      "title": "BA Approval",
      "stageKind": "approval",
      "approverRole": "Business Analyst",
      "allowedToColumnIds": ["architect", "refine"],
      "requiredFields": ["acceptanceCriteria", "assignee"]
    }
  ],
  "config": {
    "boardId": "enterprise-sdlc",
    "workItemTypes": [
      { "id": "story", "label": "Story", "icon": "📖", "color": "#3b82f6" },
      { "id": "incident", "label": "Incident", "icon": "🚨", "color": "#ef4444" }
    ],
    "customFields": [
      { "key": "environment", "label": "Env", "type": "select", "options": ["Dev", "Staging", "Prod"], "showOnCard": true },
      { "key": "costCenter", "label": "Cost Center", "type": "text", "required": false },
      { "key": "securitySignoff", "label": "Sec Sign-off", "type": "boolean", "showOnCard": true }
    ],
    "permissions": {
      "canCreateCard": true,
      "canDragCards": true,
      "canDeleteCard": false,
      "canManageStages": false,
      "canApprove": true
    },
    "rules": {
      "enforceTransitions": true,
      "preventBlockedAdvance": true,
      "requireApprovalBeforeAdvance": true
    }
  }
}`;

  pessimisticSyncCode = `<ngx-kanban
  [columns]="columns()"
  [cards]="cards()"
  [config]="boardConfig()"
  [loading]="loading()"
  [syncingCardIds]="syncingIds()"
  [errorMessage]="syncError()"
  [optimisticUpdates]="false"
  (cardMoved)="persistMove($event)"
  (cardMoveRejected)="toast($event.message)"
/>

persistMove(evt: KanbanCardMoveEvent): void {
  const card = this.cards().find(c => c.id === evt.cardId);
  this.syncingIds.update(ids => [...ids, evt.cardId]);
  this.http.patch<KanbanCard>(\`/api/cards/\${evt.cardId}/move\`, {
    toColumnId: evt.toColumnId,
    toIndex: evt.toIndex,
    expectedVersion: card?.version,
  }).subscribe({
    next: saved => {
      this.cards.update(list => list.map(c => (c.id === saved.id ? saved : c)));
      this.syncingIds.update(ids => ids.filter(id => id !== evt.cardId));
    },
    error: err => {
      this.syncError.set(err.error?.message || 'Move rejected by server.');
      this.syncingIds.update(ids => ids.filter(id => id !== evt.cardId));
    },
  });
}`;

  agenticBackendCode = `onAgentAction(evt: { card: KanbanCard; stage: KanbanColumn; action: KanbanAgentActionType }): void {
  // action: 'run' | 'retry' | 'pause' | 'resume' | 'cancel' | 'rollback' | 'fail-bug'
  this.syncingIds.update(ids => [...ids, evt.card.id]);
  this.http.post<KanbanCard>(\`/api/agents/\${evt.stage.id}/\${evt.action}\`, {
    cardId: evt.card.id,
    runId: evt.card.agentRun?.runId,
    agentName: evt.stage.agentName,
  }).subscribe(updatedCard => {
    this.cards.update(list => list.map(c => (c.id === updatedCard.id ? updatedCard : c)));
    this.syncingIds.update(ids => ids.filter(id => id !== evt.card.id));
  });
}`;

  // API Reference Data
  inputs: ApiRow[] = [
    {
      name: 'columns',
      type: 'KanbanColumn[]',
      default: '[]',
      description: 'Ordered stage/column definitions (supports stageKind, WIP, transition matrix, requiredFields).',
    },
    {
      name: 'cards',
      type: 'KanbanCard[]',
      default: '[]',
      description: 'Work item records mapped to columns and swimlanes.',
    },
    {
      name: 'swimlanes',
      type: 'KanbanSwimlane[]',
      default: '[]',
      description: 'Optional horizontal collapsible swimlane rows.',
    },
    {
      name: 'config',
      type: 'Partial<KanbanBoardConfig> | null',
      default: 'null',
      description:
        'Backend-driven board config: customFields, workItemTypes, permissions (RBAC), rules, features, suggestedTags.',
    },
    {
      name: 'loading',
      type: 'boolean',
      default: 'false',
      description: 'Displays an inline backend loading banner while fetching initial board data.',
    },
    {
      name: 'syncingCardIds',
      type: 'string[]',
      default: '[]',
      description: 'Marks cards waiting for backend API confirmation with a syncing status pill.',
    },
    {
      name: 'errorMessage',
      type: 'string | null',
      default: 'null',
      description: 'Displays an inline dismissible error alert banner (e.g., HTTP 409 conflict / validation failure).',
    },
    {
      name: 'optimisticUpdates',
      type: 'boolean',
      default: 'true',
      description: 'Set false for pessimistic server-confirmed REST/WebSocket flows.',
    },
    {
      name: 'viewMode',
      type: "model<'board' | 'list' | 'analytics'>",
      default: "'board'",
      description: 'Two-way signal binding switching Board, Backlog List table, and Analytics dashboard views.',
    },
    {
      name: 'groupBy',
      type: "model<'none' | 'itemType' | 'priority' | 'assignee'>",
      default: "'none'",
      description: 'Dynamic client-side swimlane grouping when explicit swimlanes are not provided.',
    },
    {
      name: 'theme',
      type: "'light' | 'dark'",
      default: "'light'",
      description: 'Switches board surface palette between light and dark themes.',
    },
    {
      name: 'showToolbar',
      type: 'boolean',
      default: 'true',
      description: 'Toggles quick toolbar (overridden by config.features.showToolbar).',
    },
    { name: 'showSearch', type: 'boolean', default: 'true', description: 'Toggles live search input.' },
    {
      name: 'showFilters',
      type: 'boolean',
      default: 'true',
      description: 'Toggles priority, assignee, tag, item type, blocked, and groupBy filters.',
    },
    {
      name: 'showBottomAddButton',
      type: 'boolean',
      default: 'true',
      description: 'Shows inline + Add Card trigger at the bottom of each column.',
    },
    {
      name: 'collapsibleColumns',
      type: 'boolean',
      default: 'true',
      description: 'Enables collapsing columns into compact vertical rails.',
    },
    {
      name: 'allowStageManagement',
      type: 'boolean',
      default: 'true',
      description: 'Enables + Add Stage and stage settings editor (also gated by config.permissions.canManageStages).',
    },
    {
      name: 'dragHandleOnly',
      type: 'boolean',
      default: 'false',
      description: 'Restricts dragging to the card grip handle button.',
    },
    {
      name: 'allowSameColumnReorder',
      type: 'boolean',
      default: 'true',
      description: 'Allows drag reordering within the same column.',
    },
    {
      name: 'enableCardDetails',
      type: 'boolean',
      default: 'true',
      description: 'Opens the Jira/ADO detail drawer on card click.',
    },
    {
      name: 'asyncAgentDelayMs',
      type: 'number',
      default: '0',
      description: 'Optional delay simulating async agent execution in optimistic demo mode.',
    },
    {
      name: 'currentUser',
      type: 'string',
      default: "'You'",
      description: 'Actor label attributed to comments and audit activity log entries.',
    },
    {
      name: 'cardTemplate',
      type: 'ContentChild<TemplateRef>',
      default: 'n/a',
      description: 'Custom #cardTemplate slot receiving $implicit (card), column, and index.',
    },
  ];

  outputs: ApiRow[] = [
    {
      name: '(cardMoved)',
      type: 'KanbanCardMoveEvent',
      default: '',
      description:
        'Fired when a card moves across stages/swimlanes or reorders (cardId, fromColumnId, toColumnId, fromIndex, toIndex).',
    },
    {
      name: '(cardMoveRejected)',
      type: 'KanbanMoveRejectedEvent',
      default: '',
      description:
        'Fired when a move is blocked (reason: wip-limit | workflow-rule | blocked | approval-required | permission | validation, message).',
    },
    { name: '(cardClicked)', type: 'KanbanCard', default: '', description: 'Emits the clicked card instance.' },
    {
      name: '(cardAdded)',
      type: '{ columnId, title, swimlaneId?, card }',
      default: '',
      description: 'Emits newly created card payload from inline or quick-create forms (and Spawn Bug).',
    },
    {
      name: '(cardUpdated)',
      type: 'KanbanCard',
      default: '',
      description:
        'Emits full updated card whenever fields, customFields, subtasks, comments, tags, links, or agent runs change.',
    },
    { name: '(cardDeleted)', type: 'string', default: '', description: 'Emits the deleted card ID.' },
    {
      name: '(columnsChange)',
      type: 'KanbanColumn[]',
      default: '',
      description: 'Emits updated ordered columns array after stage add/edit/reorder/delete.',
    },
    { name: '(stageAdded)', type: 'KanbanColumn', default: '', description: 'Emits newly created stage definition.' },
    { name: '(stageUpdated)', type: 'KanbanColumn', default: '', description: 'Emits updated stage definition.' },
    { name: '(stageDeleted)', type: 'string', default: '', description: 'Emits deleted stage ID.' },
    {
      name: '(agentAction)',
      type: '{ card, stage, action: KanbanAgentActionType }',
      default: '',
      description:
        "Emits lifecycle commands ('run' | 'retry' | 'pause' | 'resume' | 'cancel' | 'rollback' | 'fail-bug') for automated stages.",
    },
    {
      name: '(automationPausedChange)',
      type: 'boolean',
      default: '',
      description: 'Emits when the user toggles the board-level Pause All Agents kill-switch in the Agent Fleet bar.',
    },
    {
      name: '(approvalDecision)',
      type: '{ card, stage, decision, notes? }',
      default: '',
      description: "Emits when a human approval gate receives 'approved' or 'rejected'.",
    },
    {
      name: '(testReportGenerated)',
      type: '{ card, report }',
      default: '',
      description: 'Emits structured QA test execution report when a testing agent completes.',
    },
    {
      name: '(bulkAction)',
      type: 'KanbanBulkActionEvent',
      default: '',
      description:
        "Emits bulk multi-select intents ({ action: 'move' | 'priority' | 'tag' | 'delete', cardIds, value? }).",
    },
    {
      name: '(boardExport)',
      type: 'KanbanBoardExportEvent',
      default: '',
      description: "Emits exported board snapshot ({ format: 'json' | 'csv', columns, cards }).",
    },
  ];

  configFields: ApiRow[] = [
    {
      name: 'boardId',
      type: 'string',
      default: 'undefined',
      description: 'Identifier used for export filenames and backend sync payloads.',
    },
    {
      name: 'workItemTypes',
      type: 'KanbanWorkItemTypeConfig[]',
      default: 'DEFAULT_WORK_ITEM_TYPES',
      description: 'Custom work item types ({ id, label, icon, color }) for dropdowns, cards, and analytics.',
    },
    {
      name: 'customFields',
      type: 'KanbanCustomFieldSchema[]',
      default: '[]',
      description:
        'Dynamic field definitions ({ key, label, type, options, required, showOnCard }) rendered on cards and drawer.',
    },
    {
      name: 'permissions',
      type: 'KanbanPermissions',
      default: 'all true',
      description:
        'RBAC flags: canCreateCard, canEditCard, canDeleteCard, canDragCards, canManageStages, canApprove, canRunAgents.',
    },
    {
      name: 'rules',
      type: 'KanbanWorkflowRules',
      default: 'all false',
      description: 'Guard rules: enforceTransitions, preventBlockedAdvance, requireApprovalBeforeAdvance.',
    },
    {
      name: 'features',
      type: 'KanbanFeatureFlags',
      default: 'all true',
      description:
        'UI toggles: showToolbar, showSearch, showFilters, showQuickCreate, showListView, showAnalytics, allowExport, allowBulkActions.',
    },
    {
      name: 'suggestedTags',
      type: 'string[]',
      default: '[]',
      description: 'Backend-provided tag suggestions merged with tags present on active cards.',
    },
  ];

  columnFields: ApiRow[] = [
    { name: 'id / title', type: 'string', default: 'required', description: 'Unique stage ID and display label.' },
    {
      name: 'color / wipLimit',
      type: 'string / number',
      default: 'undefined',
      description: 'Top accent color and optional maximum card count per lane.',
    },
    {
      name: 'stageKind',
      type: "'human' | 'agent' | 'approval' | 'done'",
      default: "'human'",
      description: 'Controls inline agent execution buttons, approval gates, and completed velocity metrics.',
    },
    {
      name: 'agentName / approverRole',
      type: 'string',
      default: 'undefined',
      description: 'Display name of automated agent or human approver role.',
    },
    {
      name: 'nextColumnId / rejectColumnId',
      type: 'string',
      default: 'undefined',
      description: 'Target stage IDs for automatic agent/approval advance or bug/rejection loop.',
    },
    {
      name: 'allowedFromColumnIds',
      type: 'string[]',
      default: 'undefined',
      description: 'Whitelist of source stages permitted to move into this stage (when rules.enforceTransitions=true).',
    },
    {
      name: 'allowedToColumnIds',
      type: 'string[]',
      default: 'undefined',
      description: 'Whitelist of target stages permitted from this stage (when rules.enforceTransitions=true).',
    },
    {
      name: 'requiredFields',
      type: 'string[]',
      default: 'undefined',
      description: 'Card or customField keys required before entering this stage (emits validation rejection).',
    },
  ];

  modelFields: ApiRow[] = [
    {
      name: 'id / title / columnId',
      type: 'string',
      default: 'required',
      description: 'Core card identifier, heading, and owning stage ID.',
    },
    {
      name: 'key / itemType',
      type: 'string / KanbanWorkItemType',
      default: 'undefined',
      description: 'Ticket key (e.g. SDLC-101) and built-in or custom work item type ID.',
    },
    {
      name: 'description / epicName',
      type: 'string',
      default: 'undefined',
      description: 'Rich description body and linked epic label.',
    },
    {
      name: 'priority',
      type: "'low' | 'medium' | 'high'",
      default: 'undefined',
      description: 'Priority badge and card left-border accent.',
    },
    {
      name: 'tags / acceptanceCriteria',
      type: 'string[]',
      default: 'undefined',
      description: 'Labels and Given/When/Then acceptance checklist.',
    },
    {
      name: 'customFields',
      type: 'Record<string, string | number | boolean | null>',
      default: 'undefined',
      description: 'Dynamic backend field values matching config.customFields[].key.',
    },
    {
      name: 'version',
      type: 'number',
      default: 'undefined',
      description: 'Optional optimistic concurrency token sent with PATCH requests.',
    },
    {
      name: 'assignee',
      type: '{ name, initials, avatarUrl? }',
      default: 'undefined',
      description: 'Assigned user or agent identity.',
    },
    {
      name: 'storyPoints / loggedHours / dueDate',
      type: 'number / Date',
      default: 'undefined',
      description: 'Estimation, time tracking, and overdue badge date.',
    },
    {
      name: 'blocked / blockedReason / blockedBy / flagged',
      type: 'boolean / string / string[]',
      default: 'undefined',
      description: 'Impediment flags and linked blocker card IDs.',
    },
    {
      name: 'subtasks / comments / attachments / links',
      type: 'typed arrays',
      default: '[]',
      description: 'Rich Jira/ADO work-item collections editable inside the detail drawer.',
    },
    {
      name: 'agentRun / approvalGate / activityLog',
      type: 'typed objects',
      default: 'undefined',
      description: 'Agent execution status, QA test report, PR state, approval sign-off, and audit trail.',
    },
  ];
}
