export { AIChatComponent } from './ai-chat/ai-chat.component';
export type {
  AIMessage,
  AgentStep,
  AICard,
  AICardAction,
  QuickReply,
  AIReasoningTrace,
  AIToolApproval,
  AICitation,
  AIArtifact,
  AISlashCommand,
  AIMessageMetrics,
  AIContextOption,
  AIChatConfig,
} from './ai-chat/models';

export { AIChatWidgetComponent } from './ai-chat-widget/ai-chat-widget.component';
export { AIPromptEditorComponent } from './ai-prompt-editor/ai-prompt-editor.component';
export type { PromptSnapshot, PromptModelOption, PromptPreset } from './ai-prompt-editor/ai-prompt-editor.component';
export { AICodeEditorComponent } from './ai-code-editor/ai-code-editor.component';
export type { AICodeEditorConfig } from './ai-code-editor/ai-code-editor.component';
export { AIAudioWaveComponent } from './ai-audio-wave/ai-audio-wave.component';
export type { AIAudioState } from './ai-audio-wave/ai-audio-wave.component';
export { AIModelCompareComponent } from './ai-model-compare/ai-model-compare.component';
export type { AIModel } from './ai-model-compare/ai-model-compare.component';

export { AIRagInspectorComponent } from './ai-rag-inspector/ai-rag-inspector.component';
export type { RAGSource, RAGInspectorConfig } from './ai-rag-inspector/models';

export { NgxWebLlmService } from './ngx-web-llm.service';
export type { WebLlmMessage } from './ngx-web-llm.service';
export { NgxAiStreamService, parseSseChunk, extractProviderDelta } from './ngx-ai-stream.service';
export type {
  AiStreamProvider,
  AiStreamMessage,
  AiStreamRequest,
  AiStreamHandlers,
  AiStreamResult,
} from './ngx-ai-stream.service';
export { AIFormCopilotComponent } from './ai-form-copilot/ai-form-copilot.component';

export { computeLineDiff, groupDiffHunks, applyDiffHunks } from './shared/ai-code-diff.util';
export type { DiffLine, DiffLineKind, DiffHunk } from './shared/ai-code-diff.util';
export { detectPii, redactPii } from './shared/ai-pii.util';
export type { PiiType, PiiMatch } from './shared/ai-pii.util';
export { validateJsonSchema } from './shared/ai-json-schema.util';
export type { JsonSchemaIssue } from './shared/ai-json-schema.util';
export { formatCitations, splitHighlightSegments } from './shared/ai-citations.util';
export type { CitationExportFormat, HighlightSegment } from './shared/ai-citations.util';
