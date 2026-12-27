export type KanbanWorkItemType = 'story' | 'bug' | 'task' | 'epic' | 'agent-task' | (string & {});

export type KanbanStageKind = 'human' | 'agent' | 'approval' | 'done';

export interface KanbanWorkItemTypeConfig {
  id: string;
  label: string;
  icon: string;
  color?: string;
}

export interface KanbanCustomFieldSchema {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'boolean' | 'date' | 'url';
  options?: string[];
  placeholder?: string;
  required?: boolean;
  showOnCard?: boolean;
}

export interface KanbanPermissions {
  canCreateCard?: boolean;
  canEditCard?: boolean;
  canDeleteCard?: boolean;
  canDragCards?: boolean;
  canManageStages?: boolean;
  canApprove?: boolean;
  canRunAgents?: boolean;
}

export interface KanbanWorkflowRules {
  enforceTransitions?: boolean;
  preventBlockedAdvance?: boolean;
  requireApprovalBeforeAdvance?: boolean;
}

export interface KanbanFeatureFlags {
  showToolbar?: boolean;
  showSearch?: boolean;
  showFilters?: boolean;
  showQuickCreate?: boolean;
  showListView?: boolean;
  showAnalytics?: boolean;
  allowExport?: boolean;
  allowBulkActions?: boolean;
  showAgentFleetBar?: boolean;
}

export interface KanbanBoardConfig {
  boardId?: string;
  title?: string;
  workItemTypes?: KanbanWorkItemTypeConfig[];
  customFields?: KanbanCustomFieldSchema[];
  permissions?: KanbanPermissions;
  rules?: KanbanWorkflowRules;
  features?: KanbanFeatureFlags;
  suggestedTags?: string[];
}

export interface KanbanComment {
  id: string;
  author: string;
  initials?: string;
  text: string;
  createdAt: Date;
}

export interface KanbanAttachment {
  id: string;
  name: string;
  size?: number;
  type?: string;
  url?: string;
}

export interface KanbanLink {
  id: string;
  label: string;
  url: string;
}

export interface KanbanSubtask {
  id: string;
  title: string;
  done: boolean;
  status?: 'todo' | 'in-progress' | 'done' | 'failed';
  assignee?: string;
  priority?: 'low' | 'medium' | 'high';
  estimateHours?: number;
  kind?: 'checklist' | 'test-case' | 'bug-fix';
  testResult?: 'pending' | 'passed' | 'failed';
}

export interface KanbanTestReport {
  total: number;
  passed: number;
  failed: number;
  coveragePct?: number;
  summary?: string;
  generatedAt: Date;
}

export interface KanbanApprovalGate {
  role: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewer?: string;
  notes?: string;
  updatedAt?: Date;
}

export type KanbanAgentActionType = 'run' | 'retry' | 'pause' | 'resume' | 'cancel' | 'rollback' | 'fail-bug';

export type KanbanAgentStatus =
  'idle' | 'queued' | 'running' | 'paused' | 'awaiting-approval' | 'passed' | 'failed' | 'cancelled';

export interface KanbanAgentLogEntry {
  id: string;
  timestamp: Date;
  level: 'info' | 'warn' | 'error' | 'tool' | 'diff';
  message: string;
  toolName?: string;
}

export interface KanbanAgentArtifact {
  id: string;
  kind: 'spec' | 'arch' | 'diff' | 'test-report' | 'pr' | 'log';
  title: string;
  url?: string;
  preview?: string;
  createdAt?: Date;
}

export interface KanbanAgentRunHistoryEntry {
  id: string;
  agentName: string;
  iteration: number;
  status: KanbanAgentStatus;
  model?: string;
  durationMs?: number;
  tokensUsed?: number;
  costUsd?: number;
  summary?: string;
  finishedAt: Date;
}

export interface KanbanAgentRun {
  agentName: string;
  status: KanbanAgentStatus;
  runId?: string;
  model?: string;
  durationMs?: number;
  tokensUsed?: number;
  costUsd?: number;
  confidencePct?: number;
  summary?: string;
  errorMessage?: string;
  branchName?: string;
  prUrl?: string;
  prStatus?: 'open' | 'approved' | 'merged';
  iteration?: number;
  maxIterations?: number;
  lastRunAt?: Date;
  report?: KanbanTestReport;
  logs?: KanbanAgentLogEntry[];
  artifacts?: KanbanAgentArtifact[];
  runHistory?: KanbanAgentRunHistoryEntry[];
}

export interface KanbanActivityEntry {
  id: string;
  actor: string;
  actorType: 'human' | 'agent';
  action: string;
  timestamp: Date;
}

