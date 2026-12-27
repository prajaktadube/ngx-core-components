import {
  ChangeDetectionStrategy,
  Component,
  ContentChild,
  DestroyRef,
  ElementRef,
  QueryList,
  TemplateRef,
  ViewChildren,
  computed,
  effect,
  input,
  model,
  inject,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';
import {
  DEFAULT_WORK_ITEM_TYPES,
  KanbanAgentActionType,
  KanbanBoardConfig,
  KanbanBoardExportEvent,
  KanbanBulkActionEvent,
  KanbanCard,
  KanbanCardMoveEvent,
  KanbanColumn,
  KanbanMoveRejectedEvent,
  KanbanStageKind,
  KanbanSubtask,
  KanbanSwimlane,
  KanbanTestReport,
  KanbanWorkItemType,
} from './models';
import { KanbanCardComponent } from './components/kanban-card.component';
import { KanbanCardDrawerComponent } from './components/kanban-card-drawer.component';
import { KanbanListViewComponent } from './components/kanban-list-view.component';

const DEFAULT_LANE_ID = '__default__';
const STAGE_COLOR_PALETTE = ['#6366f1', '#38bdf8', '#10b981', '#f59e0b', '#ef4444', '#a78bfa', '#64748b'];

interface SwimlaneSection {
  id: string;
  title: string;
  description?: string;
  isDefault: boolean;
}

@Component({
  selector: 'ngx-kanban',
  standalone: true,
  imports: [CommonModule, KanbanCardComponent, KanbanCardDrawerComponent, KanbanListViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="ngx-kanban-shell"
      [class.dark]="theme() === 'dark'"
      [class.has-swimlanes]="swimlaneSections().length > 1"
    >
      @if (effectiveShowToolbar()) {
        <div class="kanban-toolbar">
          <div class="toolbar-left">
            @if (effectiveShowSearch()) {
              <div class="toolbar-search">
                <span class="search-glyph" aria-hidden="true">⌕</span>
                <input
                  type="text"
                  class="toolbar-input"
                  [value]="searchQuery()"
                  (input)="searchQuery.set($any($event.target).value)"
                  [placeholder]="i18n.common.search"
                  [attr.aria-label]="i18n.common.search"
                />
                @if (searchQuery()) {
                  <button
                    type="button"
                    class="clear-search-btn"
                    (click)="searchQuery.set('')"
                    [title]="i18n.views?.clearSearch || 'Clear search'"
                  >
                    ✕
                  </button>
                }
              </div>
            }

            @if (effectiveShowFilters()) {
              <div class="priority-filter-group" role="group" aria-label="Filter by priority">
                @for (p of priorityOptions; track p) {
                  <button
                    type="button"
                    class="filter-pill"
                    [class.active]="priorityFilter() === p"
                    (click)="priorityFilter.set(p)"
                  >
                    {{ p === 'all' ? 'All' : p }}
                  </button>
                }
              </div>

              @if (availableAssignees().length > 0) {
                <select
                  class="toolbar-select"
                  aria-label="Filter by assignee"
                  [value]="assigneeFilter()"
                  (change)="assigneeFilter.set($any($event.target).value)"
                >
                  <option value="all">All Assignees</option>
                  @for (person of availableAssignees(); track person) {
                    <option [value]="person">{{ person }}</option>
                  }
                </select>
              }

              @if (availableTags().length > 0) {
                <select
                  class="toolbar-select"
                  aria-label="Filter by tag"
                  [value]="tagFilter()"
                  (change)="tagFilter.set($any($event.target).value)"
                >
                  <option value="all">All Tags</option>
                  @for (tag of availableTags(); track tag) {
                    <option [value]="tag">#{{ tag }}</option>
                  }
                </select>
              }

              <select
                class="toolbar-select"
                aria-label="Filter by item type"
                [value]="itemTypeFilter()"
                (change)="itemTypeFilter.set($any($event.target).value)"
              >
                <option value="all">All Types</option>
                @for (t of resolvedWorkItemTypes(); track t.id) {
                  <option [value]="t.id">{{ t.icon }} {{ t.label }}</option>
                }
              </select>

              <button
                type="button"
                class="toolbar-btn"
                [class.active-pill]="blockedOnlyFilter()"
                (click)="blockedOnlyFilter.set(!blockedOnlyFilter())"
              >
                🚫 Blocked
              </button>

              @if (swimlanes().length === 0) {
                <select
                  class="toolbar-select"
                  aria-label="Group by"
                  [value]="groupBy()"
                  (change)="groupBy.set($any($event.target).value)"
                >
                  <option value="none">Group: None</option>
                  <option value="itemType">Group: Type</option>
                  <option value="priority">Group: Priority</option>
                  <option value="assignee">Group: Assignee</option>
                </select>
              }
            }
          </div>

          <div class="toolbar-right">
            @if (assigneeSummaries().length > 0) {
              <div class="avatar-stack" aria-label="Quick filter by assignee">
                @for (person of assigneeSummaries(); track person.name) {
                  <button
                    type="button"
                    class="stack-avatar-btn"
                    [class.selected]="assigneeFilter() === person.name"
                    (click)="toggleAssigneeAvatar(person.name)"
                    [title]="'Filter: ' + person.name"
                  >
                    {{ person.initials }}
                  </button>
                }
              </div>
            }

            <div class="priority-filter-group view-switcher" role="group" aria-label="Board view mode">
              <button
                type="button"
                class="filter-pill"
                [class.active]="viewMode() === 'board'"
                (click)="viewMode.set('board')"
              >
                Board
              </button>
              @if (resolvedFeatures().showListView) {
                <button
                  type="button"
                  class="filter-pill"
                  [class.active]="viewMode() === 'list'"
                  (click)="viewMode.set('list')"
                >
                  List
                </button>
              }
              @if (resolvedFeatures().showAnalytics) {
                <button
                  type="button"
                  class="filter-pill"
                  [class.active]="viewMode() === 'analytics'"
                  (click)="viewMode.set('analytics')"
                >
                  Analytics
                </button>
              }
            </div>

            <span class="toolbar-stats" title="Visible cards and completed story points">
              {{ visibleCardsCount() }}/{{ cardsState().length }} · {{ boardMetrics().donePoints }}/{{
                boardMetrics().totalPoints
              }}p
            </span>
            @if (hasActiveFilters()) {
              <button type="button" class="toolbar-btn" (click)="resetFilters()">
                {{ i18n.views?.clearSearch || 'Reset' }}
              </button>
            }
            @if (swimlaneSections().length > 1) {
              <button type="button" class="toolbar-btn" (click)="setAllSwimlanesCollapsed(false)">Expand Lanes</button>
              <button type="button" class="toolbar-btn" (click)="setAllSwimlanesCollapsed(true)">Collapse Lanes</button>
            }
            @if (resolvedFeatures().allowExport) {
              <button type="button" class="toolbar-btn" (click)="exportBoard('json')" title="Export board JSON">
                ↓ JSON
              </button>
              <button type="button" class="toolbar-btn" (click)="exportBoard('csv')" title="Export cards CSV">
                ↓ CSV
              </button>
            }
            @if (resolvedFeatures().showQuickCreate && resolvedPermissions().canCreateCard) {
              <button
                type="button"
                class="toolbar-btn primary-create"
                (click)="showQuickCreateBar.set(!showQuickCreateBar())"
              >
                + New Item
              </button>
            }
          </div>
        </div>

        @if (showQuickCreateBar()) {
          <div class="quick-create-banner">
            <select
              class="toolbar-select"
              aria-label="New work item type"
              [value]="quickType()"
              (change)="quickType.set($any($event.target).value)"
            >
              @for (t of resolvedWorkItemTypes(); track t.id) {
                <option [value]="t.id">{{ t.icon }} {{ t.label }}</option>
              }
            </select>
            <input
              type="text"
              class="toolbar-input flex-grow-input"
              placeholder="Work item title..."
              [value]="quickTitle()"
              (input)="quickTitle.set($any($event.target).value)"
              (keydown.enter)="createQuickWorkItem()"
            />
            <input
              type="text"
              class="toolbar-input"
              placeholder="Epic (optional)"
              [value]="quickEpic()"
              (input)="quickEpic.set($any($event.target).value)"
            />
            <select
              class="toolbar-select"
              aria-label="Target stage"
              [value]="quickColumnId() || columnsState().at(0)?.id || ''"
              (change)="quickColumnId.set($any($event.target).value)"
            >
              @for (col of columnsState(); track col.id) {
                <option [value]="col.id">{{ col.title }}</option>
              }
            </select>
            <button type="button" class="creator-btn btn-add" (click)="createQuickWorkItem()">Create</button>
            <button type="button" class="creator-btn btn-cancel" (click)="showQuickCreateBar.set(false)">
              {{ i18n.common.cancel }}
            </button>
          </div>
        }
      }

      @if (loading()) {
        <div class="kanban-sync-banner" role="status" aria-live="polite">⏳ Loading board state from backend...</div>
      }

      @if (showAgentFleetBar()) {
        <div class="agent-fleet-bar" role="region" aria-label="Agent workflow telemetry">
          <div class="fleet-stats">
            <span class="fleet-title">🤖 Agent Fleet</span>
            <button
              type="button"
              class="fleet-pill running"
              [class.active]="agentFilter() === 'running'"
              (click)="toggleAgentFilter('running')"
            >
              @if (fleetMetrics().running > 0) {
                <span class="fleet-dot"></span>
              }
              Running: <strong>{{ fleetMetrics().running }}</strong>
            </button>
            <button
              type="button"
              class="fleet-pill approval"
              [class.active]="agentFilter() === 'approval'"
              (click)="toggleAgentFilter('approval')"
            >
              Needs Approval: <strong>{{ fleetMetrics().awaitingApproval }}</strong>
            </button>
            <button
              type="button"
              class="fleet-pill failed"
              [class.active]="agentFilter() === 'failed'"
              (click)="toggleAgentFilter('failed')"
            >
              Failed: <strong>{{ fleetMetrics().failed }}</strong>
            </button>
            @if (fleetMetrics().tokens > 0) {
              <span class="fleet-metric">{{ formatFleetTokens(fleetMetrics().tokens) }} tok</span>
            }
            @if (fleetMetrics().costUsd > 0) {
              <span class="fleet-metric">\${{ fleetMetrics().costUsd.toFixed(2) }}</span>
            }
          </div>
          <div class="fleet-actions">
            @if (agentFilter() !== 'all') {
              <button type="button" class="toolbar-btn" (click)="agentFilter.set('all')">Clear Focus</button>
            }
            <button
              type="button"
              class="toolbar-btn fleet-kill-btn"
              [class.paused]="automationPaused()"
              (click)="toggleAutomationPaused()"
              title="Pause or resume automated agent triggers across the board"
            >
              {{ automationPaused() ? '▶ Resume Agents' : '⏸ Pause All Agents' }}
            </button>
          </div>
        </div>
      }

      @if (activeBannerMessage(); as msg) {
        <div class="kanban-alert-banner" role="alert">
          <span>⚠ {{ msg }}</span>
          <button type="button" class="banner-close-btn" (click)="dismissBanner()" aria-label="Dismiss notice">
            ✕
          </button>
        </div>
      }

      @if (resolvedFeatures().allowBulkActions && selectedBulkIds().length > 0) {
        <div class="kanban-bulk-bar" role="region" aria-label="Bulk actions">
          <strong>{{ selectedBulkIds().length }} selected</strong>
          <select
            class="toolbar-select"
            aria-label="Bulk move to stage"
            [value]="''"
            (change)="executeBulkMove($any($event.target).value); $any($event.target).value = ''"
          >
            <option value="">Move to stage...</option>
            @for (col of columnsState(); track col.id) {
              <option [value]="col.id">{{ col.title }}</option>
            }
          </select>
          <select
            class="toolbar-select"
            aria-label="Bulk set priority"
            [value]="''"
            (change)="executeBulkPriority($any($event.target).value); $any($event.target).value = ''"
          >
            <option value="">Set priority...</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          @if (resolvedPermissions().canDeleteCard) {
            <button type="button" class="creator-btn btn-danger" (click)="executeBulkDelete()">Delete Selected</button>
          }
          <button type="button" class="toolbar-btn" (click)="clearBulkSelection()">Clear</button>
        </div>
      }

      @if (viewMode() !== 'board') {
        <ngx-kanban-list-view
          [mode]="viewMode() === 'analytics' ? 'analytics' : 'list'"
          [cards]="filteredAllCards()"
          [columns]="columnsState()"
          [dark]="theme() === 'dark'"
          [allowBulkActions]="resolvedFeatures().allowBulkActions"
          [selectedCardIds]="selectedBulkIds()"
          [runningCardIds]="runningCardIdList()"
          [workItemTypes]="resolvedWorkItemTypes()"
          [canDragCards]="resolvedPermissions().canDragCards"
          [canRunAgents]="resolvedPermissions().canRunAgents && !automationPaused()"
          [canApprove]="resolvedPermissions().canApprove"
          (cardSelect)="onCardClick($event)"
          (stageChange)="changeCardStage($event.card, $event.columnId)"
          (agentTrigger)="runStageAgent($event.card, $event.action)"
          (approvalTrigger)="decideApprovalGate($event.card, $event.decision)"
          (selectionToggle)="toggleBulkCard($event)"
          (toggleSelectAll)="toggleSelectAllVisible()"
        />
      } @else {
        <div class="ngx-kanban-board">
          @for (lane of swimlaneSections(); track lane.id; let laneIdx = $index) {
            <section class="kanban-swimlane" [class.lane-collapsed]="isSwimlaneCollapsed(lane.id)">
              @if (!lane.isDefault) {
                <header class="swimlane-header">
                  <button
                    type="button"
                    class="swimlane-toggle-btn"
                    [attr.aria-expanded]="!isSwimlaneCollapsed(lane.id)"
                    (click)="toggleSwimlane(lane.id)"
                  >
                    <span class="lane-chevron">{{ isSwimlaneCollapsed(lane.id) ? '▸' : '▾' }}</span>
                    <div>
                      <h3>{{ lane.title }}</h3>
                      @if (lane.description) {
                        <p>{{ lane.description }}</p>
                      }
                    </div>
                  </button>
                  <span class="card-count-badge">{{ getCardsForSwimlane(lane.id).length }}</span>
                </header>
              }

              @if (!isSwimlaneCollapsed(lane.id)) {
                <div class="kanban-columns">
                  @for (col of columnsState(); track col.id; let colIdx = $index) {
                    <div
                      class="kanban-column"
                      [class.col-collapsed]="isColumnCollapsed(col.id)"
                      [class.drag-over]="activeDropTarget() === dropKey(col.id, lane.id)"
                      [class.wip-reached]="isWipReached(col.id, lane.id)"
                      (dragover)="onColumnDragOver($event, col.id, lane.id)"
                      (dragenter)="activeDropTarget.set(dropKey(col.id, lane.id))"
                      (dragleave)="onDragLeave(col.id, lane.id)"
                      (drop)="onColumnDrop($event, col.id, lane.id)"
                    >
                      <div class="column-header" [style.border-top-color]="col.color || 'var(--primary-color)'">
                        @if (!isColumnCollapsed(col.id)) {
                          <div class="column-title-section">
                            <span
                              class="column-indicator"
                              [style.background-color]="col.color || 'var(--primary-color)'"
                            ></span>
                            <h4 class="column-title">{{ col.title }}</h4>
                            @if (col.stageKind === 'agent') {
                              <span class="stage-kind-pill agent" [title]="col.agentName || 'Automated Agent Stage'">
                                AI
                              </span>
                            } @else if (col.stageKind === 'approval') {
                              <span class="stage-kind-pill gate" [title]="col.approverRole || 'Approval Gate'">
                                GATE
                              </span>
                            } @else if (col.stageKind === 'done') {
                              <span class="stage-kind-pill done" title="Completed stage">DONE</span>
                            }
                            <span class="card-count-badge" [class.limit-reached]="isWipReached(col.id, lane.id)">
                              {{ getFilteredCardsForColumn(col.id, lane.id).length }}
                              @if (col.wipLimit) {
                                /{{ col.wipLimit }}
                              }
                            </span>
                          </div>
                        }

                        <div class="column-header-actions">
                          @if (!isColumnCollapsed(col.id)) {
                            @if (resolvedPermissions().canCreateCard) {
                              <button
                                class="add-card-btn"
                                type="button"
                                (click)="toggleAddInput(col.id, lane.id)"
                                [title]="i18n.views?.addCard || 'Add card'"
                              >
                                +
                              </button>
                            }
                            @if (effectiveAllowStageManagement()) {
                              <button
                                class="col-collapse-btn"
                                type="button"
                                (click)="toggleStageEditor(col)"
                                title="Configure stage"
                              >
                                ⚙
                              </button>
                            }
                          }
                          @if (collapsibleColumns()) {
                            <button
                              class="col-collapse-btn"
                              type="button"
                              (click)="toggleColumnCollapse(col.id)"
                              [attr.aria-expanded]="!isColumnCollapsed(col.id)"
                              [title]="isColumnCollapsed(col.id) ? 'Expand column' : 'Collapse column'"
                            >
                              {{ isColumnCollapsed(col.id) ? '›' : '‹' }}
                            </button>
                          }
                        </div>
                      </div>
                      @if (col.wipLimit && !isColumnCollapsed(col.id)) {
                        <div class="col-wip-track" aria-hidden="true">
                          <div
                            class="col-wip-fill"
                            [class.near]="wipPct(col.id, lane.id, col.wipLimit) >= 80"
                            [class.full]="wipPct(col.id, lane.id, col.wipLimit) >= 100"
                            [style.width.%]="wipPct(col.id, lane.id, col.wipLimit)"
                          ></div>
                        </div>
                      }

                      @if (
                        effectiveAllowStageManagement() && editingStageId() === col.id && !isColumnCollapsed(col.id)
                      ) {
                        <div class="stage-editor-box">
                          <input
                            type="text"
                            class="creator-input"
                            aria-label="Stage title"
                            [value]="stageEditTitle()"
                            (input)="stageEditTitle.set($any($event.target).value)"
                            (keydown.enter)="saveStageEdit(col.id)"
                          />
                          <div class="stage-editor-row">
                            <input
                              type="number"
                              min="0"
                              class="creator-input stage-wip-input"
                              placeholder="WIP limit"
                              aria-label="WIP limit"
                              [value]="stageEditWip() ?? ''"
                              (input)="
                                stageEditWip.set($any($event.target).value ? +$any($event.target).value : undefined)
                              "
                            />
                            <div class="color-swatches">
                              @for (c of stageColorPalette; track c) {
                                <button
                                  type="button"
                                  class="color-dot-btn"
                                  [style.background-color]="c"
                                  [class.selected]="stageEditColor() === c"
                                  (click)="stageEditColor.set(c)"
                                  [attr.aria-label]="'Color ' + c"
                                ></button>
                              }
                            </div>
                          </div>
                          <div class="stage-editor-row">
                            <select
                              class="creator-priority-select"
                              aria-label="Stage kind"
                              [value]="stageEditKind()"
                              (change)="stageEditKind.set($any($event.target).value)"
                            >
                              <option value="human">Human</option>
                              <option value="agent">🤖 Agent</option>
                              <option value="approval">🛡️ Approval</option>
                              <option value="done">Done</option>
                            </select>
                            @if (stageEditKind() === 'agent') {
                              <input
                                type="text"
                                class="creator-input"
                                placeholder="Agent name"
                                [value]="stageEditActor()"
                                (input)="stageEditActor.set($any($event.target).value)"
                              />
                            } @else if (stageEditKind() === 'approval') {
                              <input
                                type="text"
                                class="creator-input"
                                placeholder="Approver role"
                                [value]="stageEditActor()"
                                (input)="stageEditActor.set($any($event.target).value)"
                              />
                            }
                          </div>
                          <div class="stage-editor-actions">
                            <div class="stage-move-btns">
                              <button
                                type="button"
                                class="creator-btn btn-cancel"
                                [disabled]="colIdx === 0"
                                (click)="moveStage(col.id, -1)"
                                title="Move stage left"
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                class="creator-btn btn-cancel"
                                [disabled]="colIdx === columnsState().length - 1"
                                (click)="moveStage(col.id, 1)"
                                title="Move stage right"
                              >
                                →
                              </button>
                              @if (columnsState().length > 1) {
                                <button
                                  type="button"
                                  class="creator-btn btn-danger"
                                  (click)="deleteStage(col.id)"
                                  title="Delete stage"
                                >
                                  Delete
                                </button>
                              }
                            </div>
                            <button type="button" class="creator-btn btn-add" (click)="saveStageEdit(col.id)">
                              Save
                            </button>
                          </div>
                        </div>
                      }

                      @if (isColumnCollapsed(col.id)) {
                        <button
                          type="button"
                          class="collapsed-column-rail"
                          (click)="toggleColumnCollapse(col.id)"
                          [title]="col.title"
                        >
                          <span class="card-count-badge">{{ getFilteredCardsForColumn(col.id, lane.id).length }}</span>
                          <span class="collapsed-col-title">{{ col.title }}</span>
                        </button>
                      } @else {
                        <div class="column-cards-list">
                          @if (columnAddStates()[dropKey(col.id, lane.id)]) {
                            <div class="card-creator-box">
                              <input
                                #titleInput
                                type="text"
                                class="creator-input"
                                [placeholder]="i18n.views?.cardTitlePlaceholder || 'Enter a title for this card...'"
                                [attr.data-add-key]="dropKey(col.id, lane.id)"
                                [value]="newCardTitles()[dropKey(col.id, lane.id)] || ''"
                                (input)="updateNewTitle(col.id, lane.id, $any($event.target).value)"
                                (keydown.enter)="addCard(col.id, lane.id)"
                                (keydown.escape)="toggleAddInput(col.id, lane.id)"
                              />
                              <input
                                type="text"
                                class="creator-input"
                                placeholder="Tags (comma separated, e.g. ui, api)"
                                [value]="newCardTags()[dropKey(col.id, lane.id)] || ''"
                                (input)="updateNewTags(col.id, lane.id, $any($event.target).value)"
                                (keydown.enter)="addCard(col.id, lane.id)"
                              />
                              <div class="creator-bottom-row">
                                <select
                                  class="creator-priority-select"
                                  aria-label="New card type"
                                  [value]="newCardTypes()[dropKey(col.id, lane.id)] || 'story'"
                                  (change)="updateNewType(col.id, lane.id, $any($event.target).value)"
                                >
                                  @for (t of resolvedWorkItemTypes(); track t.id) {
                                    <option [value]="t.id">{{ t.icon }} {{ t.label }}</option>
                                  }
                                </select>
                                <select
                                  class="creator-priority-select"
                                  aria-label="New card priority"
                                  [value]="newCardPriorities()[dropKey(col.id, lane.id)] || 'medium'"
                                  (change)="updateNewPriority(col.id, lane.id, $any($event.target).value)"
                                >
                                  <option value="low">Low</option>
                                  <option value="medium">Medium</option>
                                  <option value="high">High</option>
                                </select>
                              </div>
                              <div class="creator-actions">
                                <button class="creator-btn btn-add" type="button" (click)="addCard(col.id, lane.id)">
                                  {{ i18n.views?.addCard || 'Add Card' }}
                                </button>
                                <button
                                  class="creator-btn btn-cancel"
                                  type="button"
                                  (click)="toggleAddInput(col.id, lane.id)"
                                >
                                  {{ i18n.common.cancel }}
                                </button>
                              </div>
                            </div>
                          }

                          @if (
                            getFilteredCardsForColumn(col.id, lane.id).length === 0 &&
                            !columnAddStates()[dropKey(col.id, lane.id)]
                          ) {
                            <div class="column-empty-state">
                              <span>{{ i18n.views?.noCards || 'Drop work items here' }}</span>
                              @if (resolvedPermissions().canCreateCard) {
                                <button type="button" class="empty-add-link" (click)="toggleAddInput(col.id, lane.id)">
                                  + {{ i18n.views?.addCard || 'Add item' }}
                                </button>
                              }
                            </div>
                          }

                          @for (
                            card of getFilteredCardsForColumn(col.id, lane.id);
                            track card.id;
                            let cardIndex = $index
                          ) {
                            <article
                              [attr.id]="'k-card-' + card.id"
                              class="kanban-card"
                              [class.priority-accent-high]="card.priority === 'high'"
                              [class.priority-accent-medium]="card.priority === 'medium'"
                              [class.priority-accent-low]="card.priority === 'low'"
                              [class.is-bulk-selected]="isBulkSelected(card.id)"
                              [class.is-syncing]="isCardSyncing(card.id)"
                              [draggable]="!dragHandleOnly() && resolvedPermissions().canDragCards"
                              [class.dragging]="activeDraggingCardId() === card.id"
                              [attr.tabindex]="dragHandleOnly() ? -1 : 0"
                              [attr.aria-grabbed]="activeDraggingCardId() === card.id"
                              (dragstart)="onDragStart($event, card)"
                              (dragover)="onCardDragOver($event)"
                              (drop)="onCardDrop($event, col.id, lane.id, cardIndex)"
                              (dragend)="onDragEnd()"
                              (click)="onCardClick(card)"
                              (keydown)="onCardKeyDown($event, card, col.id, lane.id, cardIndex)"
                            >
                              @if (cardTemplate()) {
                                <ng-container
                                  *ngTemplateOutlet="
                                    cardTemplate()!;
                                    context: { $implicit: card, column: col, index: cardIndex }
                                  "
                                ></ng-container>
                              } @else {
                                <ngx-kanban-card
                                  [card]="card"
                                  [column]="col"
                                  [dark]="theme() === 'dark'"
                                  [typeIcon]="getItemTypeIcon(card.itemType)"
                                  [customFieldChips]="cardCustomFieldChips(card)"
                                  [allowBulkActions]="resolvedFeatures().allowBulkActions"
                                  [isBulkSelected]="isBulkSelected(card.id)"
                                  [isSyncing]="isCardSyncing(card.id)"
                                  [isAgentRunning]="isCardAgentRunning(card.id)"
                                  [canDragCards]="resolvedPermissions().canDragCards"
                                  [canDeleteCard]="resolvedPermissions().canDeleteCard"
                                  [canRunAgents]="resolvedPermissions().canRunAgents && !automationPaused()"
                                  [canApprove]="resolvedPermissions().canApprove"
                                  [dragHandleOnly]="dragHandleOnly()"
                                  [dragLabel]="i18n.views?.dragCard || 'Drag card'"
                                  [deleteLabel]="i18n.views?.deleteCard || 'Delete card'"
                                  [formattedDueDate]="card.dueDate ? formatDueDate(card.dueDate) : ''"
                                  [isOverdue]="card.dueDate ? isOverdue(card.dueDate) : false"
                                  [isDueToday]="card.dueDate ? isDueToday(card.dueDate) : false"
                                  (bulkToggle)="toggleBulkCard($event)"
                                  (deleteClicked)="deleteCard($event, card.id)"
                                  (agentAction)="runStageAgent(card, $event)"
                                  (approvalAction)="decideApprovalGate(card, $event)"
                                  (handleDragStart)="onDragStart($event, card)"
                                  (handleDragEnd)="onDragEnd()"
                                  (handleKeyDown)="onCardKeyDown($event, card, col.id, lane.id, cardIndex)"
                                />
                              }
                            </article>
                          }

                          @if (
                            showBottomAddButton() &&
                            resolvedPermissions().canCreateCard &&
                            !columnAddStates()[dropKey(col.id, lane.id)]
                          ) {
                            <button
                              type="button"
                              class="column-quick-add-btn"
                              (click)="toggleAddInput(col.id, lane.id)"
                            >
                              + {{ i18n.views?.addCard || 'Add Card' }}
                            </button>
                          }
                        </div>
                      }
                    </div>
                  }

                  @if (effectiveAllowStageManagement() && laneIdx === 0) {
                    <div class="add-stage-column">
                      @if (showAddStageBox()) {
                        <div class="stage-editor-box">
                          <input
                            type="text"
                            class="creator-input"
                            placeholder="Stage title (e.g. QA Review)"
                            [value]="newStageTitle()"
                            (input)="newStageTitle.set($any($event.target).value)"
                            (keydown.enter)="createStage()"
                            (keydown.escape)="showAddStageBox.set(false)"
                          />
                          <div class="stage-editor-row">
                            <input
                              type="number"
                              min="0"
                              class="creator-input stage-wip-input"
                              placeholder="WIP"
                              [value]="newStageWip() ?? ''"
                              (input)="
                                newStageWip.set($any($event.target).value ? +$any($event.target).value : undefined)
                              "
                            />
                            <div class="color-swatches">
                              @for (c of stageColorPalette; track c) {
                                <button
                                  type="button"
                                  class="color-dot-btn"
                                  [style.background-color]="c"
                                  [class.selected]="newStageColor() === c"
                                  (click)="newStageColor.set(c)"
                                  [attr.aria-label]="'Color ' + c"
                                ></button>
                              }
                            </div>
                          </div>
                          <div class="creator-actions">
                            <button type="button" class="creator-btn btn-add" (click)="createStage()">Add Stage</button>
                            <button type="button" class="creator-btn btn-cancel" (click)="showAddStageBox.set(false)">
                              {{ i18n.common.cancel }}
                            </button>
                          </div>
                        </div>
                      } @else {
                        <button type="button" class="add-stage-btn" (click)="showAddStageBox.set(true)">
                          + Add Stage
                        </button>
                      }
                    </div>
                  }
                </div>
              }
            </section>
          }
        </div>
      }

      @if (enableCardDetails() && selectedCard(); as activeCard) {
        <ngx-kanban-card-drawer
          [card]="activeCard"
          [allCards]="cardsState()"
          [columns]="columnsState()"
          [availableTags]="mergedAvailableTags()"
          [customFieldsSchema]="resolvedCustomFields()"
          [workItemTypes]="resolvedWorkItemTypes()"
          [canEditCard]="resolvedPermissions().canEditCard"
          [canDeleteCard]="resolvedPermissions().canDeleteCard"
          [canRunAgents]="resolvedPermissions().canRunAgents && !automationPaused()"
          [canApprove]="resolvedPermissions().canApprove"
          [isAgentRunning]="isCardAgentRunning(activeCard.id)"
          [currentUser]="currentUser()"
          [dark]="theme() === 'dark'"
          (cardChange)="onCardDrawerUpdate($event)"
          (deleteCard)="onDrawerDeleteCard($event)"
          (agentTrigger)="runStageAgent(activeCard, $event.action)"
          (approvalSubmit)="decideApprovalGate(activeCard, $event.decision, $event.notes)"
          (spawnBugFromSubtask)="spawnBugCard($event, activeCard)"
          (closeDrawer)="selectedCardId.set(null)"
        />
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        height: 100%;
      }
      .ngx-kanban-board {
        display: flex;
        flex-direction: column;
        gap: 16px;
        overflow: auto;
        height: 100%;
        padding: 4px;
      }
      .kanban-swimlane {
        display: flex;
        flex-direction: column;
        gap: 10px;
        min-width: min-content;
      }
      .swimlane-header {
        position: sticky;
        left: 0;
        z-index: 2;
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 4px 2px;
        color: var(--text-primary, #212529);
      }
      .swimlane-header h3 {
        margin: 0;
        font-size: 13px;
        font-weight: 800;
      }
      .swimlane-header p {
        margin: 3px 0 0;
        font-size: 11px;
        color: var(--text-secondary, #6c757d);
      }
      .kanban-columns {
        display: flex;
        align-items: flex-start;
        gap: 20px;
        min-width: min-content;
      }
      .kanban-column {
        flex: 0 0 296px;
        width: 296px;
        max-height: 100%;
        display: flex;
        flex-direction: column;
        background: var(--col-well-bg, #f1f5f9);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 12px;
        box-shadow: var(--shadow-sm, 0 1px 3px rgba(0, 0, 0, 0.04));
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        overflow: hidden;
      }
      .kanban-column.drag-over {
        border-color: var(--primary-color, #6366f1);
        box-shadow: 0 0 0 3px var(--primary-glow, rgba(99, 102, 241, 0.15));
      }
      .kanban-column.wip-reached:not(.drag-over) {
        border-color: var(--ngx-kanban-limit, #f59e0b);
      }
      .column-header {
        padding: 12px 14px 10px;
        border-top: 3px solid var(--primary-color, #6366f1);
        display: flex;
        justify-content: space-between;
        align-items: center;
        background: var(--bg-secondary, #ffffff);
        border-bottom: 1px solid var(--border-color, #e2e8f0);
      }
      .column-title-section {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .column-indicator {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        flex-shrink: 0;
      }
      .column-title {
        margin: 0;
        font-size: 14px;
        font-weight: 700;
        color: var(--text-primary, #212529);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .card-count-badge {
        font-size: 11px;
        font-weight: 700;
        color: var(--text-secondary, #6c757d);
        background: var(--border-color, #e9ecef);
        padding: 2px 7px;
        border-radius: 99px;
      }
      .card-count-badge.limit-reached {
        color: #92400e;
        background: #fef3c7;
      }
      .add-card-btn {
        background: none;
        border: none;
        cursor: pointer;
        color: var(--text-secondary, #6c757d);
        font-size: 16px;
        width: 24px;
        height: 24px;
        border-radius: 4px;
        transition: all 0.15s;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .add-card-btn:hover,
      .add-card-btn:focus-visible {
        background: var(--border-color, #e9ecef);
        color: var(--text-primary, #212529);
        outline: none;
      }
      .column-cards-list {
        flex: 1;
        overflow-y: auto;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        min-height: 100px;
      }
      .column-empty-state {
        padding: 24px 16px;
        text-align: center;
        font-size: 12px;
        color: var(--text-secondary, #888);
        font-style: italic;
        border: 1px dashed var(--border-color, #e2e8f0);
        border-radius: 8px;
      }
      .kanban-card {
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--border-color, #dee2e6);
        border-radius: 10px;
        padding: 12px;
        cursor: grab;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
        transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        display: flex;
        flex-direction: column;
        gap: 10px;
        user-select: none;
      }
      .kanban-card:hover {
        border-color: var(--primary-color, #6366f1);
        box-shadow: var(--shadow-md, 0 4px 6px rgba(0, 0, 0, 0.08));
        transform: translateY(-1px);
      }
      .kanban-card:hover .card-delete-action {
        opacity: 1;
      }
      .kanban-card.dragging {
        opacity: 0.35;
        border-style: dashed;
        border-color: var(--primary-color, #6366f1);
        background: var(--border-light, #f8f9fa);
      }
      .card-creator-box {
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--primary-color, #6366f1);
        border-radius: 8px;
        padding: 10px;
        box-shadow: 0 2px 8px rgba(99, 102, 241, 0.15);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .creator-input {
        width: 100%;
        border: 1px solid var(--border-color, #dee2e6);
        border-radius: 6px;
        padding: 6px 10px;
        font-size: 12px;
        background: var(--bg-secondary, #fff);
        color: var(--text-primary, #212529);
        outline: none;
      }
      .creator-input:focus {
        border-color: var(--primary-color, #6366f1);
      }
      .creator-actions {
        display: flex;
        justify-content: flex-end;
        gap: 6px;
      }
      .creator-btn {
        border: none;
        border-radius: 4px;
        padding: 4px 10px;
        font-size: 11px;
        font-weight: 650;
        cursor: pointer;
        font-family: inherit;
      }
      .creator-btn.btn-add {
        background: var(--primary-color, #6366f1);
        color: #fff;
      }
      .creator-btn.btn-add:hover {
        background: var(--primary-hover, #4f46e5);
      }
      .creator-btn.btn-cancel {
        background: var(--border-light, #f8f9fa);
        color: var(--text-secondary, #495057);
        border: 1px solid var(--border-color, #dee2e6);
      }
      .creator-btn.btn-cancel:hover {
        background: var(--border-color, #e9ecef);
      }
      .ngx-kanban-shell {
        display: flex;
        flex-direction: column;
        gap: 12px;
        height: 100%;
      }
      .kanban-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding: 10px 14px;
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--border-color, #dee2e6);
        border-radius: 10px;
      }
      .toolbar-left,
      .toolbar-right {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .toolbar-search {
        position: relative;
        display: flex;
        align-items: center;
      }
      .search-glyph {
        position: absolute;
        left: 9px;
        font-size: 13px;
        color: #94a3b8;
        pointer-events: none;
      }
      .toolbar-input,
      .toolbar-select {
        border: 1px solid var(--border-color, #cbd5e1);
        background: var(--bg-primary, #f8fafc);
        color: var(--text-primary, #0f172a);
        border-radius: 7px;
        padding: 5px 10px;
        font-size: 12px;
        outline: none;
      }
      .toolbar-input {
        padding-left: 26px;
        padding-right: 24px;
        width: 190px;
      }
      .clear-search-btn {
        position: absolute;
        right: 6px;
        border: none;
        background: none;
        color: #94a3b8;
        cursor: pointer;
        font-size: 11px;
      }
      .priority-filter-group {
        display: inline-flex;
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 7px;
        overflow: hidden;
      }
      .filter-pill {
        border: none;
        background: transparent;
        color: var(--text-secondary, #64748b);
        padding: 5px 9px;
        font-size: 11px;
        font-weight: 650;
        text-transform: capitalize;
        cursor: pointer;
      }
      .filter-pill.active {
        background: var(--primary-color, #4f46e5);
        color: #ffffff;
      }
      .toolbar-stats {
        font-size: 11px;
        font-weight: 600;
        color: var(--text-secondary, #64748b);
      }
      .toolbar-btn {
        border: 1px solid var(--border-color, #cbd5e1);
        background: var(--bg-primary, #f8fafc);
        color: var(--text-primary, #334155);
        border-radius: 7px;
        padding: 4px 10px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .swimlane-toggle-btn {
        display: flex;
        align-items: center;
        gap: 8px;
        border: none;
        background: transparent;
        color: inherit;
        cursor: pointer;
        text-align: left;
        padding: 0;
      }
      .lane-chevron {
        font-size: 12px;
        color: var(--text-secondary, #64748b);
      }
      .column-header-actions {
        display: flex;
        align-items: center;
        gap: 2px;
      }
      .col-collapse-btn {
        border: none;
        background: none;
        color: var(--text-secondary, #64748b);
        width: 24px;
        height: 24px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 15px;
      }
      .col-collapse-btn:hover {
        background: var(--border-color, #e2e8f0);
      }
      .kanban-column.col-collapsed {
        flex: 0 0 54px;
        width: 54px;
        min-height: 260px;
      }
      .collapsed-column-rail {
        flex: 1;
        width: 100%;
        border: none;
        background: transparent;
        color: var(--text-primary, #1e293b);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        padding: 14px 4px;
        cursor: pointer;
      }
      .collapsed-col-title {
        writing-mode: vertical-rl;
        transform: rotate(180deg);
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.4px;
      }
      .creator-bottom-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .creator-priority-select {
        border: 1px solid var(--border-color, #dee2e6);
        border-radius: 5px;
        background: var(--bg-primary, #f8fafc);
        color: var(--text-primary, #1e293b);
        font-size: 11px;
        padding: 3px 6px;
      }
      .column-quick-add-btn {
        border: 1px dashed var(--border-color, #cbd5e1);
        background: transparent;
        color: var(--text-secondary, #64748b);
        border-radius: 8px;
        padding: 8px 10px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        text-align: left;
      }
      .column-quick-add-btn:hover {
        border-color: var(--primary-color, #4f46e5);
        color: var(--primary-color, #4f46e5);
        background: rgba(79, 70, 229, 0.04);
      }
      .kanban-card.priority-accent-high {
        border-left: 3px solid #ef4444;
      }
      .kanban-card.priority-accent-medium {
        border-left: 3px solid #f59e0b;
      }
      .kanban-card.priority-accent-low {
        border-left: 3px solid #10b981;
      }

      /* Dark Mode Support (.dark or ancestor .dark / body.dark / .dark-theme) */
      :host-context(.dark) .ngx-kanban-shell,
      :host-context(body.dark) .ngx-kanban-shell,
      :host-context(.dark-theme) .ngx-kanban-shell,
      .ngx-kanban-shell.dark {
        --bg-primary: #0b1120;
        --bg-secondary: #0f172a;
        --border-color: #334155;
        --border-light: #1e293b;
        --text-primary: #f8fafc;
        --text-secondary: #94a3b8;
      }
      .ngx-kanban-shell.dark .kanban-card,
      :host-context(.dark) .kanban-card {
        background: #1e293b;
        border-color: #334155;
      }
      .add-stage-column {
        flex: 0 0 240px;
      }
      .add-stage-btn {
        width: 100%;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1.5px dashed var(--border-color, #cbd5e1);
        background: transparent;
        color: var(--text-secondary, #64748b);
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
      }
      .add-stage-btn:hover {
        border-color: var(--primary-color, #4f46e5);
        color: var(--primary-color, #4f46e5);
        background: rgba(79, 70, 229, 0.04);
      }
      .stage-editor-box {
        padding: 10px 12px;
        background: var(--bg-secondary, #ffffff);
        border-bottom: 1px solid var(--border-color, #dee2e6);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .add-stage-column .stage-editor-box {
        border: 1px solid var(--primary-color, #4f46e5);
        border-radius: 12px;
      }
      .stage-editor-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 6px;
      }
      .stage-wip-input {
        width: 72px;
      }
      .color-swatches {
        display: flex;
        gap: 4px;
      }
      .color-dot-btn {
        width: 16px;
        height: 16px;
        border-radius: 50%;
        border: 2px solid transparent;
        cursor: pointer;
        padding: 0;
      }
      .color-dot-btn.selected {
        border-color: var(--text-primary, #0f172a);
        transform: scale(1.15);
      }
      .stage-editor-actions {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 6px;
      }
      .stage-move-btns {
        display: flex;
        gap: 4px;
      }
      .creator-btn.btn-danger {
        background: rgba(239, 68, 68, 0.12);
        color: #dc2626;
      }
      .toolbar-btn.active-pill {
        border-color: #ef4444;
        color: #dc2626;
        background: rgba(239, 68, 68, 0.08);
      }
      .ngx-kanban-shell.dark .kanban-column {
        --col-well-bg: #111827;
        border-color: #1f2937;
      }
      .stage-kind-pill {
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.4px;
        padding: 1px 5px;
        border-radius: 4px;
      }
      .stage-kind-pill.agent {
        background: rgba(99, 102, 241, 0.14);
        color: #4f46e5;
      }
      .stage-kind-pill.gate {
        background: rgba(245, 158, 11, 0.16);
        color: #b45309;
      }
      .stage-kind-pill.done {
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
      }
      .col-wip-track {
        height: 3px;
        background: rgba(148, 163, 184, 0.2);
      }
      .col-wip-fill {
        height: 100%;
        background: #6366f1;
        transition: width 0.25s ease;
      }
      .col-wip-fill.near {
        background: #f59e0b;
      }
      .col-wip-fill.full {
        background: #ef4444;
      }
      .agent-fleet-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 13px;
        border-radius: 10px;
        background: linear-gradient(90deg, rgba(99, 102, 241, 0.08), rgba(6, 182, 212, 0.06));
        border: 1px solid rgba(99, 102, 241, 0.22);
        font-size: 11.5px;
      }
      .fleet-stats,
      .fleet-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 7px;
      }
      .fleet-title {
        font-weight: 800;
        color: #4338ca;
      }
      .ngx-kanban-shell.dark .fleet-title,
      .ngx-kanban-shell.dark .stage-kind-pill.agent {
        color: #a5b4fc;
      }
      .ngx-kanban-shell.dark .stage-kind-pill.gate {
        color: #fcd34d;
      }
      .ngx-kanban-shell.dark .stage-kind-pill.done {
        color: #6ee7b7;
      }
      .fleet-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        border: 1px solid transparent;
        border-radius: 999px;
        padding: 2px 9px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        background: rgba(148, 163, 184, 0.14);
        color: inherit;
      }
      .fleet-pill.running {
        background: rgba(99, 102, 241, 0.12);
        color: #4f46e5;
      }
      .fleet-pill.approval {
        background: rgba(245, 158, 11, 0.14);
        color: #b45309;
      }
      .fleet-pill.failed {
        background: rgba(239, 68, 68, 0.12);
        color: #dc2626;
      }
      .fleet-pill.active {
        border-color: currentColor;
        box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.15);
      }
      .fleet-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
      }
      .fleet-metric {
        font-family: 'SF Mono', Consolas, monospace;
        font-size: 11px;
        font-weight: 600;
        color: #64748b;
        padding: 1px 6px;
        border-radius: 5px;
        background: rgba(148, 163, 184, 0.12);
      }
      .fleet-kill-btn.paused {
        background: #f59e0b;
        border-color: #f59e0b;
        color: #0f172a;
      }
      .avatar-stack {
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .stack-avatar-btn {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: 2px solid transparent;
        background: #4f46e5;
        color: #ffffff;
        font-size: 9.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .stack-avatar-btn.selected {
        border-color: #f59e0b;
        transform: scale(1.1);
      }
      .toolbar-btn.primary-create {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #ffffff;
      }
      .quick-create-banner {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        padding: 10px 14px;
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--primary-color, #4f46e5);
        border-radius: 10px;
      }
      .flex-grow-input {
        flex: 1;
        min-width: 180px;
      }
      .kanban-sync-banner,
      .kanban-alert-banner,
      .kanban-bulk-bar {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        padding: 7px 12px;
        border-radius: 8px;
        font-size: 12px;
        font-weight: 600;
        border: 1px solid rgba(79, 70, 229, 0.3);
        background: rgba(79, 70, 229, 0.08);
      }
      .kanban-sync-banner {
        border-color: rgba(14, 165, 233, 0.35);
        color: #0369a1;
      }
      .kanban-alert-banner {
        justify-content: space-between;
        background: rgba(245, 158, 11, 0.14);
        border-color: rgba(245, 158, 11, 0.4);
        color: #92400e;
      }
      .banner-close-btn {
        border: 0;
        background: transparent;
        color: inherit;
        cursor: pointer;
      }
      .kanban-card.is-bulk-selected {
        outline: 2px solid #4f46e5;
      }
      .kanban-card.is-syncing {
        opacity: 0.72;
      }
      .empty-add-link {
        display: block;
        margin: 6px auto 0;
        border: none;
        background: transparent;
        color: var(--primary-color, #4f46e5);
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .ngx-kanban-shell.dark .kanban-toolbar,
      .ngx-kanban-shell.dark .quick-create-banner,
      .ngx-kanban-shell.dark .stage-editor-box,
      .ngx-kanban-shell.dark .card-creator-box,
      .ngx-kanban-shell.dark .column-header {
        background: #0f172a;
        border-color: #1f2937;
      }
      .ngx-kanban-shell.dark .toolbar-input,
      .ngx-kanban-shell.dark .toolbar-select,
      .ngx-kanban-shell.dark .toolbar-btn,
      .ngx-kanban-shell.dark .creator-input,
      .ngx-kanban-shell.dark .creator-priority-select {
        background: #1e293b;
        border-color: #334155;
        color: #f8fafc;
      }
      .ngx-kanban-shell.dark .kanban-alert-banner {
        color: #fcd34d;
        background: rgba(245, 158, 11, 0.16);
      }
      .ngx-kanban-shell.dark .kanban-sync-banner {
        color: #7dd3fc;
      }
      .ngx-kanban-shell.dark .kanban-bulk-bar {
        color: #e0e7ff;
      }
      .ngx-kanban-shell.dark .empty-add-link {
        color: #a5b4fc;
      }
    `,
  ],
})
export class KanbanComponent {
  private static nextCardId = 0;
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  readonly i18n = inject(NGX_CORE_I18N);
  readonly stageColorPalette = STAGE_COLOR_PALETTE;

  columns = input<KanbanColumn[]>([]);
  cards = input<KanbanCard[]>([]);
  swimlanes = input<KanbanSwimlane[]>([]);
  config = input<Partial<KanbanBoardConfig> | null>(null);
  loading = input(false);
  syncingCardIds = input<string[]>([]);
  errorMessage = input<string | null>(null);
  groupBy = model<'none' | 'itemType' | 'priority' | 'assignee'>('none');
  viewMode = model<'board' | 'list' | 'analytics'>('board');
  optimisticUpdates = input(true);
  dragHandleOnly = input(false);
  allowSameColumnReorder = input(true);
  theme = input<'light' | 'dark'>('light');
  showToolbar = input(true);
  showSearch = input(true);
  showFilters = input(true);
  showBottomAddButton = input(true);
  collapsibleColumns = input(true);
  allowStageManagement = input(true);
  enableCardDetails = input(true);
  asyncAgentDelayMs = input(0);
  currentUser = input('You');

  @ContentChild('cardTemplate')
  cardTemplateSignal?: TemplateRef<{ $implicit: KanbanCard; column: KanbanColumn; index: number }>;
  cardTemplate = computed(() => this.cardTemplateSignal);

  cardMoved = output<KanbanCardMoveEvent>();
  cardMoveRejected = output<KanbanMoveRejectedEvent>();
  cardClicked = output<KanbanCard>();
  cardAdded = output<{ columnId: string; title: string; swimlaneId?: string; card: KanbanCard }>();
  cardUpdated = output<KanbanCard>();
  cardDeleted = output<string>();
  columnsChange = output<KanbanColumn[]>();
  stageAdded = output<KanbanColumn>();
  stageUpdated = output<KanbanColumn>();
  stageDeleted = output<string>();
  agentAction = output<{ card: KanbanCard; stage: KanbanColumn; action: KanbanAgentActionType }>();
  automationPausedChange = output<boolean>();
  approvalDecision = output<{
    card: KanbanCard;
    stage: KanbanColumn;
    decision: 'approved' | 'rejected';
    notes?: string;
  }>();
  testReportGenerated = output<{ card: KanbanCard; report: KanbanTestReport }>();
  bulkAction = output<KanbanBulkActionEvent>();
  boardExport = output<KanbanBoardExportEvent>();
  configChange = output<KanbanBoardConfig>();

  columnsState = signal<KanbanColumn[]>([]);
  cardsState = signal<KanbanCard[]>([]);
  selectedCardId = signal<string | null>(null);
  selectedBulkIds = signal<string[]>([]);
  runningCardIds = signal<Set<string>>(new Set());
  runningCardIdList = computed(() => [...this.runningCardIds()]);
  localNotice = signal<string | null>(null);
  private noticeTimer: ReturnType<typeof setTimeout> | null = null;
  private pendingAgentTimers = new Map<string, ReturnType<typeof setTimeout>>();
  columnAddStates = signal<Record<string, boolean>>({});
  newCardTitles = signal<Record<string, string>>({});
  newCardTags = signal<Record<string, string>>({});
  newCardPriorities = signal<Record<string, 'low' | 'medium' | 'high'>>({});
  newCardTypes = signal<Record<string, KanbanWorkItemType>>({});
  showQuickCreateBar = signal(false);
  quickTitle = signal('');
  quickType = signal<KanbanWorkItemType>('story');
  quickEpic = signal('');
  quickColumnId = signal('');
  collapsedColumns = signal<Record<string, boolean>>({});
  collapsedSwimlanes = signal<Record<string, boolean>>({});
  searchQuery = signal('');
  priorityFilter = signal<'all' | 'high' | 'medium' | 'low'>('all');
  assigneeFilter = signal<string>('all');
  tagFilter = signal<string>('all');
  itemTypeFilter = signal<'all' | KanbanWorkItemType>('all');
  blockedOnlyFilter = signal(false);
  agentFilter = signal<'all' | 'running' | 'approval' | 'failed'>('all');
  automationPaused = signal(false);
  activeDraggingCardId = signal<string | null>(null);
  activeDropTarget = signal<string | null>(null);

  // Dynamic Stage Setup State
  showAddStageBox = signal(false);
  newStageTitle = signal('');
  newStageColor = signal(STAGE_COLOR_PALETTE[0]);
  newStageWip = signal<number | undefined>(undefined);
  editingStageId = signal<string | null>(null);
  stageEditTitle = signal('');
  stageEditColor = signal(STAGE_COLOR_PALETTE[0]);
  stageEditWip = signal<number | undefined>(undefined);
  stageEditKind = signal<KanbanStageKind>('human');
  stageEditActor = signal('');

  readonly priorityOptions: ('all' | 'high' | 'medium' | 'low')[] = ['all', 'high', 'medium', 'low'];

  @ViewChildren('titleInput') titleInputs?: QueryList<ElementRef<HTMLInputElement>>;

  selectedCard = computed(() => {
    const id = this.selectedCardId();
    return id ? (this.cardsState().find(c => c.id === id) ?? null) : null;
  });

  swimlaneSections = computed<SwimlaneSection[]>(() => {
    const lanes = this.swimlanes();
    if (lanes.length > 0) {
      return lanes.map(lane => ({ ...lane, isDefault: false }));
    }
    const mode = this.groupBy();
    if (mode === 'none') {
      return [{ id: DEFAULT_LANE_ID, title: '', isDefault: true }];
    }
    const keys = new Set<string>();
    for (const card of this.cardsState()) {
      keys.add(this.resolveGroupKey(card, mode));
    }
    if (keys.size === 0) {
      return [{ id: DEFAULT_LANE_ID, title: '', isDefault: true }];
    }
    return [...keys].map(k => ({ id: k, title: k, isDefault: false }));
  });

  availableAssignees = computed(() => {
    const names = new Set<string>();
    for (const card of this.cardsState()) {
      if (card.assignee?.name) names.add(card.assignee.name);
    }
    return [...names].sort((a, b) => a.localeCompare(b));
  });

  assigneeSummaries = computed(() => {
    const seen = new Map<string, string>();
    for (const card of this.cardsState()) {
      if (card.assignee?.name && !seen.has(card.assignee.name)) {
        seen.set(card.assignee.name, card.assignee.initials);
      }
    }
    return [...seen.entries()].slice(0, 5).map(([name, initials]) => ({ name, initials }));
  });

  resolvedPermissions = computed(() => ({
    canCreateCard: true,
    canEditCard: true,
    canDeleteCard: true,
    canDragCards: true,
    canManageStages: this.allowStageManagement(),
    canApprove: true,
    canRunAgents: true,
    ...(this.config()?.permissions ?? {}),
  }));

  resolvedRules = computed(() => ({
    enforceTransitions: false,
    preventBlockedAdvance: false,
    requireApprovalBeforeAdvance: false,
    ...(this.config()?.rules ?? {}),
  }));

  resolvedFeatures = computed(() => ({
    showToolbar: this.showToolbar(),
    showSearch: this.showSearch(),
    showFilters: this.showFilters(),
    showQuickCreate: true,
    showListView: true,
    showAnalytics: true,
    allowExport: true,
    allowBulkActions: true,
    showAgentFleetBar: true,
    ...(this.config()?.features ?? {}),
  }));

  showAgentFleetBar = computed(
    () =>
      this.resolvedFeatures().showAgentFleetBar &&
      this.columnsState().some(c => c.stageKind === 'agent' || c.stageKind === 'approval')
  );

  fleetMetrics = computed(() => {
    const approvalCols = new Set(
      this.columnsState()
        .filter(c => c.stageKind === 'approval')
        .map(c => c.id)
    );
    const localRunning = this.runningCardIds();
    let running = 0;
    let awaitingApproval = 0;
    let failed = 0;
    let tokens = 0;
    let costUsd = 0;
    for (const c of this.cardsState()) {
      if (localRunning.has(c.id) || c.agentRun?.status === 'running') running++;
      if (approvalCols.has(c.columnId) && c.approvalGate?.status !== 'approved') awaitingApproval++;
      if (c.agentRun?.status === 'failed') failed++;
      tokens += c.agentRun?.tokensUsed ?? 0;
      costUsd += c.agentRun?.costUsd ?? 0;
    }
    return { running, awaitingApproval, failed, tokens, costUsd };
  });

  effectiveShowToolbar = computed(() => this.resolvedFeatures().showToolbar);
  effectiveShowSearch = computed(() => this.resolvedFeatures().showSearch);
  effectiveShowFilters = computed(() => this.resolvedFeatures().showFilters);
  effectiveAllowStageManagement = computed(
    () => this.allowStageManagement() && this.resolvedPermissions().canManageStages
  );

  resolvedWorkItemTypes = computed(() => {
    const types = this.config()?.workItemTypes;
    return types && types.length > 0 ? types : DEFAULT_WORK_ITEM_TYPES;
  });

  resolvedCustomFields = computed(() => this.config()?.customFields ?? []);

  mergedAvailableTags = computed(() => {
    const tags = new Set([...this.availableTags(), ...(this.config()?.suggestedTags ?? [])]);
    return [...tags].sort((a, b) => a.localeCompare(b));
  });

  activeBannerMessage = computed(() => this.errorMessage() || this.localNotice());

  availableTags = computed(() => {
    const tags = new Set<string>();
    for (const card of this.cardsState()) {
      for (const tag of card.tags || []) {
        tags.add(tag);
      }
    }
    return [...tags].sort((a, b) => a.localeCompare(b));
  });

  hasActiveFilters = computed(
    () =>
      this.searchQuery().trim().length > 0 ||
      this.priorityFilter() !== 'all' ||
      this.assigneeFilter() !== 'all' ||
      this.tagFilter() !== 'all' ||
      this.itemTypeFilter() !== 'all' ||
      this.blockedOnlyFilter() ||
      this.agentFilter() !== 'all'
  );

  filteredAllCards = computed(() => this.cardsState().filter(c => this.matchesFilters(c)));
  visibleCardsCount = computed(() => this.filteredAllCards().length);

  boardMetrics = computed(() => {
    const doneIds = new Set(
      this.columnsState()
        .filter(c => c.stageKind === 'done')
        .map(c => c.id)
    );
    let totalPoints = 0;
    let donePoints = 0;
    for (const c of this.cardsState()) {
      totalPoints += c.storyPoints || 0;
      if (doneIds.has(c.columnId) || c.agentRun?.prStatus === 'merged') {
        donePoints += c.storyPoints || 0;
      }
    }
    return { totalPoints, donePoints };
  });

  constructor() {
    effect(() => {
      this.columnsState.set(this.columns());
    });
    effect(() => {
      this.cardsState.set(this.cards());
    });
    this.destroyRef.onDestroy(() => {
      if (this.noticeTimer) {
        clearTimeout(this.noticeTimer);
        this.noticeTimer = null;
      }
      for (const timer of this.pendingAgentTimers.values()) {
        clearTimeout(timer);
      }
      this.pendingAgentTimers.clear();
    });
  }

  dropKey(columnId: string, laneId: string): string {
    return `${laneId}::${columnId}`;
  }

  isCardAgentRunning(cardId: string): boolean {
    return this.runningCardIds().has(cardId);
  }

  isCardSyncing(cardId: string): boolean {
    return this.syncingCardIds().includes(cardId);
  }

  isBulkSelected(cardId: string): boolean {
    return this.selectedBulkIds().includes(cardId);
  }

  toggleBulkCard(cardId: string): void {
    this.selectedBulkIds.update(ids => (ids.includes(cardId) ? ids.filter(id => id !== cardId) : [...ids, cardId]));
  }

  toggleSelectAllVisible(): void {
    const visibleIds = this.filteredAllCards().map(c => c.id);
    const current = new Set(this.selectedBulkIds());
    const allSelected = visibleIds.length > 0 && visibleIds.every(id => current.has(id));
    this.selectedBulkIds.set(allSelected ? [] : visibleIds);
  }

  clearBulkSelection(): void {
    this.selectedBulkIds.set([]);
  }

  executeBulkMove(targetColumnId: string): void {
    const ids = this.selectedBulkIds();
    if (!targetColumnId || ids.length === 0) return;
    this.bulkAction.emit({ action: 'move', cardIds: [...ids], value: targetColumnId });
    if (this.optimisticUpdates()) {
      const idSet = new Set(ids);
      this.cardsState.update(list => list.map(c => (idSet.has(c.id) ? { ...c, columnId: targetColumnId } : c)));
    }
    this.clearBulkSelection();
  }

  executeBulkPriority(priority: string): void {
    const ids = this.selectedBulkIds();
    if (!priority || ids.length === 0) return;
    const typed = priority as 'low' | 'medium' | 'high';
    this.bulkAction.emit({ action: 'priority', cardIds: [...ids], value: typed });
    if (this.optimisticUpdates()) {
      const idSet = new Set(ids);
      this.cardsState.update(list => list.map(c => (idSet.has(c.id) ? { ...c, priority: typed } : c)));
    }
    this.clearBulkSelection();
  }

  executeBulkDelete(): void {
    const ids = this.selectedBulkIds();
    if (!this.resolvedPermissions().canDeleteCard || ids.length === 0) return;
    this.bulkAction.emit({ action: 'delete', cardIds: [...ids] });
    if (this.optimisticUpdates()) {
      const idSet = new Set(ids);
      this.cardsState.update(list => list.filter(c => !idSet.has(c.id)));
      if (this.selectedCardId() && idSet.has(this.selectedCardId()!)) {
        this.selectedCardId.set(null);
      }
    }
    this.clearBulkSelection();
  }

  exportBoard(format: 'json' | 'csv'): void {
    const columns = this.columnsState();
    const cards = this.cardsState();
    this.boardExport.emit({ format, columns, cards });
    if (typeof document === 'undefined') return;

    let content: string;
    let mime: string;
    if (format === 'json') {
      content = JSON.stringify({ boardId: this.config()?.boardId ?? 'kanban-board', columns, cards }, null, 2);
      mime = 'application/json';
    } else {
      const csvEscape = (v: unknown): string => {
        const s = String(v ?? '');
        const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
        return `"${safe.replaceAll('"', '""')}"`;
      };
      const headers = [
        'id',
        'key',
        'type',
        'title',
        'columnId',
        'priority',
        'assignee',
        'storyPoints',
        'tags',
        'blocked',
      ];
      const rows = cards.map(c =>
        [
          c.id,
          c.key ?? '',
          c.itemType ?? 'story',
          c.title,
          c.columnId,
          c.priority ?? '',
          c.assignee?.name ?? '',
          c.storyPoints ?? '',
          (c.tags ?? []).join('|'),
          c.blocked ? 'true' : 'false',
        ]
          .map(csvEscape)
          .join(',')
      );
      content = [headers.join(','), ...rows].join('\n');
      mime = 'text/csv;charset=utf-8;';
    }
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${this.config()?.boardId || 'kanban-board'}.${format}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  cardCustomFieldChips(card: KanbanCard): { label: string; value: string }[] {
    const schema = this.resolvedCustomFields();
    const values = card.customFields;
    if (!schema.length || !values) return [];
    const chips: { label: string; value: string }[] = [];
    for (const field of schema) {
      if (!field.showOnCard) continue;
      const raw = values[field.key];
      if (raw === undefined || raw === null || raw === '') continue;
      chips.push({ label: field.label, value: typeof raw === 'boolean' ? (raw ? 'Yes' : 'No') : String(raw) });
      if (chips.length >= 3) break;
    }
    return chips;
  }

  dismissBanner(): void {
    this.localNotice.set(null);
    if (this.noticeTimer) {
      clearTimeout(this.noticeTimer);
      this.noticeTimer = null;
    }
  }

  private showNotice(message: string): void {
    this.localNotice.set(message);
    if (this.noticeTimer) clearTimeout(this.noticeTimer);
    this.noticeTimer = setTimeout(() => {
      this.localNotice.set(null);
      this.noticeTimer = null;
    }, 4500);
  }

  toggleAssigneeAvatar(name: string): void {
    this.assigneeFilter.set(this.assigneeFilter() === name ? 'all' : name);
  }

  getSubtaskPct(card: KanbanCard): number {
    const list = card.subtasks || [];
    if (!list.length) return 0;
    return Math.round((this.getSubtasksDone(card) / list.length) * 100);
  }

  createQuickWorkItem(): void {
    const title = this.quickTitle().trim();
    const targetCol = this.quickColumnId() || this.columnsState()[0]?.id;
    if (!title || !targetCol) return;
    const nextNum = 100 + KanbanComponent.nextCardId++;
    const created: KanbanCard = {
      id: `card-${Date.now()}-${nextNum}`,
      key: `${this.quickType() === 'bug' ? 'BUG' : 'SDLC'}-${nextNum}`,
      itemType: this.quickType(),
      title,
      columnId: targetCol,
      priority: 'medium',
      ...(this.quickEpic().trim() ? { epicName: this.quickEpic().trim(), epicColor: '#8b5cf6' } : {}),
      activityLog: [
        {
          id: `act-${Date.now()}`,
          actor: this.currentUser(),
          actorType: 'human',
          action: 'Created work item',
          timestamp: new Date(),
        },
      ],
    };
    if (this.optimisticUpdates()) {
      this.cardsState.update(list => [...list, created]);
    }
    this.cardAdded.emit({ columnId: targetCol, title, card: created });
    this.quickTitle.set('');
    this.quickEpic.set('');
    this.showQuickCreateBar.set(false);
  }

  changeCardStage(card: KanbanCard, targetColumnId: string): void {
    if (!targetColumnId || card.columnId === targetColumnId) return;
    this.moveCard(card.id, targetColumnId, this.cardLaneId(card), 0);
  }

  spawnBugCard(subtask: KanbanSubtask, parentCard: KanbanCard): void {
    const codingCol =
      this.columnsState().find(c => c.id.includes('coding') || c.id.includes('todo')) || this.columnsState()[0];
    if (!codingCol) return;
    const nextNum = 100 + KanbanComponent.nextCardId++;
    const bugCard: KanbanCard = {
      id: `bug-card-${Date.now()}-${nextNum}`,
      key: `BUG-${nextNum}`,
      itemType: 'bug',
      title: `Fix: ${subtask.title}`,
      description: `Escalated from failed test/subtask on ${parentCard.key || parentCard.title}.`,
      columnId: codingCol.id,
      priority: 'high',
      tags: ['bug', ...(parentCard.tags || []).slice(0, 2)],
      epicName: parentCard.epicName,
      assignee: { name: 'Coding Agent', initials: 'CA' },
      activityLog: [
        {
          id: `act-${Date.now()}`,
          actor: 'QA Testing Agent',
          actorType: 'agent',
          action: `Spawned bug from ${parentCard.key || parentCard.id}`,
          timestamp: new Date(),
        },
      ],
    };
    if (this.optimisticUpdates()) {
      this.cardsState.update(list => [bugCard, ...list]);
    }
    this.cardAdded.emit({ columnId: codingCol.id, title: bugCard.title, card: bugCard });
  }

  getItemTypeIcon(itemType?: KanbanWorkItemType): string {
    const match = this.resolvedWorkItemTypes().find(t => t.id === (itemType || 'story'));
    return match?.icon ?? '📖';
  }

  getCardsForColumn(columnId: string, laneId = DEFAULT_LANE_ID): KanbanCard[] {
    return this.cardsState().filter(card => card.columnId === columnId && this.cardLaneId(card) === laneId);
  }

  getFilteredCardsForColumn(columnId: string, laneId = DEFAULT_LANE_ID): KanbanCard[] {
    return this.getCardsForColumn(columnId, laneId).filter(card => this.matchesFilters(card));
  }

  getCardsForSwimlane(laneId: string): KanbanCard[] {
    return this.cardsState().filter(card => this.cardLaneId(card) === laneId && this.matchesFilters(card));
  }

  getSubtasksDone(card: KanbanCard): number {
    return (card.subtasks || []).filter(s => s.done).length;
  }

  toggleAgentFilter(filter: 'running' | 'approval' | 'failed'): void {
    this.agentFilter.update(cur => (cur === filter ? 'all' : filter));
  }

  toggleAutomationPaused(): void {
    const next = !this.automationPaused();
    this.automationPaused.set(next);
    this.automationPausedChange.emit(next);
  }

  formatFleetTokens(tokens: number): string {
    return tokens >= 1000 ? `${(tokens / 1000).toFixed(1)}k` : `${tokens}`;
  }

  wipPct(columnId: string, laneId: string, limit: number): number {
    if (!limit) return 0;
    return Math.min(100, Math.round((this.getCardsForColumn(columnId, laneId).length / limit) * 100));
  }

  private matchesFilters(card: KanbanCard): boolean {
    if (this.blockedOnlyFilter() && !card.blocked) return false;
    const af = this.agentFilter();
    if (af === 'running' && !this.isCardAgentRunning(card.id) && card.agentRun?.status !== 'running') return false;
    if (af === 'failed' && card.agentRun?.status !== 'failed') return false;
    if (af === 'approval') {
      const col = this.columnsState().find(c => c.id === card.columnId);
      if (col?.stageKind !== 'approval' || card.approvalGate?.status === 'approved') return false;
    }
    const itemType = this.itemTypeFilter();
    if (itemType !== 'all' && (card.itemType || 'story') !== itemType) return false;
    const prio = this.priorityFilter();
    if (prio !== 'all' && card.priority !== prio) return false;
    const assignee = this.assigneeFilter();
    if (assignee !== 'all' && card.assignee?.name !== assignee) return false;
    const tag = this.tagFilter();
    if (tag !== 'all' && !(card.tags || []).includes(tag)) return false;
    const q = this.searchQuery().trim().toLowerCase();
    if (!q) return true;
    return (
      card.title.toLowerCase().includes(q) ||
      (card.key && card.key.toLowerCase().includes(q)) ||
      (card.description && card.description.toLowerCase().includes(q)) ||
      (card.tags && card.tags.some(t => t.toLowerCase().includes(q))) ||
      false
    );
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.priorityFilter.set('all');
    this.assigneeFilter.set('all');
    this.tagFilter.set('all');
    this.itemTypeFilter.set('all');
    this.blockedOnlyFilter.set(false);
    this.agentFilter.set('all');
  }

  toggleStageEditor(col: KanbanColumn): void {
    if (this.editingStageId() === col.id) {
      this.editingStageId.set(null);
      return;
    }
    this.editingStageId.set(col.id);
    this.stageEditTitle.set(col.title);
    this.stageEditColor.set(col.color || STAGE_COLOR_PALETTE[0]);
    this.stageEditWip.set(col.wipLimit);
    this.stageEditKind.set(col.stageKind || 'human');
    this.stageEditActor.set(col.stageKind === 'agent' ? col.agentName || '' : col.approverRole || '');
  }

  saveStageEdit(colId: string): void {
    const title = this.stageEditTitle().trim();
    if (!title) return;
    const kind = this.stageEditKind();
    const actor = this.stageEditActor().trim();
    let updatedCol: KanbanColumn | undefined;
    const next = this.columnsState().map(c => {
      if (c.id !== colId) return c;
      updatedCol = {
        ...c,
        title,
        color: this.stageEditColor(),
        wipLimit: this.stageEditWip() && this.stageEditWip()! > 0 ? this.stageEditWip() : undefined,
        stageKind: kind,
        agentName: kind === 'agent' ? actor || c.agentName : undefined,
        approverRole: kind === 'approval' ? actor || c.approverRole : undefined,
      };
      return updatedCol;
    });
    if (this.optimisticUpdates()) {
      this.columnsState.set(next);
    }
    if (updatedCol) this.stageUpdated.emit(updatedCol);
    this.columnsChange.emit(next);
    this.editingStageId.set(null);
  }

  runStageAgent(card: KanbanCard, action: KanbanAgentActionType): void {
    const cols = this.columnsState();
    const stageIdx = cols.findIndex(c => c.id === card.columnId);
    const stage = cols[stageIdx];
    if (!stage) return;

    if (this.automationPaused() && (action === 'run' || action === 'retry' || action === 'resume')) {
      this.showNotice('Agent automation is paused. Click "Resume Agents" in the fleet bar to run.');
      return;
    }

    this.agentAction.emit({ card, stage, action });
    if (!this.optimisticUpdates()) return;

    if (action === 'pause' || action === 'cancel') {
      const pending = this.pendingAgentTimers.get(card.id);
      if (pending) {
        clearTimeout(pending);
        this.pendingAgentTimers.delete(card.id);
      }
      this.runningCardIds.update(set => {
        const next = new Set(set);
        next.delete(card.id);
        return next;
      });
      const status = action === 'pause' ? 'paused' : 'cancelled';
      const updatedCard: KanbanCard = {
        ...card,
        agentRun: {
          agentName: card.agentRun?.agentName || stage.agentName || stage.title,
          ...card.agentRun,
          status,
          lastRunAt: new Date(),
        },
        activityLog: [
          {
            id: `act-${Date.now()}`,
            actor: this.currentUser(),
            actorType: 'human',
            action: action === 'pause' ? `Paused ${stage.title} agent` : `Cancelled ${stage.title} agent run`,
            timestamp: new Date(),
          },
          ...(card.activityLog || []),
        ],
      };
      this.cardsState.update(cards => cards.map(c => (c.id === card.id ? updatedCard : c)));
      this.cardUpdated.emit(updatedCard);
      return;
    }

    if (action === 'rollback') {
      const prevCol = cols[Math.max(0, stageIdx - 1)];
      if (prevCol && prevCol.id !== card.columnId) {
        this.moveCard(card.id, prevCol.id, this.cardLaneId(card), 0);
      }
      return;
    }

    const mappedAction: 'run' | 'fail-bug' = action === 'fail-bug' ? 'fail-bug' : 'run';
    const delay = this.asyncAgentDelayMs();
    if (delay > 0) {
      const prevTimer = this.pendingAgentTimers.get(card.id);
      if (prevTimer) clearTimeout(prevTimer);
      this.runningCardIds.update(set => new Set([...set, card.id]));
      const timer = setTimeout(() => {
        this.pendingAgentTimers.delete(card.id);
        this.runningCardIds.update(set => {
          const next = new Set(set);
          next.delete(card.id);
          return next;
        });
        const latest = this.cardsState().find(c => c.id === card.id) || card;
        this.executeAgentTransition(latest, stage, stageIdx, cols, mappedAction);
      }, delay);
      this.pendingAgentTimers.set(card.id, timer);
      return;
    }

    this.executeAgentTransition(card, stage, stageIdx, cols, mappedAction);
  }

  private executeAgentTransition(
    card: KanbanCard,
    stage: KanbanColumn,
    stageIdx: number,
    cols: KanbanColumn[],
    action: 'run' | 'fail-bug'
  ): void {
    const agentLabel = stage.agentName || stage.title;
    const now = new Date();
    const prevIteration = card.agentRun?.iteration ?? 1;
    const targetColId =
      action === 'fail-bug'
        ? stage.rejectColumnId || stage.id
        : stage.nextColumnId || cols[stageIdx + 1]?.id || stage.id;
    const nextStage = cols.find(c => c.id === targetColId);
    const isTestingStage =
      stage.id.includes('test') || agentLabel.toLowerCase().includes('test') || agentLabel.toLowerCase().includes('qa');

    let updatedSubtasks = [...(card.subtasks || [])];
    let updatedReport = card.agentRun?.report;

    if (action === 'fail-bug') {
      updatedSubtasks = [
        ...updatedSubtasks,
        {
          id: `bug-${Date.now()}`,
          title: `Fix regression logged by ${agentLabel} (Iter #${prevIteration})`,
          done: false,
          status: 'todo',
          kind: 'bug-fix',
          priority: 'high',
        },
      ];
      if (isTestingStage) {
        updatedReport = {
          total: 6,
          passed: 5,
          failed: 1,
          coveragePct: 86,
          summary: `1 regression found by ${agentLabel}; returned to Coding stage.`,
          generatedAt: now,
        };
        this.testReportGenerated.emit({ card, report: updatedReport });
      }
    } else if (isTestingStage) {
      if (!updatedSubtasks.some(s => s.kind === 'test-case')) {
        updatedSubtasks.push({
          id: `tc-${Date.now()}`,
          title: `Automated E2E verification for ${card.key || card.title}`,
          done: true,
          status: 'done',
          kind: 'test-case',
          testResult: 'passed',
        });
      } else {
        updatedSubtasks = updatedSubtasks.map(s =>
          s.kind === 'test-case' ? { ...s, done: true, status: 'done', testResult: 'passed' } : s
        );
      }
      updatedReport = {
        total: Math.max(updatedSubtasks.filter(s => s.kind === 'test-case').length, 6),
        passed: Math.max(updatedSubtasks.filter(s => s.kind === 'test-case').length, 6),
        failed: 0,
        coveragePct: 94,
        summary: `All test cases executed cleanly by ${agentLabel}. Ready to merge PR.`,
        generatedAt: now,
      };
      this.testReportGenerated.emit({ card, report: updatedReport });
    }

    const nextIteration = action === 'fail-bug' ? prevIteration + 1 : prevIteration;
    const maxIter = card.agentRun?.maxIterations ?? stage.maxIterations;
    const newStatus = action === 'fail-bug' ? 'failed' : 'passed';
    const newLog = {
      id: `log-${Date.now()}`,
      timestamp: now,
      level: action === 'fail-bug' ? ('error' as const) : ('info' as const),
      toolName: agentLabel,
      message:
        action === 'fail-bug'
          ? `Regression flagged on iteration #${prevIteration}; routed back to ${nextStage?.title || 'Coding'}.`
          : `Stage "${stage.title}" completed cleanly${nextStage ? ` -> ${nextStage.title}` : ''}.`,
    };
    const historyEntry = {
      id: `hist-${Date.now()}`,
      agentName: agentLabel,
      iteration: prevIteration,
      status: newStatus as 'failed' | 'passed',
      model: card.agentRun?.model,
      durationMs: this.asyncAgentDelayMs() || 450,
      tokensUsed: 1200,
      costUsd: 0.004,
      summary: newLog.message,
      finishedAt: now,
    };

    if (action === 'fail-bug' && maxIter && nextIteration > maxIter) {
      this.showNotice(
        `"${card.key || card.title}" reached max iterations (${prevIteration}/${maxIter}). Human review recommended.`
      );
    }

    const updatedCard: KanbanCard = {
      ...card,
      columnId: targetColId,
      subtasks: updatedSubtasks,
      agentRun: {
        ...card.agentRun,
        agentName: agentLabel,
        status: newStatus,
        iteration: nextIteration,
        lastRunAt: now,
        tokensUsed: (card.agentRun?.tokensUsed ?? 0) + 1200,
        costUsd: Number(((card.agentRun?.costUsd ?? 0) + 0.004).toFixed(4)),
        branchName: card.agentRun?.branchName || `feat/${(card.key || card.id).toLowerCase()}`,
        prStatus:
          nextStage?.stageKind === 'done'
            ? 'merged'
            : stage.id.includes('coding') || card.agentRun?.prStatus
              ? card.agentRun?.prStatus || 'open'
              : undefined,
        summary:
          action === 'fail-bug'
            ? `${agentLabel} flagged a defect and routed back to ${nextStage?.title || 'Coding'}.`
            : `${agentLabel} completed "${stage.title}" cleanly${nextStage ? ` → moved to ${nextStage.title}` : ''}.`,
        ...(updatedReport ? { report: updatedReport } : {}),
        logs: [...(card.agentRun?.logs || []), newLog],
        runHistory: [historyEntry, ...(card.agentRun?.runHistory || [])],
      },
      ...(nextStage?.stageKind === 'approval'
        ? { approvalGate: { role: nextStage.approverRole || 'Reviewer', status: 'pending', updatedAt: now } }
        : {}),
      activityLog: [
        {
          id: `act-${Date.now()}`,
          actor: agentLabel,
          actorType: 'agent',
          action:
            action === 'fail-bug'
              ? `Found bug -> returned to ${nextStage?.title || 'dev'}`
              : `Completed ${stage.title} -> ${nextStage?.title || 'done'}`,
          timestamp: now,
        },
        ...(card.activityLog || []),
      ],
    };

    this.cardsState.update(cards => cards.map(c => (c.id === card.id ? updatedCard : c)));
    this.cardUpdated.emit(updatedCard);
    if (targetColId !== card.columnId) {
      this.cardMoved.emit({
        cardId: card.id,
        fromColumnId: card.columnId,
        toColumnId: targetColId,
        fromIndex: 0,
        toIndex: 0,
      });
    }
  }

  decideApprovalGate(card: KanbanCard, decision: 'approved' | 'rejected', notes?: string): void {
    const cols = this.columnsState();
    const stageIdx = cols.findIndex(c => c.id === card.columnId);
    const stage = cols[stageIdx];
    if (!stage) return;

    this.approvalDecision.emit({ card, stage, decision, notes });
    if (!this.optimisticUpdates()) return;

    const now = new Date();
    const targetColId =
      decision === 'approved'
        ? stage.nextColumnId || cols[stageIdx + 1]?.id || stage.id
        : stage.rejectColumnId || cols[Math.max(0, stageIdx - 1)]?.id || stage.id;
    const nextStage = cols.find(c => c.id === targetColId);
    const reviewer = stage.approverRole || this.currentUser();

    const updatedCard: KanbanCard = {
      ...card,
      columnId: targetColId,
      approvalGate: { role: reviewer, status: decision, reviewer, notes, updatedAt: now },
      ...(stage.id.includes('pr') && decision === 'approved' && card.agentRun
        ? { agentRun: { ...card.agentRun, prStatus: 'approved' } }
        : {}),
      activityLog: [
        {
          id: `act-${Date.now()}`,
          actor: reviewer,
          actorType: 'human',
          action:
            decision === 'approved'
              ? `Approved "${stage.title}" -> ${nextStage?.title || 'next'}`
              : `Requested changes -> returned to ${nextStage?.title || 'previous'}`,
          timestamp: now,
        },
        ...(card.activityLog || []),
      ],
    };

    this.cardsState.update(cards => cards.map(c => (c.id === card.id ? updatedCard : c)));
    this.cardUpdated.emit(updatedCard);
    if (targetColId !== card.columnId) {
      this.cardMoved.emit({
        cardId: card.id,
        fromColumnId: card.columnId,
        toColumnId: targetColId,
        fromIndex: 0,
        toIndex: 0,
      });
    }
  }

  moveStage(colId: string, delta: -1 | 1): void {
    const current = [...this.columnsState()];
    const idx = current.findIndex(c => c.id === colId);
    const target = idx + delta;
    if (idx === -1 || target < 0 || target >= current.length) return;
    const [item] = current.splice(idx, 1);
    current.splice(target, 0, item);
    if (this.optimisticUpdates()) {
      this.columnsState.set(current);
    }
    this.columnsChange.emit(current);
  }

  deleteStage(colId: string): void {
    if (this.columnsState().length <= 1) return;
    const next = this.columnsState().filter(c => c.id !== colId);
    if (this.optimisticUpdates()) {
      const fallbackId = next[0].id;
      this.cardsState.update(cards => cards.map(c => (c.columnId === colId ? { ...c, columnId: fallbackId } : c)));
      this.columnsState.set(next);
    }
    this.editingStageId.set(null);
    this.stageDeleted.emit(colId);
    this.columnsChange.emit(next);
  }

  createStage(): void {
    const title = this.newStageTitle().trim();
    if (!title) return;
    const created: KanbanColumn = {
      id: `stage-${Date.now()}-${KanbanComponent.nextCardId++}`,
      title,
      color: this.newStageColor(),
      wipLimit: this.newStageWip() && this.newStageWip()! > 0 ? this.newStageWip() : undefined,
    };
    const next = [...this.columnsState(), created];
    if (this.optimisticUpdates()) {
      this.columnsState.set(next);
    }
    this.stageAdded.emit(created);
    this.columnsChange.emit(next);
    this.newStageTitle.set('');
    this.newStageWip.set(undefined);
    this.showAddStageBox.set(false);
  }

  isColumnCollapsed(colId: string): boolean {
    return !!this.collapsedColumns()[colId];
  }

  toggleColumnCollapse(colId: string): void {
    this.collapsedColumns.update(state => ({ ...state, [colId]: !state[colId] }));
  }

  isSwimlaneCollapsed(laneId: string): boolean {
    return !!this.collapsedSwimlanes()[laneId];
  }

  toggleSwimlane(laneId: string): void {
    this.collapsedSwimlanes.update(state => ({ ...state, [laneId]: !state[laneId] }));
  }

  setAllSwimlanesCollapsed(collapsed: boolean): void {
    const next: Record<string, boolean> = {};
    for (const lane of this.swimlaneSections()) {
      if (!lane.isDefault) next[lane.id] = collapsed;
    }
    this.collapsedSwimlanes.set(next);
  }

  isWipReached(columnId: string, laneId = DEFAULT_LANE_ID): boolean {
    const limit = this.columnsState().find(col => col.id === columnId)?.wipLimit;
    return !!limit && this.getCardsForColumn(columnId, laneId).length >= limit;
  }

  onDragStart(event: DragEvent, card: KanbanCard): void {
    if (!this.resolvedPermissions().canDragCards) {
      event.preventDefault();
      return;
    }
    event.stopPropagation();
    this.activeDraggingCardId.set(card.id);
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', card.id);
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  onDragEnd(): void {
    this.activeDraggingCardId.set(null);
    this.activeDropTarget.set(null);
  }

  onCardKeyDown(
    event: KeyboardEvent,
    card: KanbanCard,
    currentColumnId: string,
    laneId: string,
    currentIndex: number
  ): void {
    const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
    if (!keys.includes(event.key)) return;

    event.preventDefault();
    event.stopPropagation();

    const cols = this.columnsState();
    const colIndex = cols.findIndex(c => c.id === currentColumnId);
    let targetColumnId = currentColumnId;
    let targetIndex = currentIndex;

    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const isRtl = this.elementRef.nativeElement.closest('[dir="rtl"]') !== null;
      const visualDirection = event.key === 'ArrowRight' ? 1 : -1;
      const nextColumnIndex = colIndex + visualDirection * (isRtl ? -1 : 1);
      if (nextColumnIndex >= 0 && nextColumnIndex < cols.length) {
        targetColumnId = cols[nextColumnIndex].id;
        targetIndex = 0;
      }
    } else if (event.key === 'ArrowUp') {
      if (currentIndex > 0) {
        targetIndex = currentIndex - 1;
      }
    } else if (event.key === 'ArrowDown') {
      const colCards = this.getCardsForColumn(currentColumnId, laneId);
      if (currentIndex < colCards.length - 1) {
        targetIndex = currentIndex + 2; // moveCard adjustedIndex adjustment
      }
    }

    if (targetColumnId !== currentColumnId || targetIndex !== currentIndex) {
      this.moveCard(card.id, targetColumnId, laneId, targetIndex);
      setTimeout(() => {
        const elementId = this.dragHandleOnly() ? `k-handle-${card.id}` : `k-card-${card.id}`;
        this.elementRef.nativeElement.ownerDocument.getElementById(elementId)?.focus();
      }, 0);
    }
  }

  onColumnDragOver(event: DragEvent, columnId: string, laneId: string): void {
    event.preventDefault();
    event.dataTransfer?.setData('text/target-column', columnId);
    this.activeDropTarget.set(this.dropKey(columnId, laneId));
  }

  onCardDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
  }

  onDragLeave(columnId: string, laneId: string): void {
    if (this.activeDropTarget() === this.dropKey(columnId, laneId)) {
      this.activeDropTarget.set(null);
    }
  }

  onColumnDrop(event: DragEvent, targetColumnId: string, targetLaneId: string): void {
    event.preventDefault();
    this.activeDropTarget.set(null);
    const cardId = this.draggedCardId(event);
    if (!cardId) return;
    this.moveCard(cardId, targetColumnId, targetLaneId, this.getCardsForColumn(targetColumnId, targetLaneId).length);
  }

  onCardDrop(event: DragEvent, targetColumnId: string, targetLaneId: string, targetIndex: number): void {
    event.preventDefault();
    event.stopPropagation();
    this.activeDropTarget.set(null);

    const cardId = this.draggedCardId(event);
    if (!cardId) return;

    const target = event.currentTarget as HTMLElement;
    const insertAfter = event.offsetY > target.clientHeight / 2;
    const visibleCards = this.getFilteredCardsForColumn(targetColumnId, targetLaneId);
    const targetCard = visibleCards[targetIndex];
    const allColCards = this.getCardsForColumn(targetColumnId, targetLaneId);
    const fullIndex = targetCard
      ? Math.max(
          0,
          allColCards.findIndex(c => c.id === targetCard.id)
        )
      : allColCards.length;
    this.moveCard(cardId, targetColumnId, targetLaneId, fullIndex + (insertAfter ? 1 : 0));
  }

  onCardClick(card: KanbanCard): void {
    this.cardClicked.emit(card);
    if (this.enableCardDetails()) {
      this.selectedCardId.set(card.id);
    }
  }

  onCardDrawerUpdate(updated: KanbanCard): void {
    if (this.optimisticUpdates()) {
      this.cardsState.update(cards => cards.map(c => (c.id === updated.id ? updated : c)));
    }
    this.cardUpdated.emit(updated);
  }

  onDrawerDeleteCard(cardId: string): void {
    this.selectedCardId.set(null);
    if (this.optimisticUpdates()) {
      this.cardsState.update(cards => cards.filter(card => card.id !== cardId));
    }
    this.cardDeleted.emit(cardId);
  }

  toggleAddInput(columnId: string, laneId = DEFAULT_LANE_ID): void {
    const key = this.dropKey(columnId, laneId);
    const active = this.columnAddStates()[key];
    this.columnAddStates.update(state => ({ ...state, [key]: !active }));
    if (!active) {
      this.newCardTitles.update(state => ({ ...state, [key]: '' }));
      this.newCardTags.update(state => ({ ...state, [key]: '' }));
      setTimeout(() => this.focusAddInput(key), 0);
    }
  }

  updateNewTitle(columnId: string, laneId: string, value: string): void {
    const key = this.dropKey(columnId, laneId);
    this.newCardTitles.update(state => ({ ...state, [key]: value }));
  }

  updateNewTags(columnId: string, laneId: string, value: string): void {
    const key = this.dropKey(columnId, laneId);
    this.newCardTags.update(state => ({ ...state, [key]: value }));
  }

  updateNewPriority(columnId: string, laneId: string, value: 'low' | 'medium' | 'high'): void {
    const key = this.dropKey(columnId, laneId);
    this.newCardPriorities.update(state => ({ ...state, [key]: value }));
  }

  updateNewType(columnId: string, laneId: string, value: KanbanWorkItemType): void {
    const key = this.dropKey(columnId, laneId);
    this.newCardTypes.update(state => ({ ...state, [key]: value }));
  }

  addCard(columnId: string, laneId = DEFAULT_LANE_ID): void {
    const key = this.dropKey(columnId, laneId);
    const title = (this.newCardTitles()[key] || '').trim();
    if (!title) return;

    if (this.isWipReached(columnId, laneId)) {
      const msg = 'WIP limit reached for this stage.';
      this.showNotice(msg);
      this.cardMoveRejected.emit({ cardId: '', toColumnId: columnId, reason: 'wip-limit', message: msg });
      return;
    }

    const parsedTags = (this.newCardTags()[key] || '')
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);
    const priority = this.newCardPriorities()[key] || 'medium';
    const itemType = this.newCardTypes()[key] || 'story';
    const nextNum = 100 + KanbanComponent.nextCardId++;
    const newCard: KanbanCard = {
      id: `card-${Date.now()}-${nextNum}`,
      key: `TASK-${nextNum}`,
      itemType,
      title,
      columnId,
      swimlaneId: laneId === DEFAULT_LANE_ID ? undefined : laneId,
      priority,
      ...(parsedTags.length > 0 ? { tags: [...new Set(parsedTags)] } : {}),
    };

    if (this.optimisticUpdates()) {
      this.cardsState.update(cards => [...cards, newCard]);
    }

    this.cardAdded.emit({ columnId, title, swimlaneId: newCard.swimlaneId, card: newCard });
    this.newCardTitles.update(state => ({ ...state, [key]: '' }));
    this.newCardTags.update(state => ({ ...state, [key]: '' }));
    this.columnAddStates.update(state => ({ ...state, [key]: false }));
  }

  deleteCard(event: MouseEvent, cardId: string): void {
    event.stopPropagation();
    if (this.selectedCardId() === cardId) {
      this.selectedCardId.set(null);
    }
    if (this.optimisticUpdates()) {
      this.cardsState.update(cards => cards.filter(card => card.id !== cardId));
    }
    this.cardDeleted.emit(cardId);
  }

  isOverdue(dueDate: Date): boolean {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return new Date(dueDate).getTime() < today.getTime();
  }

  isDueToday(dueDate: Date): boolean {
    const d = new Date(dueDate);
    const today = new Date();
    return (
      d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate()
    );
  }

  formatDueDate(date: Date): string {
    const d = new Date(date);
    const shortMonth = this.i18n.datePicker.shortMonths[d.getMonth()];
    return shortMonth
      ? `${shortMonth} ${d.getDate()}`
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  private moveCard(cardId: string, targetColumnId: string, targetLaneId: string, targetIndex: number): void {
    const cards = this.cardsState();
    const sourceCard = cards.find(card => card.id === cardId);
    if (!sourceCard) return;

    const fromColumnId = sourceCard.columnId;
    const fromLaneId = this.cardLaneId(sourceCard);
    const fromIndex = this.getCardsForColumn(fromColumnId, fromLaneId).findIndex(card => card.id === cardId);
    const sameBucket = fromColumnId === targetColumnId && fromLaneId === targetLaneId;

    if (sameBucket && (!this.allowSameColumnReorder() || fromIndex === targetIndex || fromIndex + 1 === targetIndex)) {
      return;
    }

    if (!sameBucket && !this.resolvedPermissions().canDragCards) {
      const msg = 'Moving cards is disabled by board permissions.';
      this.showNotice(msg);
      this.cardMoveRejected.emit({ cardId, toColumnId: targetColumnId, reason: 'permission', message: msg });
      return;
    }

    if (!sameBucket) {
      const cols = this.columnsState();
      const sourceCol = cols.find(c => c.id === fromColumnId);
      const targetCol = cols.find(c => c.id === targetColumnId);
      const fromColIdx = cols.findIndex(c => c.id === fromColumnId);
      const toColIdx = cols.findIndex(c => c.id === targetColumnId);
      const rules = this.resolvedRules();

      if (rules.preventBlockedAdvance && sourceCard.blocked && toColIdx > fromColIdx) {
        const msg = `"${sourceCard.title}" is blocked${sourceCard.blockedReason ? ` (${sourceCard.blockedReason})` : ''} and cannot advance.`;
        this.showNotice(msg);
        this.cardMoveRejected.emit({ cardId, toColumnId: targetColumnId, reason: 'blocked', message: msg });
        return;
      }

      if (
        rules.requireApprovalBeforeAdvance &&
        sourceCol?.stageKind === 'approval' &&
        sourceCard.approvalGate?.status !== 'approved' &&
        toColIdx > fromColIdx
      ) {
        const msg = `"${sourceCard.title}" requires ${sourceCol.approverRole || 'reviewer'} approval before advancing.`;
        this.showNotice(msg);
        this.cardMoveRejected.emit({
          cardId,
          toColumnId: targetColumnId,
          reason: 'approval-required',
          message: msg,
        });
        return;
      }

      if (rules.enforceTransitions) {
        const disallowedBySource =
          sourceCol?.allowedToColumnIds && !sourceCol.allowedToColumnIds.includes(targetColumnId);
        const disallowedByTarget =
          targetCol?.allowedFromColumnIds && !targetCol.allowedFromColumnIds.includes(fromColumnId);
        if (disallowedBySource || disallowedByTarget) {
          const msg = `Transition from "${sourceCol?.title || fromColumnId}" to "${targetCol?.title || targetColumnId}" is not allowed by workflow rules.`;
          this.showNotice(msg);
          this.cardMoveRejected.emit({ cardId, toColumnId: targetColumnId, reason: 'workflow-rule', message: msg });
          return;
        }
      }

      if (targetCol?.requiredFields && targetCol.requiredFields.length > 0) {
        const missing = targetCol.requiredFields.filter(field => {
          const val = (sourceCard as unknown as Record<string, unknown>)[field] ?? sourceCard.customFields?.[field];
          return val === undefined || val === null || val === '';
        });
        if (missing.length > 0) {
          const msg = `Cannot move to "${targetCol.title}": missing required field(s): ${missing.join(', ')}.`;
          this.showNotice(msg);
          this.cardMoveRejected.emit({ cardId, toColumnId: targetColumnId, reason: 'validation', message: msg });
          return;
        }
      }
    }

    if (!sameBucket && this.isWipReached(targetColumnId, targetLaneId)) {
      const msg = `WIP limit reached for this stage.`;
      this.showNotice(msg);
      this.cardMoveRejected.emit({ cardId, toColumnId: targetColumnId, reason: 'wip-limit', message: msg });
      return;
    }

    const adjustedIndex = sameBucket && fromIndex < targetIndex ? targetIndex - 1 : targetIndex;
    const event: KanbanCardMoveEvent = {
      cardId,
      fromColumnId,
      toColumnId: targetColumnId,
      fromSwimlaneId: fromLaneId === DEFAULT_LANE_ID ? undefined : fromLaneId,
      toSwimlaneId: targetLaneId === DEFAULT_LANE_ID ? undefined : targetLaneId,
      fromIndex,
      toIndex: Math.max(0, adjustedIndex),
    };

    if (this.optimisticUpdates()) {
      this.cardsState.set(this.reorderCards(cards, sourceCard, targetColumnId, targetLaneId, adjustedIndex));
    }

    this.cardMoved.emit(event);
  }

  private reorderCards(
    cards: KanbanCard[],
    sourceCard: KanbanCard,
    targetColumnId: string,
    targetLaneId: string,
    targetIndex: number
  ): KanbanCard[] {
    const movedCard: KanbanCard = {
      ...sourceCard,
      columnId: targetColumnId,
      swimlaneId: targetLaneId === DEFAULT_LANE_ID ? undefined : targetLaneId,
    };
    const remaining = cards.filter(card => card.id !== sourceCard.id);
    const targetCards = remaining.filter(
      card => card.columnId === targetColumnId && this.cardLaneId(card) === targetLaneId
    );
    const clampedIndex = Math.max(0, Math.min(targetIndex, targetCards.length));
    const targetCard = targetCards[clampedIndex];

    if (targetCard) {
      const globalIndex = remaining.findIndex(card => card.id === targetCard.id);
      return [...remaining.slice(0, globalIndex), movedCard, ...remaining.slice(globalIndex)];
    }

    const lastIndex = this.findLastIndex(
      remaining,
      card => card.columnId === targetColumnId && this.cardLaneId(card) === targetLaneId
    );
    const insertIndex = lastIndex === -1 ? remaining.length : lastIndex + 1;
    return [...remaining.slice(0, insertIndex), movedCard, ...remaining.slice(insertIndex)];
  }

  private draggedCardId(event: DragEvent): string | null {
    return event.dataTransfer?.getData('text/plain') || this.activeDraggingCardId();
  }

  private cardLaneId(card: KanbanCard): string {
    if (this.swimlanes().length > 0) {
      return card.swimlaneId || DEFAULT_LANE_ID;
    }
    const mode = this.groupBy();
    return mode === 'none' ? DEFAULT_LANE_ID : this.resolveGroupKey(card, mode);
  }

  private resolveGroupKey(card: KanbanCard, mode: 'itemType' | 'priority' | 'assignee'): string {
    if (mode === 'itemType') return (card.itemType || 'story').toUpperCase();
    if (mode === 'priority') return (card.priority || 'unprioritized').toUpperCase();
    return card.assignee?.name || 'Unassigned';
  }

  private focusAddInput(key: string): void {
    const input = this.titleInputs?.find(ref => ref.nativeElement.dataset['addKey'] === key);
    input?.nativeElement.focus();
  }

  private findLastIndex<T>(items: T[], predicate: (item: T) => boolean): number {
    for (let i = items.length - 1; i >= 0; i--) {
      if (predicate(items[i])) return i;
    }
    return -1;
  }
}
