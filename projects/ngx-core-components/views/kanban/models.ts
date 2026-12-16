export type KanbanWorkItemType = 'story' | 'bug' | 'task' | 'epic' | 'agent-task';

export type KanbanStageKind = 'human' | 'agent' | 'approval' | 'done';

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

export interface KanbanAgentRun {
  agentName: string;
  status: 'idle' | 'running' | 'passed' | 'failed';
  summary?: string;
  branchName?: string;
  prUrl?: string;
  prStatus?: 'open' | 'approved' | 'merged';
  iteration?: number;
  lastRunAt?: Date;
  report?: KanbanTestReport;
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
  autoAdvance?: boolean;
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

export interface KanbanMoveRejectedEvent {
  cardId: string;
  toColumnId: string;
  reason: 'wip-limit';
}