export interface KanbanCard {
  id: string;
  key?: string;
  itemType?: KanbanWorkItemType;
  title: string;
  description?: string;
  columnId: string;
  swimlaneId?: string;
  priority?: 'low' | 'medium' | 'high';
  tags?: string[];
  epicName?: string;
  epicColor?: string;
  assignee?: {
    name: string;
    avatarUrl?: string;
    initials: string;
  };
  dueDate?: Date;
  storyPoints?: number;
  loggedHours?: number;
  blocked?: boolean;
  blockedReason?: string;
  blockedBy?: string[];
  flagged?: boolean;
  acceptanceCriteria?: string[];
  customFields?: Record<string, string | number | boolean | null>;
  version?: number;
  comments?: KanbanComment[];
  attachments?: KanbanAttachment[];
  links?: KanbanLink[];
  subtasks?: KanbanSubtask[];
  approvalGate?: KanbanApprovalGate;
  agentRun?: KanbanAgentRun;
  activityLog?: KanbanActivityEntry[];
}

export interface KanbanColumn {
  id: string;
  title: string;
  color?: string; // Border accent color (e.g. hex or CSS variable)
  wipLimit?: number;
  stageKind?: KanbanStageKind;
  agentName?: string;
  approverRole?: string;
  nextColumnId?: string;
  rejectColumnId?: string;
  allowedFromColumnIds?: string[];
  allowedToColumnIds?: string[];
  requiredFields?: string[];
  autoAdvance?: boolean;
  maxIterations?: number;
  slaMinutes?: number;
  modelHint?: string;
}

export const DEFAULT_AGENTIC_SDLC_COLUMNS: KanbanColumn[] = [
  { id: 'sdlc-intake', title: 'Story Intake', color: '#64748b', stageKind: 'human', nextColumnId: 'sdlc-refine' },
  {
    id: 'sdlc-refine',
    title: 'AI Refinement',
    color: '#6366f1',
    stageKind: 'agent',
    agentName: 'Story Refiner Agent',
    nextColumnId: 'sdlc-ba-approval',
    autoAdvance: true,
  },
  {
    id: 'sdlc-ba-approval',
    title: 'BA Approval',
    color: '#f59e0b',
    stageKind: 'approval',
    approverRole: 'Business Analyst',
    nextColumnId: 'sdlc-architect',
    rejectColumnId: 'sdlc-refine',
  },
  {
    id: 'sdlc-architect',
    title: 'Architect Agent',
    color: '#8b5cf6',
    stageKind: 'agent',
    agentName: 'Architect Agent',
    nextColumnId: 'sdlc-arch-approval',
    autoAdvance: true,
  },
  {
    id: 'sdlc-arch-approval',
    title: 'Arch Approval',
    color: '#f59e0b',
    stageKind: 'approval',
    approverRole: 'Lead Architect',
    nextColumnId: 'sdlc-coding',
    rejectColumnId: 'sdlc-architect',
  },
  {
    id: 'sdlc-coding',
    title: 'Coding Agent',
    color: '#3b82f6',
    stageKind: 'agent',
    agentName: 'Coding Agent',
    wipLimit: 4,
    nextColumnId: 'sdlc-pr-review',
    autoAdvance: true,
  },
  {
    id: 'sdlc-pr-review',
    title: 'PR Review',
    color: '#06b6d4',
    stageKind: 'approval',
    approverRole: 'Tech Lead',
    nextColumnId: 'sdlc-testing',
    rejectColumnId: 'sdlc-coding',
  },
  {
    id: 'sdlc-testing',
    title: 'Testing & QA Agent',
    color: '#ec4899',
    stageKind: 'agent',
    agentName: 'QA Testing Agent',
    nextColumnId: 'sdlc-done',
    rejectColumnId: 'sdlc-coding',
    autoAdvance: true,
  },
  { id: 'sdlc-done', title: 'PR Merged', color: '#10b981', stageKind: 'done' },
];

export interface KanbanSwimlane {
  id: string;
  title: string;
  description?: string;
}

export interface KanbanCardMoveEvent {
  cardId: string;
  fromColumnId: string;
  toColumnId: string;
  fromSwimlaneId?: string;
  toSwimlaneId?: string;
  fromIndex: number;
  toIndex: number;
}

export type KanbanMoveRejectionReason =
  'wip-limit' | 'workflow-rule' | 'blocked' | 'approval-required' | 'permission' | 'validation';

export interface KanbanMoveRejectedEvent {
  cardId: string;
  toColumnId: string;
  reason: KanbanMoveRejectionReason;
  message?: string;
}

export interface KanbanBulkActionEvent {
  action: 'move' | 'priority' | 'tag' | 'delete';
  cardIds: string[];
  value?: string;
}

export interface KanbanBoardExportEvent {
  format: 'json' | 'csv';
  columns: KanbanColumn[];
  cards: KanbanCard[];
}

export const DEFAULT_WORK_ITEM_TYPES: KanbanWorkItemTypeConfig[] = [
  { id: 'story', label: 'Story', icon: '📖', color: '#3b82f6' },
  { id: 'bug', label: 'Bug', icon: '🐞', color: '#ef4444' },
  { id: 'task', label: 'Task', icon: '✓', color: '#10b981' },
  { id: 'epic', label: 'Epic', icon: '⚡', color: '#8b5cf6' },
  { id: 'agent-task', label: 'Agent Task', icon: '🤖', color: '#6366f1' },
];
