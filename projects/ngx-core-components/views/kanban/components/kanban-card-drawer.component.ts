import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  DEFAULT_WORK_ITEM_TYPES,
  type KanbanAgentActionType,
  type KanbanCard,
  type KanbanColumn,
  type KanbanCustomFieldSchema,
  type KanbanSubtask,
  type KanbanWorkItemTypeConfig,
} from '../models';
import { KanbanAgentPanelComponent } from './kanban-agent-panel.component';

@Component({
  selector: 'ngx-kanban-card-drawer',
  standalone: true,
  imports: [CommonModule, FormsModule, KanbanAgentPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="drawer-backdrop"
      [class.dark]="dark()"
      role="dialog"
      aria-modal="true"
      tabindex="-1"
      [attr.aria-label]="card().title"
      (click)="closeDrawer.emit()"
      (keydown.escape)="closeDrawer.emit()"
    >
      <aside
        class="drawer-panel"
        role="document"
        tabindex="-1"
        (click)="$event.stopPropagation()"
        (keydown)="$event.stopPropagation()"
      >
        <header class="drawer-header">
          <div class="drawer-header-meta">
            @if (card().key) {
              <span class="key-pill">{{ card().key }}</span>
            }
            <span class="stage-pill">{{ stageTitle() }}</span>
            @if (card().priority) {
              <span class="priority-tag" [class]="'prio-' + card().priority">{{ card().priority }}</span>
            }
            <button
              type="button"
              class="flag-toggle-btn"
              [class.active]="card().flagged"
              [disabled]="!canEditCard()"
              (click)="updateField('flagged', !card().flagged)"
              title="Toggle flag"
            >
              {{ card().flagged ? '🚩 Flagged' : 'Flag' }}
            </button>
            <button
              type="button"
              class="flag-toggle-btn"
              [class.active]="card().blocked"
              [disabled]="!canEditCard()"
              (click)="toggleBlocked()"
              title="Toggle blocked status"
            >
              {{ card().blocked ? '🚫 Blocked' : 'Block' }}
            </button>
          </div>
          <div class="drawer-header-actions">
            @if (canDeleteCard()) {
              <button type="button" class="danger-link-btn" (click)="deleteCard.emit(card().id)">Delete</button>
            }
            <button type="button" class="close-btn" aria-label="Close details" (click)="closeDrawer.emit()">✕</button>
          </div>
        </header>

        <div class="drawer-tabs" role="tablist" aria-label="Work item detail tabs">
          <button
            type="button"
            role="tab"
            class="drawer-tab"
            [class.active]="activeTab() === 'overview'"
            [attr.aria-selected]="activeTab() === 'overview'"
            (click)="activeTab.set('overview')"
          >
            Overview
          </button>
          <button
            type="button"
            role="tab"
            class="drawer-tab"
            [class.active]="activeTab() === 'agent'"
            [attr.aria-selected]="activeTab() === 'agent'"
            (click)="activeTab.set('agent')"
          >
            Agent &amp; Logs
            @if (isAgentRunning() || card().agentRun?.status === 'running') {
              <span class="tab-dot live" title="Agent running"></span>
            } @else if (card().agentRun?.status === 'failed') {
              <span class="tab-dot err" title="Agent failed"></span>
            } @else if (currentStageKind() === 'approval') {
              <span class="tab-dot warn" title="Approval required"></span>
            }
          </button>
          <button
            type="button"
            role="tab"
            class="drawer-tab"
            [class.active]="activeTab() === 'subtasks'"
            [attr.aria-selected]="activeTab() === 'subtasks'"
            (click)="activeTab.set('subtasks')"
          >
            Subtasks &amp; QA
            @if (subtaskStats().total > 0) {
              <span class="tab-count">{{ subtaskStats().done }}/{{ subtaskStats().total }}</span>
            }
          </button>
          <button
            type="button"
            role="tab"
            class="drawer-tab"
            [class.active]="activeTab() === 'activity'"
            [attr.aria-selected]="activeTab() === 'activity'"
            (click)="activeTab.set('activity')"
          >
            Activity &amp; Files
            @if (activityCount() > 0) {
              <span class="tab-count">{{ activityCount() }}</span>
            }
          </button>
        </div>

        <div class="drawer-body">
          @if (!canEditCard()) {
            <div class="readonly-banner" role="status">
              🔒 Read-only view — editing is disabled by board permissions.
            </div>
          }
          @if (activeTab() === 'overview') {
            <!-- Title & Description -->
            <div class="field-group">
              <input
                type="text"
                class="title-input"
                aria-label="Task title"
                [disabled]="!canEditCard()"
                [ngModel]="card().title"
                (ngModelChange)="updateField('title', $event)"
              />
              <textarea
                rows="3"
                class="desc-input"
                aria-label="Task description"
                [disabled]="!canEditCard()"
                placeholder="Add task details, acceptance criteria, or notes..."
                [ngModel]="card().description || ''"
                (ngModelChange)="updateField('description', $event)"
              ></textarea>
            </div>

            @if (card().blocked) {
              <input
                type="text"
                class="prop-control blocked-reason-input"
                [disabled]="!canEditCard()"
                placeholder="Why is this work item blocked?"
                [ngModel]="card().blockedReason || ''"
                (ngModelChange)="updateField('blockedReason', $event)"
              />
            }

            <!-- Core Properties Grid -->
            <div class="props-grid">
              <label class="prop-cell">
                <span>Work Item Type</span>
                <select
                  class="prop-control"
                  [disabled]="!canEditCard()"
                  [ngModel]="card().itemType || 'story'"
                  (ngModelChange)="updateField('itemType', $event)"
                >
                  @for (t of workItemTypes(); track t.id) {
                    <option [value]="t.id">{{ t.icon }} {{ t.label }}</option>
                  }
                </select>
              </label>

              <label class="prop-cell">
                <span>Stage</span>
                <select
                  class="prop-control"
                  [disabled]="!canEditCard()"
                  [ngModel]="card().columnId"
                  (ngModelChange)="updateField('columnId', $event)"
                >
                  @for (col of columns(); track col.id) {
                    <option [value]="col.id">{{ col.title }}</option>
                  }
                </select>
              </label>

              <label class="prop-cell">
                <span>Priority</span>
                <select
                  class="prop-control"
                  [disabled]="!canEditCard()"
                  [ngModel]="card().priority || 'medium'"
                  (ngModelChange)="updateField('priority', $event)"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>

              <label class="prop-cell">
                <span>Assignee</span>
                <input
                  type="text"
                  class="prop-control"
                  [disabled]="!canEditCard()"
                  placeholder="Unassigned"
                  [ngModel]="card().assignee?.name || ''"
                  (ngModelChange)="updateAssignee($event)"
                />
              </label>

              <label class="prop-cell">
                <span>Due Date</span>
                <input
                  type="date"
                  class="prop-control"
                  [disabled]="!canEditCard()"
                  [ngModel]="dueDateInput()"
                  (ngModelChange)="updateDueDate($event)"
                />
              </label>

              <label class="prop-cell">
                <span>Story Points</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  class="prop-control"
                  [disabled]="!canEditCard()"
                  [ngModel]="card().storyPoints ?? ''"
                  (ngModelChange)="updateStoryPoints($event)"
                />
              </label>

              <label class="prop-cell">
                <span>Epic / Feature</span>
                <input
                  type="text"
                  class="prop-control"
                  [disabled]="!canEditCard()"
                  placeholder="e.g. Auth & SSO"
                  [ngModel]="card().epicName || ''"
                  (ngModelChange)="updateField('epicName', $event || undefined)"
                />
              </label>

              <label class="prop-cell">
                <span>Logged Hours</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  class="prop-control"
                  [disabled]="!canEditCard()"
                  [ngModel]="card().loggedHours ?? ''"
                  (ngModelChange)="updateLoggedHours($event)"
                />
              </label>
            </div>

            <!-- Dynamic Backend-Configured Custom Fields -->
            @if (customFieldsSchema().length > 0) {
              <section class="drawer-section">
                <div class="section-head">
                  <h5>🧩 Custom Fields</h5>
                </div>
                <div class="props-grid">
                  @for (field of customFieldsSchema(); track field.key) {
                    <div class="prop-cell">
                      <span>
                        {{ field.label }}
                        @if (field.required) {
                          <em class="req-star">*</em>
                        }
                      </span>
                      @if (field.type === 'select') {
                        <select
                          class="prop-control"
                          [attr.aria-label]="field.label"
                          [disabled]="!canEditCard()"
                          [ngModel]="getCustomFieldValue(field.key) ?? ''"
                          (ngModelChange)="updateCustomField(field.key, $event === '' ? null : $event)"
                        >
                          <option value="">Select...</option>
                          @for (opt of field.options || []; track opt) {
                            <option [value]="opt">{{ opt }}</option>
                          }
                        </select>
                      } @else if (field.type === 'boolean') {
                        <span class="custom-bool-row">
                          <input
                            type="checkbox"
                            [attr.aria-label]="field.label"
                            [disabled]="!canEditCard()"
                            [ngModel]="!!getCustomFieldValue(field.key)"
                            (ngModelChange)="updateCustomField(field.key, $event)"
                          />
                          <span>{{ getCustomFieldValue(field.key) ? 'Yes' : 'No' }}</span>
                        </span>
                      } @else if (field.type === 'number') {
                        <input
                          type="number"
                          class="prop-control"
                          [attr.aria-label]="field.label"
                          [disabled]="!canEditCard()"
                          [placeholder]="field.placeholder || ''"
                          [ngModel]="getCustomFieldValue(field.key) ?? ''"
                          (ngModelChange)="updateCustomField(field.key, $event === '' ? null : +$event)"
                        />
                      } @else if (field.type === 'date') {
                        <input
                          type="date"
                          class="prop-control"
                          [attr.aria-label]="field.label"
                          [disabled]="!canEditCard()"
                          [ngModel]="getCustomFieldValue(field.key) ?? ''"
                          (ngModelChange)="updateCustomField(field.key, $event || null)"
                        />
                      } @else {
                        <input
                          [type]="field.type === 'url' ? 'url' : 'text'"
                          class="prop-control"
                          [attr.aria-label]="field.label"
                          [disabled]="!canEditCard()"
                          [placeholder]="field.placeholder || ''"
                          [ngModel]="getCustomFieldValue(field.key) ?? ''"
                          (ngModelChange)="updateCustomField(field.key, $event || null)"
                        />
                      }
                    </div>
                  }
                </div>
              </section>
            }

            <!-- Acceptance Criteria -->
            <section class="drawer-section">
              <div class="section-head">
                <h5>✅ Acceptance Criteria ({{ (card().acceptanceCriteria || []).length }})</h5>
              </div>
              @if ((card().acceptanceCriteria || []).length > 0) {
                <div class="items-list">
                  @for (ac of card().acceptanceCriteria || []; track $index) {
                    <div class="resource-row">
                      <span>• {{ ac }}</span>
                      <button type="button" class="icon-remove-btn" (click)="removeAc($index)" title="Remove criteria">
                        ✕
                      </button>
                    </div>
                  }
                </div>
              }
              <div class="inline-add-row">
                <input
                  type="text"
                  class="mini-input flex-1"
                  placeholder="Given / When / Then acceptance criterion..."
                  [ngModel]="acDraft()"
                  (ngModelChange)="acDraft.set($event)"
                  (keydown.enter)="addAc()"
                />
                <button type="button" class="mini-btn" (click)="addAc()">Add AC</button>
              </div>
            </section>

            <!-- Blocked By Dependencies -->
            @if (linkableDependencyCards().length > 0 || (card().blockedBy || []).length > 0) {
              <section class="drawer-section">
                <div class="section-head">
                  <h5>⛔ Dependencies (Blocked By)</h5>
                </div>
                <div class="tags-wrap">
                  @for (depId of card().blockedBy || []; track depId) {
                    <span class="tag-chip dep-chip">
                      <span>{{ getCardLabel(depId) }}</span>
                      <button type="button" class="chip-remove" (click)="removeDependency(depId)">✕</button>
                    </span>
                  }
                  @if (linkableDependencyCards().length > 0) {
                    <select
                      class="sub-mini-select"
                      aria-label="Add blocking dependency"
                      [ngModel]="''"
                      (ngModelChange)="addDependency($event)"
                    >
                      <option value="">+ Link blocker...</option>
                      @for (other of linkableDependencyCards(); track other.id) {
                        <option [value]="other.id">{{ other.key || other.id }} — {{ other.title }}</option>
                      }
                    </select>
                  }
                </div>
              </section>
            }

            <!-- Tags Section -->
            <section class="drawer-section">
              <div class="section-head">
                <h5>🏷️ Tags</h5>
              </div>
              <div class="tags-wrap">
                @for (tag of card().tags || []; track tag) {
                  <span class="tag-chip">
                    <span>{{ tag }}</span>
                    <button
                      type="button"
                      class="chip-remove"
                      (click)="removeTag(tag)"
                      [attr.aria-label]="'Remove ' + tag"
                    >
                      ✕
                    </button>
                  </span>
                }
                <div class="inline-add-row">
                  <input
                    type="text"
                    class="mini-input"
                    placeholder="Add tag..."
                    [ngModel]="tagDraft()"
                    (ngModelChange)="tagDraft.set($event)"
                    (keydown.enter)="addTag()"
                  />
                  <button type="button" class="mini-btn" (click)="addTag()">Add</button>
                </div>
              </div>
              @if (suggestedTags().length > 0) {
                <div class="suggested-tags-row">
                  <span class="hint-lbl">Quick tags:</span>
                  @for (st of suggestedTags(); track st) {
                    <button type="button" class="quick-tag-btn" (click)="addTag(st)">+ {{ st }}</button>
                  }
                </div>
              }
            </section>
          }

          @if (activeTab() === 'agent') {
            <ngx-kanban-agent-panel
              [card]="card()"
              [columns]="columns()"
              [dark]="dark()"
              [canRunAgents]="canRunAgents()"
              [canApprove]="canApprove()"
              [isRunning]="isAgentRunning()"
              [showActivity]="true"
              (agentTrigger)="agentTrigger.emit($event)"
              (approvalSubmit)="approvalSubmit.emit($event)"
            />
          }

          @if (activeTab() === 'subtasks') {
            <!-- Subtasks & Test Cases Checklist -->
            <section class="drawer-section">
              <div class="section-head">
                <h5>☑ Subtasks &amp; Test Cases</h5>
                @if (subtaskStats().total > 0) {
                  <span class="count-pill">
                    {{ subtaskStats().done }}/{{ subtaskStats().total }}
                    @if (subtaskStats().hours > 0) {
                      · {{ subtaskStats().hours }}h
                    }
                  </span>
                }
              </div>
              @if (subtaskStats().total > 0) {
                <div class="progress-track">
                  <div class="progress-fill" [style.width.%]="subtaskStats().pct"></div>
                </div>
              }
              <div class="subtasks-list">
                @for (sub of card().subtasks || []; track sub.id; let subIdx = $index) {
                  <div class="subtask-row" [class.sub-failed]="sub.testResult === 'failed'">
                    <div class="subtask-main-line">
                      <input
                        type="checkbox"
                        aria-label="Toggle subtask complete"
                        [checked]="sub.done"
                        (change)="toggleSubtask(sub.id)"
                      />
                      @if (sub.kind && sub.kind !== 'checklist') {
                        <span class="sub-kind-pill">
                          {{ sub.kind === 'test-case' ? '🧪 TC' : '🐞 Fix' }}
                        </span>
                      }
                      <input
                        type="text"
                        class="subtask-inline-title"
                        [class.done]="sub.done"
                        aria-label="Subtask title"
                        [ngModel]="sub.title"
                        (ngModelChange)="updateSubtaskField(sub.id, 'title', $event)"
                      />
                    </div>
                    <div class="subtask-meta-controls">
                      <select
                        class="sub-mini-select"
                        aria-label="Subtask status"
                        [ngModel]="sub.status || (sub.done ? 'done' : 'todo')"
                        (ngModelChange)="updateSubtaskStatus(sub.id, $event)"
                      >
                        <option value="todo">To Do</option>
                        <option value="in-progress">Doing</option>
                        <option value="done">Done</option>
                        <option value="failed">Failed</option>
                      </select>
                      <select
                        class="sub-mini-select"
                        aria-label="Subtask priority"
                        [ngModel]="sub.priority || 'medium'"
                        (ngModelChange)="updateSubtaskField(sub.id, 'priority', $event)"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Med</option>
                        <option value="high">High</option>
                      </select>
                      <input
                        type="text"
                        class="sub-mini-assignee"
                        aria-label="Subtask assignee"
                        placeholder="Owner"
                        [ngModel]="sub.assignee || ''"
                        (ngModelChange)="updateSubtaskField(sub.id, 'assignee', $event)"
                      />
                      @if (sub.kind === 'test-case') {
                        <button
                          type="button"
                          class="tc-result-btn"
                          [class.pass]="sub.testResult === 'passed'"
                          [class.fail]="sub.testResult === 'failed'"
                          (click)="cycleTestResult(sub.id)"
                          title="Toggle test case pass/fail"
                        >
                          {{ sub.testResult === 'passed' ? 'Pass' : sub.testResult === 'failed' ? 'Fail' : 'Run' }}
                        </button>
                      }
                      @if (sub.testResult === 'failed' || sub.status === 'failed') {
                        <button
                          type="button"
                          class="tc-result-btn fail"
                          (click)="spawnBugFromSubtask.emit(sub)"
                          title="Create linked Bug card on board"
                        >
                          🐞 Spawn Bug
                        </button>
                      }
                      <button
                        type="button"
                        class="icon-remove-btn"
                        [disabled]="subIdx === 0"
                        (click)="moveSubtask(subIdx, -1)"
                        title="Move up"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        class="icon-remove-btn"
                        [disabled]="subIdx === (card().subtasks || []).length - 1"
                        (click)="moveSubtask(subIdx, 1)"
                        title="Move down"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        class="icon-remove-btn"
                        (click)="removeSubtask(sub.id)"
                        title="Delete subtask"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                }
              </div>
              <div class="inline-add-row">
                <select
                  class="sub-mini-select"
                  aria-label="New subtask kind"
                  [ngModel]="subtaskKindDraft()"
                  (ngModelChange)="subtaskKindDraft.set($event)"
                >
                  <option value="checklist">Checklist</option>
                  <option value="test-case">🧪 Test Case</option>
                  <option value="bug-fix">🐞 Bug Fix</option>
                </select>
                <input
                  type="text"
                  class="mini-input flex-1"
                  placeholder="Add subtask or test case..."
                  [ngModel]="subtaskDraft()"
                  (ngModelChange)="subtaskDraft.set($event)"
                  (keydown.enter)="addSubtask()"
                />
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  class="mini-input hours-input"
                  placeholder="Hrs"
                  [ngModel]="subtaskHoursDraft() ?? ''"
                  (ngModelChange)="subtaskHoursDraft.set($event ? +$event : undefined)"
                />
                <button type="button" class="mini-btn" (click)="addSubtask()">Add</button>
              </div>
            </section>
          }

          @if (activeTab() === 'activity') {
            <!-- Links -->
            <section class="drawer-section">
              <div class="section-head">
                <h5>🔗 Links ({{ (card().links || []).length }})</h5>
              </div>
              @if ((card().links || []).length > 0) {
                <div class="items-list">
                  @for (lnk of card().links || []; track lnk.id) {
                    <div class="resource-row">
                      @if (safeUrl(lnk.url); as href) {
                        <a class="resource-link" [href]="href" target="_blank" rel="noopener noreferrer">
                          <span>{{ lnk.label || lnk.url }}</span>
                          <span class="ext-arrow">↗</span>
                        </a>
                      } @else {
                        <span class="resource-link muted">{{ lnk.label || lnk.url }}</span>
                      }
                      <button type="button" class="icon-remove-btn" (click)="removeLink(lnk.id)" title="Remove link">
                        ✕
                      </button>
                    </div>
                  }
                </div>
              }
              <div class="inline-add-row">
                <input
                  type="text"
                  class="mini-input"
                  placeholder="Label (e.g. Figma)"
                  [ngModel]="linkLabelDraft()"
                  (ngModelChange)="linkLabelDraft.set($event)"
                />
                <input
                  type="url"
                  class="mini-input flex-1"
                  placeholder="https://..."
                  [ngModel]="linkUrlDraft()"
                  (ngModelChange)="linkUrlDraft.set($event)"
                  (keydown.enter)="addLink()"
                />
                <button type="button" class="mini-btn" (click)="addLink()">Attach</button>
              </div>
            </section>

            <!-- Attachments -->
            <section class="drawer-section">
              <div class="section-head">
                <h5>📎 Attachments ({{ (card().attachments || []).length }})</h5>
                <button type="button" class="mini-btn" (click)="filePicker.click()">+ Upload File</button>
                <input #filePicker type="file" style="display: none" multiple (change)="onFilesPicked($event)" />
              </div>
              @if ((card().attachments || []).length > 0) {
                <div class="items-list">
                  @for (att of card().attachments || []; track att.id) {
                    <div class="resource-row">
                      <div class="att-info">
                        <span>📄</span>
                        @if (att.url) {
                          <a class="resource-link" [href]="att.url" [download]="att.name" target="_blank">
                            {{ att.name }}
                          </a>
                        } @else {
                          <span class="att-name">{{ att.name }}</span>
                        }
                        @if (att.size) {
                          <span class="att-size">{{ formatFileSize(att.size) }}</span>
                        }
                      </div>
                      <button
                        type="button"
                        class="icon-remove-btn"
                        (click)="removeAttachment(att.id)"
                        title="Remove attachment"
                      >
                        ✕
                      </button>
                    </div>
                  }
                </div>
              }
            </section>

            <!-- Comments -->
            <section class="drawer-section">
              <div class="section-head">
                <h5>💬 Comments ({{ (card().comments || []).length }})</h5>
              </div>
              <div class="comments-list">
                @for (c of card().comments || []; track c.id) {
                  <div class="comment-card">
                    <div class="comment-avatar">{{ c.initials || getInitials(c.author) }}</div>
                    <div class="comment-content">
                      <div class="comment-meta">
                        <strong>{{ c.author }}</strong>
                        <span>{{ c.createdAt | date: 'short' }}</span>
                        <button
                          type="button"
                          class="icon-remove-btn"
                          (click)="removeComment(c.id)"
                          title="Delete comment"
                        >
                          ✕
                        </button>
                      </div>
                      <p>{{ c.text }}</p>
                    </div>
                  </div>
                }
              </div>
              <div class="comment-composer">
                <textarea
                  rows="2"
                  class="desc-input"
                  placeholder="Write a comment... (Ctrl+Enter to post)"
                  [ngModel]="commentDraft()"
                  (ngModelChange)="commentDraft.set($event)"
                  (keydown.control.enter)="addComment()"
                ></textarea>
                <div class="comment-actions">
                  <button type="button" class="primary-btn" [disabled]="!commentDraft().trim()" (click)="addComment()">
                    Post Comment
                  </button>
                </div>
              </div>
            </section>
          }
        </div>
      </aside>
    </div>
  `,
  styles: [
    `
      .drawer-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.48);
        backdrop-filter: blur(2px);
        z-index: 1000;
        display: flex;
        justify-content: flex-end;
      }
      .drawer-panel {
        width: min(620px, 100vw);
        height: 100%;
        background: #ffffff;
        color: #0f172a;
        border-left: 1px solid #e2e8f0;
        box-shadow: -12px 0 32px rgba(15, 23, 42, 0.16);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      .drawer-backdrop.dark .drawer-panel {
        background: #0f172a;
        color: #f8fafc;
        border-left-color: #334155;
      }
      .drawer-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 18px;
        border-bottom: 1px solid #e2e8f0;
        background: #f8fafc;
      }
      .drawer-backdrop.dark .drawer-header {
        background: #1e293b;
        border-bottom-color: #334155;
      }
      .drawer-header-meta,
      .drawer-header-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .stage-pill,
      .priority-tag,
      .count-pill {
        font-size: 11px;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 999px;
      }
      .stage-pill,
      .count-pill {
        background: rgba(79, 70, 229, 0.12);
        color: #4f46e5;
      }
      .drawer-backdrop.dark .stage-pill,
      .drawer-backdrop.dark .count-pill {
        color: #a5b4fc;
      }
      .prio-high {
        background: #fee2e2;
        color: #b91c1c;
        text-transform: uppercase;
      }
      .prio-medium {
        background: #fef3c7;
        color: #92400e;
        text-transform: uppercase;
      }
      .prio-low {
        background: #dcfce7;
        color: #166534;
        text-transform: uppercase;
      }
      .danger-link-btn,
      .close-btn {
        border: 1px solid #cbd5e1;
        background: transparent;
        color: inherit;
        border-radius: 6px;
        padding: 4px 9px;
        font-size: 12px;
        cursor: pointer;
      }
      .danger-link-btn {
        color: #ef4444;
        border-color: rgba(239, 68, 68, 0.35);
      }
      .drawer-body {
        flex: 1;
        overflow-y: auto;
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      .field-group {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .title-input {
        font-size: 17px;
        font-weight: 700;
        padding: 8px 10px;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: transparent;
        color: inherit;
      }
      .desc-input,
      .prop-control,
      .mini-input {
        border: 1px solid #cbd5e1;
        border-radius: 7px;
        padding: 6px 10px;
        font-size: 12.5px;
        font-family: inherit;
        background: #f8fafc;
        color: inherit;
      }
      .drawer-backdrop.dark .title-input,
      .drawer-backdrop.dark .desc-input,
      .drawer-backdrop.dark .prop-control,
      .drawer-backdrop.dark .mini-input {
        background: #1e293b;
        border-color: #334155;
        color: #f8fafc;
      }
      .props-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
        gap: 10px;
      }
      .prop-cell {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 11px;
        font-weight: 700;
        color: #64748b;
      }
      .drawer-section {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-top: 12px;
        border-top: 1px solid #e2e8f0;
      }
      .drawer-backdrop.dark .drawer-section {
        border-top-color: #1e293b;
      }
      .section-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .section-head h5 {
        margin: 0;
        font-size: 13px;
        font-weight: 700;
      }
      .tags-wrap {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }
      .tag-chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 8px;
        border-radius: 999px;
        background: rgba(79, 70, 229, 0.1);
        color: #4f46e5;
        font-size: 11.5px;
        font-weight: 600;
      }
      .drawer-backdrop.dark .tag-chip {
        color: #a5b4fc;
      }
      .chip-remove,
      .icon-remove-btn {
        border: none;
        background: transparent;
        color: inherit;
        opacity: 0.65;
        cursor: pointer;
        font-size: 11px;
        padding: 0 2px;
      }
      .suggested-tags-row,
      .inline-add-row {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .hint-lbl {
        font-size: 11px;
        color: #64748b;
      }
      .quick-tag-btn,
      .mini-btn {
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: inherit;
        border-radius: 6px;
        padding: 4px 8px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .drawer-backdrop.dark .quick-tag-btn,
      .drawer-backdrop.dark .mini-btn {
        background: #1e293b;
        border-color: #334155;
      }
      .flex-1 {
        flex: 1;
        min-width: 120px;
      }
      .progress-track {
        height: 5px;
        border-radius: 999px;
        background: rgba(148, 163, 184, 0.25);
        overflow: hidden;
      }
      .progress-fill {
        height: 100%;
        background: #10b981;
        transition: width 0.2s;
      }
      .subtasks-list,
      .items-list,
      .comments-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .subtask-row,
      .resource-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 9px;
        border-radius: 7px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        font-size: 12px;
      }
      .drawer-backdrop.dark .subtask-row,
      .drawer-backdrop.dark .resource-row,
      .drawer-backdrop.dark .comment-card {
        background: #1e293b;
        border-color: #334155;
      }
      .subtask-check {
        display: flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        flex: 1;
      }
      .subtask-check span.done {
        text-decoration: line-through;
        opacity: 0.6;
      }
      .resource-link {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        color: #4f46e5;
        text-decoration: none;
        font-weight: 600;
      }
      .drawer-backdrop.dark .resource-link {
        color: #93c5fd;
      }
      .att-info {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .att-size {
        font-size: 10.5px;
        color: #64748b;
      }
      .comment-card {
        display: flex;
        gap: 10px;
        padding: 9px 10px;
        border-radius: 8px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
      }
      .comment-avatar {
        width: 26px;
        height: 26px;
        border-radius: 50%;
        background: #4f46e5;
        color: #ffffff;
        font-size: 10px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .comment-content {
        flex: 1;
        min-width: 0;
      }
      .comment-meta {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 11px;
        color: #64748b;
        margin-bottom: 3px;
      }
      .comment-meta strong {
        color: inherit;
      }
      .comment-content p {
        margin: 0;
        font-size: 12.5px;
        line-height: 1.4;
      }
      .comment-actions {
        display: flex;
        justify-content: flex-end;
        margin-top: 6px;
      }
      .primary-btn {
        border: none;
        border-radius: 7px;
        background: #4f46e5;
        color: #ffffff;
        padding: 6px 14px;
        font-size: 12px;
        font-weight: 650;
        cursor: pointer;
      }
      .primary-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .key-pill {
        font-size: 11px;
        font-family: monospace;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 5px;
        background: rgba(100, 116, 139, 0.14);
      }
      .flag-toggle-btn {
        border: 1px solid #cbd5e1;
        background: transparent;
        color: inherit;
        border-radius: 999px;
        padding: 2px 8px;
        font-size: 10.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .flag-toggle-btn.active,
      .blocked-reason-input {
        border-color: rgba(239, 68, 68, 0.5) !important;
        color: #dc2626;
      }
      .subtask-row.sub-failed {
        border-color: rgba(239, 68, 68, 0.45);
      }
      .subtask-meta-controls {
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .sub-mini-select {
        border: 1px solid #cbd5e1;
        border-radius: 5px;
        padding: 2px 5px;
        font-size: 10.5px;
        background: transparent;
        color: inherit;
      }
      .sub-kind-pill,
      .sub-assignee,
      .sub-hours,
      .tc-result-btn {
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 5px;
        background: rgba(100, 116, 139, 0.12);
      }
      .tc-result-btn {
        border: none;
        cursor: pointer;
      }
      .tc-result-btn.pass {
        background: rgba(16, 185, 129, 0.18);
        color: #059669;
      }
      .tc-result-btn.fail {
        background: rgba(239, 68, 68, 0.18);
        color: #dc2626;
      }
      .hours-input {
        width: 58px;
      }
      .subtask-row {
        flex-direction: column;
        align-items: stretch;
        gap: 6px;
      }
      .subtask-main-line {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .subtask-inline-title {
        flex: 1;
        border: none;
        background: transparent;
        color: inherit;
        font: inherit;
        font-weight: 550;
        outline: none;
      }
      .subtask-inline-title.done {
        text-decoration: line-through;
        opacity: 0.6;
      }
      .sub-mini-assignee {
        width: 72px;
        border: 1px solid #cbd5e1;
        border-radius: 5px;
        padding: 2px 5px;
        font-size: 10.5px;
        background: transparent;
        color: inherit;
      }
      .dep-chip {
        background: rgba(239, 68, 68, 0.12);
        color: #dc2626;
      }
      .req-star {
        color: #ef4444;
        font-style: normal;
        margin-left: 2px;
      }
      .custom-bool-row {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 28px;
        font-size: 12px;
        font-weight: 600;
      }
      .drawer-tabs {
        display: flex;
        gap: 2px;
        padding: 0 18px;
        border-bottom: 1px solid #e2e8f0;
        background: #f8fafc;
        overflow-x: auto;
      }
      .drawer-backdrop.dark .drawer-tabs {
        background: #1e293b;
        border-bottom-color: #334155;
      }
      .drawer-tab {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border: none;
        border-bottom: 2px solid transparent;
        background: transparent;
        color: #64748b;
        font-size: 12px;
        font-weight: 650;
        padding: 10px 12px;
        cursor: pointer;
        white-space: nowrap;
      }
      .drawer-tab.active {
        color: #4f46e5;
        border-bottom-color: #4f46e5;
      }
      .drawer-backdrop.dark .drawer-tab.active {
        color: #a5b4fc;
        border-bottom-color: #818cf8;
      }
      .tab-count {
        font-size: 10px;
        font-weight: 700;
        padding: 1px 6px;
        border-radius: 999px;
        background: rgba(100, 116, 139, 0.14);
      }
      .tab-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
      }
      .tab-dot.live {
        background: #6366f1;
      }
      .tab-dot.warn {
        background: #f59e0b;
      }
      .readonly-banner {
        padding: 7px 11px;
        border-radius: 8px;
        background: rgba(245, 158, 11, 0.14);
        border: 1px solid rgba(245, 158, 11, 0.35);
        color: #92400e;
        font-size: 11.5px;
        font-weight: 600;
      }
      .drawer-backdrop.dark .readonly-banner {
        color: #fcd34d;
      }
      .tab-dot.err {
        background: #ef4444;
      }
      .flag-toggle-btn:disabled,
      .title-input:disabled,
      .desc-input:disabled,
      .prop-control:disabled {
        opacity: 0.65;
        cursor: not-allowed;
      }
    `,
  ],
})
export class KanbanCardDrawerComponent {
  card = input.required<KanbanCard>();
  allCards = input<KanbanCard[]>([]);
  columns = input<KanbanColumn[]>([]);
  availableTags = input<string[]>([]);
  customFieldsSchema = input<KanbanCustomFieldSchema[]>([]);
  workItemTypes = input<KanbanWorkItemTypeConfig[]>(DEFAULT_WORK_ITEM_TYPES);
  canEditCard = input(true);
  canDeleteCard = input(true);
  canRunAgents = input(true);
  canApprove = input(true);
  isAgentRunning = input(false);
  currentUser = input('You');
  dark = input(false);

  cardChange = output<KanbanCard>();
  deleteCard = output<string>();
  closeDrawer = output<void>();
  agentTrigger = output<{ action: KanbanAgentActionType }>();
  approvalSubmit = output<{ decision: 'approved' | 'rejected'; notes: string }>();
  spawnBugFromSubtask = output<KanbanSubtask>();

  activeTab = signal<'overview' | 'agent' | 'subtasks' | 'activity'>('overview');
  tagDraft = signal('');
  acDraft = signal('');
  subtaskDraft = signal('');
  subtaskKindDraft = signal<'checklist' | 'test-case' | 'bug-fix'>('checklist');
  subtaskHoursDraft = signal<number | undefined>(undefined);
  linkLabelDraft = signal('');
  linkUrlDraft = signal('');
  commentDraft = signal('');

  linkableDependencyCards = computed(() => {
    const blocked = new Set(this.card().blockedBy || []);
    return this.allCards().filter(c => c.id !== this.card().id && !blocked.has(c.id));
  });

  stageTitle = computed(() => this.columns().find(c => c.id === this.card().columnId)?.title || this.card().columnId);
  currentStageKind = computed(() => this.columns().find(c => c.id === this.card().columnId)?.stageKind);
  activityCount = computed(
    () =>
      (this.card().comments?.length ?? 0) + (this.card().attachments?.length ?? 0) + (this.card().links?.length ?? 0)
  );

  suggestedTags = computed(() => {
    const existing = new Set(this.card().tags || []);
    return this.availableTags()
      .filter(t => !existing.has(t))
      .slice(0, 6);
  });

  dueDateInput = computed(() => {
    const d = this.card().dueDate;
    if (!d) return '';
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return '';
    return date.toISOString().slice(0, 10);
  });

  subtaskStats = computed(() => {
    const list = this.card().subtasks || [];
    const done = list.filter(s => s.done).length;
    const hours = list.reduce((sum, s) => sum + (s.estimateHours || 0), 0);
    return {
      total: list.length,
      done,
      hours: Math.round(hours * 10) / 10,
      pct: list.length ? Math.round((done / list.length) * 100) : 0,
    };
  });

  private emitUpdated(patch: Partial<KanbanCard>, bypassEditCheck = false): void {
    if (!bypassEditCheck && !this.canEditCard()) return;
    this.cardChange.emit({ ...this.card(), ...patch });
  }

  updateField<K extends keyof KanbanCard>(field: K, value: KanbanCard[K]): void {
    if (!this.canEditCard()) return;
    this.emitUpdated({ [field]: value } as Partial<KanbanCard>);
  }

  getCustomFieldValue(key: string): string | number | boolean | null | undefined {
    return this.card().customFields?.[key];
  }

  updateCustomField(key: string, value: string | number | boolean | null): void {
    if (!this.canEditCard()) return;
    this.emitUpdated({
      customFields: {
        ...(this.card().customFields || {}),
        [key]: value,
      },
    });
  }

  updateAssignee(name: string): void {
    const trimmed = name.trim();
    if (!trimmed) {
      this.emitUpdated({ assignee: undefined });
      return;
    }
    this.emitUpdated({
      assignee: {
        name: trimmed,
        initials: this.getInitials(trimmed),
        avatarUrl: this.card().assignee?.avatarUrl,
      },
    });
  }

  updateDueDate(dateStr: string): void {
    this.emitUpdated({ dueDate: dateStr ? new Date(`${dateStr}T00:00:00`) : undefined });
  }

  updateStoryPoints(val: number | string): void {
    const num = Number(val);
    this.emitUpdated({ storyPoints: val === '' || Number.isNaN(num) ? undefined : num });
  }

  updateLoggedHours(val: number | string): void {
    const num = Number(val);
    this.emitUpdated({ loggedHours: val === '' || Number.isNaN(num) ? undefined : num });
  }

  addAc(): void {
    const text = this.acDraft().trim();
    if (!text) return;
    this.emitUpdated({ acceptanceCriteria: [...(this.card().acceptanceCriteria || []), text] });
    this.acDraft.set('');
  }

  removeAc(index: number): void {
    this.emitUpdated({
      acceptanceCriteria: (this.card().acceptanceCriteria || []).filter((_, i) => i !== index),
    });
  }

  getCardLabel(id: string): string {
    const match = this.allCards().find(c => c.id === id);
    return match ? `${match.key || id}: ${match.title}` : id;
  }

  addDependency(depId: string): void {
    if (!depId) return;
    const current = this.card().blockedBy || [];
    if (!current.includes(depId)) {
      this.emitUpdated({ blockedBy: [...current, depId] });
    }
  }

  removeDependency(depId: string): void {
    this.emitUpdated({ blockedBy: (this.card().blockedBy || []).filter(id => id !== depId) });
  }

  updateSubtaskField<K extends keyof KanbanSubtask>(id: string, field: K, value: KanbanSubtask[K]): void {
    this.emitUpdated({
      subtasks: (this.card().subtasks || []).map(s => (s.id === id ? { ...s, [field]: value } : s)),
    });
  }

  moveSubtask(index: number, delta: -1 | 1): void {
    const list = [...(this.card().subtasks || [])];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const [item] = list.splice(index, 1);
    list.splice(target, 0, item);
    this.emitUpdated({ subtasks: list });
  }

  addTag(tagOverride?: string): void {
    const clean = (tagOverride ?? this.tagDraft()).trim();
    if (!clean) return;
    const current = this.card().tags || [];
    if (!current.includes(clean)) {
      this.emitUpdated({ tags: [...current, clean] });
    }
    if (!tagOverride) this.tagDraft.set('');
  }

  removeTag(tag: string): void {
    this.emitUpdated({ tags: (this.card().tags || []).filter(t => t !== tag) });
  }

  toggleBlocked(): void {
    this.emitUpdated({ blocked: !this.card().blocked });
  }

  addSubtask(): void {
    const title = this.subtaskDraft().trim();
    if (!title) return;
    const kind = this.subtaskKindDraft();
    const hours = this.subtaskHoursDraft();
    const current = this.card().subtasks || [];
    const created: KanbanSubtask = {
      id: `sub-${Date.now()}-${current.length}`,
      title,
      done: false,
      status: 'todo',
      kind,
      ...(hours ? { estimateHours: hours } : {}),
      ...(kind === 'test-case' ? { testResult: 'pending' } : {}),
    };
    this.emitUpdated({
      subtasks: [...current, created],
    });
    this.subtaskDraft.set('');
    this.subtaskHoursDraft.set(undefined);
  }

  toggleSubtask(id: string): void {
    this.emitUpdated({
      subtasks: (this.card().subtasks || []).map(s =>
        s.id === id ? { ...s, done: !s.done, status: !s.done ? 'done' : 'todo' } : s
      ),
    });
  }

  updateSubtaskStatus(id: string, status: 'todo' | 'in-progress' | 'done' | 'failed'): void {
    this.emitUpdated({
      subtasks: (this.card().subtasks || []).map(s => (s.id === id ? { ...s, status, done: status === 'done' } : s)),
    });
  }

  cycleTestResult(id: string): void {
    this.emitUpdated({
      subtasks: (this.card().subtasks || []).map(s => {
        if (s.id !== id) return s;
        const next = s.testResult === 'passed' ? 'failed' : 'passed';
        return { ...s, testResult: next, done: next === 'passed', status: next === 'passed' ? 'done' : 'failed' };
      }),
    });
  }

  removeSubtask(id: string): void {
    this.emitUpdated({ subtasks: (this.card().subtasks || []).filter(s => s.id !== id) });
  }

  addLink(): void {
    const rawUrl = this.linkUrlDraft().trim();
    if (!rawUrl) return;
    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const label = this.linkLabelDraft().trim() || rawUrl;
    const current = this.card().links || [];
    this.emitUpdated({
      links: [...current, { id: `lnk-${Date.now()}-${current.length}`, label, url: normalizedUrl }],
    });
    this.linkLabelDraft.set('');
    this.linkUrlDraft.set('');
  }

  removeLink(id: string): void {
    this.emitUpdated({ links: (this.card().links || []).filter(l => l.id !== id) });
  }

  onFilesPicked(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    if (!inputEl?.files?.length) return;
    const current = this.card().attachments || [];
    const added = Array.from(inputEl.files).map((file, idx) => ({
      id: `att-${Date.now()}-${idx}`,
      name: file.name,
      size: file.size,
      type: file.type,
      url: URL.createObjectURL(file),
    }));
    this.emitUpdated({ attachments: [...current, ...added] });
    inputEl.value = '';
  }

  removeAttachment(id: string): void {
    const target = (this.card().attachments || []).find(a => a.id === id);
    if (target?.url?.startsWith('blob:')) {
      URL.revokeObjectURL(target.url);
    }
    this.emitUpdated({ attachments: (this.card().attachments || []).filter(a => a.id !== id) });
  }

  addComment(): void {
    const text = this.commentDraft().trim();
    if (!text) return;
    const author = this.currentUser() || 'You';
    const current = this.card().comments || [];
    this.emitUpdated(
      {
        comments: [
          ...current,
          {
            id: `cmt-${Date.now()}-${current.length}`,
            author,
            initials: this.getInitials(author),
            text,
            createdAt: new Date(),
          },
        ],
      },
      true
    );
    this.commentDraft.set('');
  }

  removeComment(id: string): void {
    this.emitUpdated({ comments: (this.card().comments || []).filter(c => c.id !== id) }, true);
  }

  safeUrl(url?: string): string | null {
    if (!url) return null;
    return /^https?:\/\//i.test(url) ? url : null;
  }

  formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  getInitials(name: string): string {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase() || 'U';
  }
}
