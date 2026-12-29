export interface AgentStep {
  id: string;
  name: string;
  status: 'running' | 'success' | 'error';
  duration?: string;
  input?: string;
  output?: string;
  collapsed?: boolean;
}

export interface AICardAction {
  label: string;
  value: string;
  variant?: 'primary' | 'secondary';
}

export interface AICard {
  title: string;
  subtitle?: string;
  imageUrl?: string;
  description?: string;
  actions?: AICardAction[];
}

export interface AIReasoningTrace {
  summary?: string;
  content: string;
  duration?: string;
  isThinking?: boolean;
  collapsed?: boolean;
}

export interface AIToolApproval {
  id: string;
  toolName: string;
  description?: string;
  parameters?: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface AICitation {
  id: string;
  label?: string;
  title: string;
  url?: string;
  sourceType?: 'pdf' | 'docx' | 'txt' | 'csv' | 'web' | 'other';
  score?: number;
  snippet?: string;
}

export interface AIArtifact {
  id: string;
  title: string;
  type: 'code' | 'markdown' | 'html' | 'json';
  language?: string;
  content: string;
}

export interface AISlashCommand {
  command: string;
  label: string;
  description?: string;
  icon?: string;
  template?: string;
}

export interface AIMessageMetrics {
  tokens?: number;
  latencyMs?: number;
  cost?: string;
}

export interface AIContextOption {
  id: string;
  label: string;
  kind?: string;
  description?: string;
}

export interface AIChatConfig {
  showHeader?: boolean;
  showAttachments?: boolean;
  showVoiceButton?: boolean;
  showExport?: boolean;
  showClear?: boolean;
  showFeedback?: boolean;
  showCopy?: boolean;
  showRegenerate?: boolean;
  showEditUserMessage?: boolean;
  showMetrics?: boolean;
  showTimestamps?: boolean;
  showCharCount?: boolean;
  enableDragDrop?: boolean;
  submitOnEnter?: boolean;
  acceptedFileTypes?: string;
  maxAttachments?: number;
  maxFileSizeBytes?: number;
  maxLength?: number;
  autoScroll?: boolean;
  allowArtifactPane?: boolean;
  /** Enables client-side PII / secret detection before sending prompts. */
  enablePiiGuard?: boolean;
  /** Action taken when PII is detected: warn (default), auto-redact, or block sending. */
  piiGuardMode?: 'warn' | 'redact' | 'block';
}

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  senderName?: string;
  avatarUrl?: string;
  model?: string;
  metrics?: AIMessageMetrics;
  reasoning?: AIReasoningTrace;
  toolApproval?: AIToolApproval;
  citations?: AICitation[];
  artifact?: AIArtifact;
  steps?: AgentStep[];
  cards?: AICard[];
  contextTags?: AIContextOption[];
  attachments?: { name: string; url: string; type: string; size?: number }[];
  /** Optional alternate generated/edited variants for message branching (< 1 / 2 >). */
  variants?: string[];
  /** Currently active variant index when `variants` has multiple entries. */
  activeVariantIndex?: number;
}

export interface QuickReply {
  label: string;
  value: string;
  icon?: string;
}
