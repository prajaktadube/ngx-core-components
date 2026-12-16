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
export { AIAudioWaveComponent } from './ai-audio-wave/ai-audio-wave.component';
export type { AIAudioState } from './ai-audio-wave/ai-audio-wave.component';
export { AIModelCompareComponent } from './ai-model-compare/ai-model-compare.component';
export type { AIModel } from './ai-model-compare/ai-model-compare.component';

export { AIRagInspectorComponent } from './ai-rag-inspector/ai-rag-inspector.component';
export type { RAGSource, RAGInspectorConfig } from './ai-rag-inspector/models';

export { NgxWebLlmService } from './ngx-web-llm.service';
export type { WebLlmMessage } from './ngx-web-llm.service';
export { AIFormCopilotComponent } from './ai-form-copilot/ai-form-copilot.component';
