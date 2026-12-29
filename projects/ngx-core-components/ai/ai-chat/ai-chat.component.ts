import {
  Component,
  input,
  model,
  output,
  computed,
  viewChild,
  ElementRef,
  effect,
  HostListener,
  signal,
  inject,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import {
  AIMessage,
  AgentStep,
  AICardAction,
  QuickReply,
  AIArtifact,
  AICitation,
  AISlashCommand,
  AIToolApproval,
  AIContextOption,
  AIChatConfig,
} from './models';
import { AIChatMessageExtrasComponent } from './components/ai-chat-message-extras.component';
import { AIChatPiiBannerComponent } from './components/ai-chat-pii-banner.component';
import { AIChatVariantSwitcherComponent } from './components/ai-chat-variant-switcher.component';
import { detectPii, redactPii, type PiiMatch } from '../shared/ai-pii.util';
import { AIChatArtifactPaneComponent } from './components/ai-chat-artifact-pane.component';
import { DEFAULT_EN_I18N, NgxCoreI18nService } from 'ngx-core-components/i18n';

const DEFAULT_SLASH_COMMANDS: AISlashCommand[] = [
  {
    command: '/summarize',
    label: 'Summarize',
    description: 'Condense context into bullet takeaways',
    icon: '📝',
    template: '/summarize ',
  },
  {
    command: '/explain',
    label: 'Explain Code',
    description: 'Walk through logic line by line',
    icon: '💡',
    template: '/explain ',
  },
  {
    command: '/refactor',
    label: 'Refactor',
    description: 'Suggest cleaner Signals-first pattern',
    icon: '✨',
    template: '/refactor ',
  },
  {
    command: '/search',
    label: 'Search Docs',
    description: 'Query RAG knowledge citations',
    icon: '🔍',
    template: '/search ',
  },
];

@Component({
  selector: 'ngx-ai-chat',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AIChatMessageExtrasComponent,
    AIChatArtifactPaneComponent,
    AIChatPiiBannerComponent,
    AIChatVariantSwitcherComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="ngx-ai-chat-container"
      [class.dark-mode]="theme() === 'dark'"
      [class.drag-over]="isDraggingOver()"
      (dragover)="onDragOver($event)"
      (dragleave)="onDragLeave($event)"
      (drop)="onDrop($event)"
    >
      <!-- Drag & Drop Overlay -->
      @if (isDraggingOver() && resolvedConfig().enableDragDrop) {
        <div class="drag-dropzone-overlay">
          <div class="drag-dropzone-content">
            <svg viewBox="0 0 24 24" class="drag-icon">
              <path
                d="M19.35 10.04C18.67 6.59 15.64 4 12 4 9.11 4 6.6 5.64 5.35 8.04 2.34 8.36 0 10.91 0 14c0 3.31 2.69 6 6 6h13c2.76 0 5-2.24 5-5 0-2.64-2.05-4.78-4.65-4.96zM14 13v4h-4v-4H7l5-5 5 5h-3z"
              />
            </svg>
            <span>Drop files here to attach (Images, PDFs, Docs)</span>
          </div>
        </div>
      }

      <!-- Chat Header -->
      @if (resolvedConfig().showHeader) {
        <div class="ngx-ai-chat-header">
          <div class="header-avatar" [style.background]="avatarBg()">
            @if (agentAvatarUrl()) {
              <img [src]="agentAvatarUrl()" [alt]="agentName()" />
            } @else {
              <span class="avatar-initials">{{ getInitials(agentName()) }}</span>
            }
            <span class="status-indicator" [class.online]="isOnline()"></span>
          </div>
          <div class="header-info">
            <div class="agent-title">{{ agentName() }}</div>
            <div class="agent-status">
              @if (isStreaming() || isTyping()) {
                <span class="status-streaming">Generating response...</span>
              } @else {
                {{ isOnline() ? 'Active Now' : 'Offline' }}
              }
            </div>
          </div>
          <div class="header-actions">
            @if (resolvedConfig().showMetrics && sessionTokens() > 0) {
              <span class="session-tokens-pill" title="Total session tokens">{{ sessionTokens() }} tok</span>
            }
            @if (availableModels().length > 0) {
              <select
                class="header-model-select"
                aria-label="Select AI Model"
                [ngModel]="selectedModel() || availableModels()[0]"
                (ngModelChange)="selectedModel.set($event)"
              >
                @for (m of availableModels(); track m) {
                  <option [value]="m">{{ m }}</option>
                }
              </select>
            }
            @if (resolvedConfig().showExport && messages().length > 0) {
              <button type="button" class="header-btn" (click)="exportMarkdown()" title="Export conversation (.md)">
                <svg viewBox="0 0 24 24" class="svg-icon">
                  <path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z" />
                </svg>
              </button>
            }
            @if (resolvedConfig().showClear) {
              <button type="button" class="header-btn" (click)="clearHistory.emit()" [title]="i18n().clearChat">
                <svg viewBox="0 0 24 24" class="svg-icon">
                  <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
                </svg>
              </button>
            }
          </div>
        </div>
      }

      <!-- Workspace Split Container (Thread + Optional Artifact Pane) -->
      <div class="chat-workspace" [class.has-artifact]="activeArtifact() !== null">
        <div class="chat-main-column">
          <!-- Messages Thread -->
          <div class="ngx-ai-chat-body" #chatBody (scroll)="onBodyScroll()">
            <!-- Scroll-to-bottom Floating Button -->
            @if (isUserScrolledUp()) {
              <button
                type="button"
                class="scroll-bottom-pill"
                (click)="scrollToBottom(true)"
                title="Resume auto-scroll"
              >
                <svg viewBox="0 0 24 24" class="pill-icon">
                  <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
                </svg>
                <span>New messages</span>
              </button>
            }

            @if (messages().length === 0 && !isTyping()) {
              <div class="chat-empty-state">
                <div class="empty-sparkle">✨</div>
                <h4>{{ emptyTitle() || 'How can ' + agentName() + ' help today?' }}</h4>
                <p>{{ emptySubtitle() }}</p>
                @if (suggestedPrompts().length > 0) {
                  <div class="suggested-prompts-grid">
                    @for (sp of suggestedPrompts(); track sp.label) {
                      <button type="button" class="suggested-prompt-card" (click)="useSuggestedPrompt(sp.prompt)">
                        <strong>{{ sp.label }}</strong>
                        @if (sp.description) {
                          <span>{{ sp.description }}</span>
                        }
                      </button>
                    }
                  </div>
                }
              </div>
            }

            <div class="messages-list">
              @for (msg of messages(); track msg.id; let isLast = $last) {
                <div
                  class="message-wrapper"
                  [class.user-msg]="msg.role === 'user'"
                  [class.assistant-msg]="msg.role === 'assistant'"
                >
                  <!-- Avatar -->
                  @if (msg.role !== 'user') {
                    <div class="msg-avatar" [style.background]="avatarBg()">
                      @if (msg.avatarUrl || agentAvatarUrl()) {
                        <img [src]="msg.avatarUrl || agentAvatarUrl()" [alt]="msg.senderName || agentName()" />
                      } @else {
                        <span>{{ getInitials(msg.senderName || agentName()) }}</span>
                      }
                    </div>
                  }

                  <!-- Content Area -->
                  <div class="msg-bubble-container">
                    <!-- Sender & Model Meta -->
                    @if (msg.role !== 'user' && (showSenderNames() || msg.model)) {
                      <div class="msg-sender-row">
                        @if (showSenderNames()) {
                          <span class="msg-sender">{{ msg.senderName || agentName() }}</span>
                        }
                        @if (msg.model) {
                          <span class="msg-model-badge">{{ msg.model }}</span>
                        }
                      </div>
                    }

                    @if (msg.contextTags && msg.contextTags.length > 0) {
                      <div class="context-tags-row">
                        @for (tag of msg.contextTags; track tag.id) {
                          <span class="context-chip">{{ '@' + tag.label }}</span>
                        }
                      </div>
                    }

                    <div class="msg-bubble">
                      @if (msg.reasoning || msg.toolApproval || msg.artifact) {
                        <ngx-ai-chat-message-extras
                          [reasoning]="msg.reasoning"
                          [toolApproval]="msg.toolApproval"
                          [artifact]="resolvedConfig().allowArtifactPane ? msg.artifact : undefined"
                          (toolDecision)="onToolDecision(msg, $event)"
                          (openArtifact)="openArtifactPane($event)"
                        />
                      }

                      @if (editingMessageId() === msg.id) {
                        <div class="inline-edit-box">
                          <textarea
                            rows="2"
                            class="inline-edit-textarea"
                            [ngModel]="editingDraft()"
                            (ngModelChange)="editingDraft.set($event)"
                          ></textarea>
                          <div class="inline-edit-actions">
                            <button type="button" class="mini-pill-btn" (click)="cancelEditMessage()">Cancel</button>
                            <button type="button" class="mini-pill-btn primary" (click)="saveEditMessage(msg)">
                              Save &amp; Resend
                            </button>
                          </div>
                        </div>
                      } @else {
                        <!-- Text Content -->
                        <div class="msg-text">
                          <span [innerHTML]="formatMessage(getDisplayedContent(msg))"></span>
                          @if (isStreaming() && isLast && msg.role === 'assistant') {
                            <span class="streaming-cursor"></span>
                          }
                        </div>
                        @if (msg.variants && msg.variants.length > 1) {
                          <ngx-ai-chat-variant-switcher
                            [activeIndex]="getActiveVariantIndex(msg)"
                            [total]="msg.variants.length"
                            (step)="stepVariant(msg, $event)"
                          />
                        }
                      }

                      <!-- Agent Steps (Accordion) -->
                      @if (msg.steps && msg.steps.length > 0) {
                        <ngx-ai-chat-message-extras [steps]="msg.steps" />
                      }
                    </div>

                    <!-- Structured Cards (Carousel) -->
                    @if (msg.cards && msg.cards.length > 0) {
                      <div class="cards-carousel">
                        @for (card of msg.cards; track card.title) {
                          <div class="ai-carousel-card">
                            @if (card.imageUrl) {
                              <div class="card-img-container">
                                <img [src]="card.imageUrl" [alt]="card.title" />
                              </div>
                            }
                            <div class="card-body">
                              <h4 class="card-title">{{ card.title }}</h4>
                              @if (card.subtitle) {
                                <h5 class="card-subtitle">{{ card.subtitle }}</h5>
                              }
                              @if (card.description) {
                                <p class="card-description">{{ card.description }}</p>
                              }
                              @if (card.actions && card.actions.length > 0) {
                                <div class="card-actions">
                                  @for (act of card.actions; track act.label) {
                                    <button
                                      class="card-action-btn"
                                      [class.btn-primary]="act.variant === 'primary'"
                                      (click)="cardActionClick.emit(act)"
                                    >
                                      {{ act.label }}
                                    </button>
                                  }
                                </div>
                              }
                            </div>
                          </div>
                        }
                      </div>
                    }

                    <!-- Attachments inside message bubble -->
                    @if (msg.attachments && msg.attachments.length > 0) {
                      <div class="message-attachments-list">
                        @for (att of msg.attachments; track att.name) {
                          <a [href]="att.url" target="_blank" class="msg-attachment-item" download>
                            @if (att.type.startsWith('image/')) {
                              <div class="msg-attachment-img-preview">
                                <img [src]="att.url" [alt]="att.name" />
                              </div>
                            } @else {
                              <span class="msg-attachment-icon">📄</span>
                            }
                            <span class="msg-attachment-name" [title]="att.name">{{ att.name }}</span>
                          </a>
                        }
                      </div>
                    }

                    <!-- Citations Row below bubble -->
                    @if (msg.citations && msg.citations.length > 0) {
                      <ngx-ai-chat-message-extras
                        [citations]="msg.citations"
                        (citationClick)="citationClick.emit($event)"
                      />
                    }

                    <!-- Time & Feedback -->
                    <div class="msg-meta-row">
                      <div class="msg-meta-left">
                        @if (resolvedConfig().showTimestamps) {
                          <span class="msg-time">{{ msg.timestamp | date: 'shortTime' }}</span>
                        }
                        @if (resolvedConfig().showMetrics && msg.metrics; as metrics) {
                          <span class="msg-telemetry">
                            @if (metrics.tokens !== undefined) {
                              {{ metrics.tokens }} tok
                            }
                            @if (metrics.latencyMs !== undefined) {
                              · {{ (metrics.latencyMs / 1000).toFixed(2) }}s
                            }
                          </span>
                        }
                      </div>
                      @if (
                        msg.role === 'user' && resolvedConfig().showEditUserMessage && editingMessageId() !== msg.id
                      ) {
                        <div class="feedback-actions">
                          <button
                            type="button"
                            class="feedback-tiny-btn msg-edit-btn"
                            (click)="startEditMessage(msg)"
                            title="Edit message"
                          >
                            ✎
                          </button>
                        </div>
                      }
                      @if (msg.role !== 'user') {
                        <div class="feedback-actions">
                          @if (resolvedConfig().showFeedback) {
                            <button
                              type="button"
                              class="feedback-tiny-btn"
                              [class.selected]="msgFeedbackMap[msg.id] === 'like'"
                              (click)="onMessageRating(msg.id, 'like')"
                              title="Helpful"
                            >
                              👍
                            </button>
                            <button
                              type="button"
                              class="feedback-tiny-btn"
                              [class.selected]="msgFeedbackMap[msg.id] === 'dislike'"
                              (click)="onMessageRating(msg.id, 'dislike')"
                              title="Unhelpful"
                            >
                              👎
                            </button>
                          }
                          @if (resolvedConfig().showCopy) {
                            <button
                              type="button"
                              class="feedback-tiny-btn msg-copy-btn"
                              (click)="copyFullMessage(msg)"
                              [title]="copiedMessageId() === msg.id ? 'Copied!' : 'Copy response'"
                            >
                              {{ copiedMessageId() === msg.id ? '✓' : '📋' }}
                            </button>
                          }
                          @if (resolvedConfig().showRegenerate) {
                            <button
                              type="button"
                              class="feedback-tiny-btn msg-regen-btn"
                              (click)="regenerateMessage.emit(msg)"
                              title="Regenerate response"
                            >
                              ↻
                            </button>
                          }
                        </div>
                      }
                    </div>
                  </div>
                </div>
              }

              <!-- Typing Indicator -->
              @if (isTyping()) {
                <div class="message-wrapper assistant-msg">
                  <div class="msg-avatar" [style.background]="avatarBg()">
                    <span>{{ getInitials(agentName()) }}</span>
                  </div>
                  <div class="msg-bubble-container">
                    <div class="msg-bubble typing-bubble">
                      <div class="typing-indicator">
                        <span></span>
                        <span></span>
                        <span></span>
                      </div>
                    </div>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Quick Replies -->
          @if (quickReplies() && quickReplies().length > 0) {
            <div class="quick-replies-container">
              <div class="quick-replies-list">
                @for (reply of quickReplies(); track reply.value) {
                  <button class="quick-reply-btn" (click)="quickReplyClick.emit(reply)">
                    @if (reply.icon) {
                      <span class="reply-icon">{{ reply.icon }}</span>
                    }
                    <span>{{ reply.label }}</span>
                  </button>
                }
              </div>
            </div>
          }

          <!-- Chat Footer / Input -->
          <div class="ngx-ai-chat-footer">
            <!-- Slash Command Menu -->
            @if (filteredSlashCommands().length > 0) {
              <div class="slash-menu-popover" role="listbox">
                @for (cmd of filteredSlashCommands(); track cmd.command; let i = $index) {
                  <button
                    type="button"
                    class="slash-menu-item"
                    [class.active]="slashActiveIndex() === i"
                    (click)="applySlashCommand(cmd)"
                  >
                    <span class="slash-icon">{{ cmd.icon || '⚡' }}</span>
                    <span class="slash-cmd">{{ cmd.command }}</span>
                    <span class="slash-desc">{{ cmd.description || cmd.label }}</span>
                  </button>
                }
              </div>
            } @else if (filteredContextOptions().length > 0) {
              <!-- @ Context Mention Popover -->
              <div class="slash-menu-popover context-mention-popover" role="listbox">
                @for (opt of filteredContextOptions(); track opt.id; let i = $index) {
                  <button
                    type="button"
                    class="slash-menu-item"
                    [class.active]="mentionActiveIndex() === i"
                    (click)="applyContextMention(opt)"
                  >
                    <span class="slash-cmd">{{ '@' + opt.label }}</span>
                    @if (opt.description || opt.kind) {
                      <span class="slash-desc">{{ opt.description || opt.kind }}</span>
                    }
                  </button>
                }
              </div>
            }

            <!-- Selected Context Chips -->
            @if (selectedContextTags().length > 0) {
              <div class="composer-context-bar">
                @for (tag of selectedContextTags(); track tag.id) {
                  <span class="context-chip">
                    {{ '@' + tag.label }}
                    <button type="button" class="remove-attachment-btn" (click)="removeContextTag(tag.id)">✕</button>
                  </span>
                }
              </div>
            }

            @if (attachmentError()) {
              <div class="attachment-error-banner">
                <span>{{ attachmentError() }}</span>
                <button type="button" class="remove-attachment-btn" (click)="attachmentError.set('')">✕</button>
              </div>
            }

            @if (piiGuardMatches().length > 0) {
              <ngx-ai-chat-pii-banner
                [summary]="piiGuardSummary()"
                [mode]="resolvedConfig().piiGuardMode"
                (redactClick)="redactComposerPii()"
              />
            }

            <!-- Attachment Previews -->
            @if (attachedFiles().length > 0) {
              <div class="attachments-preview-bar">
                @for (file of attachedFiles(); track file.name) {
                  <div class="attachment-preview-tag">
                    @if (file.type.startsWith('image/')) {
                      <img [src]="file.url" [alt]="file.name" class="attachment-thumb" />
                    } @else {
                      <span class="attachment-icon">📄</span>
                    }
                    <span class="attachment-name">{{ file.name }}</span>
                    <button type="button" class="remove-attachment-btn" (click)="removeAttachment(file)">✕</button>
                  </div>
                }
              </div>
            }
            <form (ngSubmit)="onSubmit()" class="input-form">
              @if (resolvedConfig().showAttachments) {
                <button
                  type="button"
                  class="attach-btn"
                  (click)="fileInput.click()"
                  title="Attach files"
                  [disabled]="disabled()"
                >
                  <svg viewBox="0 0 24 24" class="svg-icon">
                    <path
                      d="M16.5 6v11.5c0 2.21-1.79 4-4 4s-4-1.79-4-4V5a2.5 2.5 0 0 1 5 0v10.5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5V6H9v9.5c0 2.48 2.02 4.5 4.5 4.5s4.5-2.02 4.5-4.5V5a4 4 0 0 0-8 0v12c0 3.86 3.14 7 7 7s7-3.14 7-7V6h-1.5z"
                    />
                  </svg>
                </button>
                <input
                  #fileInput
                  type="file"
                  style="display: none"
                  [accept]="resolvedConfig().acceptedFileTypes"
                  (change)="onFileSelected($event)"
                  multiple
                />
              }
              @if (resolvedConfig().showVoiceButton) {
                <button
                  type="button"
                  class="attach-btn"
                  (click)="voiceInputClick.emit()"
                  title="Voice input"
                  [disabled]="disabled()"
                >
                  🎤
                </button>
              }
              <textarea
                rows="1"
                class="chat-input"
                [placeholder]="placeholder()"
                [attr.maxlength]="resolvedConfig().maxLength > 0 ? resolvedConfig().maxLength : null"
                [(ngModel)]="inputText"
                (ngModelChange)="onComposerChange($event)"
                (keydown)="onComposerKeyDown($event)"
                name="messageText"
                [disabled]="disabled()"
                autocomplete="off"
              ></textarea>
              @if (resolvedConfig().showCharCount) {
                <span class="char-counter">
                  {{ inputText.length }}{{ resolvedConfig().maxLength > 0 ? '/' + resolvedConfig().maxLength : '' }}
                </span>
              }
              @if (isStreaming() || isTyping()) {
                <button type="button" class="stop-btn" (click)="stopGeneration.emit()" title="Stop generating">
                  ■
                </button>
              }
              <button
                type="submit"
                class="send-btn"
                [disabled]="
                  (!inputText.trim() && attachedFiles().length === 0 && selectedContextTags().length === 0) ||
                  disabled()
                "
                title="Send message"
              >
                <svg viewBox="0 0 24 24" class="svg-icon"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z" /></svg>
              </button>
            </form>
          </div>
        </div>

        @if (resolvedConfig().allowArtifactPane && activeArtifact(); as art) {
          <div class="artifact-split-panel">
            <ngx-ai-chat-artifact-pane
              [artifact]="art"
              [dark]="theme() === 'dark'"
              (closePane)="activeArtifact.set(null)"
            />
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100%;
        font-family: var(--ngx-font-family, system-ui, -apple-system, sans-serif);
      }

      .ngx-ai-chat-container {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: var(--ngx-ai-chat-bg, #ffffff);
        border: 1px solid var(--ngx-ai-chat-border, #e2e8f0);
        border-radius: 12px;
        overflow: hidden;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
        transition: all 0.3s ease;
      }

      .ngx-ai-chat-container.dark-mode {
        --ngx-ai-chat-bg: #1e293b;
        --ngx-ai-chat-border: #334155;
        --ngx-ai-header-bg: #0f172a;
        --ngx-ai-header-text: #f8fafc;
        --ngx-ai-bubble-user-bg: #3b82f6;
        --ngx-ai-bubble-user-text: #ffffff;
        --ngx-ai-bubble-assistant-bg: #334155;
        --ngx-ai-bubble-assistant-text: #f8fafc;
        --ngx-ai-input-bg: #0f172a;
        --ngx-ai-input-text: #f8fafc;
        --ngx-ai-input-border: #334155;
      }

      /* Header */
      .ngx-ai-chat-header {
        display: flex;
        align-items: center;
        padding: 14px 18px;
        background: var(--ngx-ai-header-bg, #f8fafc);
        border-bottom: 1px solid var(--ngx-ai-chat-border, #e2e8f0);
        gap: 12px;
      }

      .header-avatar {
        position: relative;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-weight: 700;
        color: #fff;
        font-size: 14px;
      }

      .header-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }

      .status-indicator {
        position: absolute;
        bottom: 0;
        right: 0;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: #94a3b8;
        border: 2px solid var(--ngx-ai-chat-bg, #fff);
      }

      .status-indicator.online {
        background: #10b981;
      }

      .header-info {
        flex: 1;
      }

      .agent-title {
        font-weight: 600;
        font-size: 15px;
        color: var(--ngx-ai-header-text, #1e293b);
      }

      .agent-status {
        font-size: 12px;
        color: #64748b;
      }

      .header-actions {
        display: flex;
        gap: 8px;
      }

      .header-btn {
        background: none;
        border: none;
        padding: 8px;
        border-radius: 50%;
        cursor: pointer;
        color: #64748b;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background-color 0.2s;
      }

      .header-btn:hover {
        background-color: rgba(100, 116, 139, 0.1);
      }

      .svg-icon {
        width: 20px;
        height: 20px;
        fill: currentColor;
      }

      /* Chat Body */
      .ngx-ai-chat-body {
        flex: 1;
        overflow-y: auto;
        padding: 16px 20px;
        display: flex;
        flex-direction: column;
      }

      .messages-list {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }

      .message-wrapper {
        display: flex;
        gap: 12px;
        max-width: 85%;
      }

      .message-wrapper.user-msg {
        align-self: flex-end;
        flex-direction: row-reverse;
        max-width: 75%;
      }

      .message-wrapper.assistant-msg {
        align-self: flex-start;
      }

      .msg-avatar {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #fff;
        font-weight: 600;
        font-size: 12px;
        flex-shrink: 0;
      }

      .msg-avatar img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 50%;
      }

      .msg-bubble-container {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .user-msg .msg-bubble-container {
        align-items: flex-end;
      }

      .msg-sender {
        font-size: 11px;
        font-weight: 600;
        color: #64748b;
        margin-left: 4px;
      }

      .msg-bubble {
        padding: 12px 16px;
        border-radius: 16px;
        font-size: 14px;
        line-height: 1.5;
        word-break: break-word;
      }

      .user-msg .msg-bubble {
        background: var(--ngx-ai-bubble-user-bg, #1a73e8);
        color: var(--ngx-ai-bubble-user-text, #ffffff);
        border-bottom-right-radius: 4px;
      }

      .assistant-msg .msg-bubble {
        background: var(--ngx-ai-bubble-assistant-bg, #f1f5f9);
        color: var(--ngx-ai-bubble-assistant-text, #1e293b);
        border-bottom-left-radius: 4px;
      }

      .msg-text {
        white-space: pre-wrap;
      }

      .msg-time {
        font-size: 10px;
        color: #94a3b8;
        margin: 0 4px;
      }

      /* Structured Response Carousel Cards */
      .cards-carousel {
        display: flex;
        gap: 12px;
        overflow-x: auto;
        padding: 10px 4px 6px;
        margin-top: 8px;
        scroll-snap-type: x mandatory;
        scrollbar-width: thin;
      }

      .cards-carousel::-webkit-scrollbar {
        height: 6px;
      }
      .cards-carousel::-webkit-scrollbar-thumb {
        background: rgba(148, 163, 184, 0.3);
        border-radius: 3px;
      }

      .ai-carousel-card {
        flex: 0 0 240px;
        background: var(--ngx-ai-chat-bg, #fff);
        border: 1px solid var(--ngx-ai-chat-border, #e2e8f0);
        border-radius: 12px;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        scroll-snap-align: start;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
      }

      .card-img-container {
        height: 120px;
        overflow: hidden;
      }

      .card-img-container img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      .card-body {
        padding: 12px;
        display: flex;
        flex-direction: column;
        flex: 1;
      }

      .card-title {
        font-size: 14px;
        font-weight: 600;
        margin: 0 0 2px;
      }

      .card-subtitle {
        font-size: 12px;
        font-weight: 500;
        color: #64748b;
        margin: 0 0 6px;
      }

      .card-description {
        font-size: 12px;
        color: #64748b;
        line-height: 1.4;
        margin: 0 0 12px;
        flex: 1;
      }

      .card-actions {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .card-action-btn {
        width: 100%;
        padding: 6px 12px;
        font-size: 12px;
        font-weight: 600;
        border-radius: 6px;
        border: 1px solid var(--ngx-ai-chat-border, #e2e8f0);
        background: none;
        cursor: pointer;
        transition: all 0.2s;
      }

      .card-action-btn.btn-primary {
        background: var(--ngx-ai-bubble-user-bg, #1a73e8);
        color: #fff;
        border-color: transparent;
      }

      .card-action-btn:hover {
        opacity: 0.9;
        transform: translateY(-1px);
      }

      /* Typing Indicator Bubble */
      .typing-bubble {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px 20px;
      }

      .typing-indicator {
        display: flex;
        gap: 4px;
      }

      .typing-indicator span {
        width: 8px;
        height: 8px;
        background: #94a3b8;
        border-radius: 50%;
        animation: typing 1.4s infinite ease-in-out both;
      }

      .typing-indicator span:nth-child(1) {
        animation-delay: -0.32s;
      }
      .typing-indicator span:nth-child(2) {
        animation-delay: -0.16s;
      }

      @keyframes typing {
        0%,
        80%,
        100% {
          transform: scale(0);
        }
        40% {
          transform: scale(1);
        }
      }

      .streaming-cursor {
        display: inline-block;
        width: 6px;
        height: 14px;
        background-color: var(--ngx-ai-chat-primary, #3b82f6);
        margin-left: 4px;
        animation: blink-cursor 1s step-end infinite;
        vertical-align: middle;
      }

      @keyframes blink-cursor {
        from,
        to {
          background-color: transparent;
        }
        50% {
          background-color: var(--ngx-ai-chat-primary, #3b82f6);
        }
      }

      /* Quick Replies */
      .quick-replies-container {
        padding: 10px 16px 4px;
        background: transparent;
      }

      .quick-replies-list {
        display: flex;
        gap: 8px;
        overflow-x: auto;
        padding-bottom: 6px;
        scrollbar-width: none;
      }

      .quick-replies-list::-webkit-scrollbar {
        display: none;
      }

      .quick-reply-btn {
        flex: 0 0 auto;
        padding: 6px 14px;
        border-radius: 18px;
        border: 1px solid var(--ngx-ai-chat-border, #e2e8f0);
        background: var(--ngx-ai-chat-bg, #fff);
        font-size: 13px;
        font-weight: 500;
        color: #64748b;
        cursor: pointer;
        display: flex;
        align-items: center;
        gap: 6px;
        transition: all 0.2s;
      }

      .quick-reply-btn:hover {
        border-color: var(--ngx-ai-bubble-user-bg, #1a73e8);
        color: var(--ngx-ai-bubble-user-bg, #1a73e8);
        background-color: rgba(26, 115, 232, 0.04);
      }

      /* Chat Footer */
      .ngx-ai-chat-footer {
        padding: 14px 18px;
        background: var(--ngx-ai-header-bg, #f8fafc);
        border-top: 1px solid var(--ngx-ai-chat-border, #e2e8f0);
      }

      .input-form {
        display: flex;
        gap: 10px;
      }

      .chat-input {
        flex: 1;
        padding: 10px 14px;
        border-radius: 8px;
        border: 1px solid var(--ngx-ai-input-border, #cbd5e1);
        background: var(--ngx-ai-input-bg, #fff);
        color: var(--ngx-ai-input-text, #1e293b);
        font-size: 14px;
        outline: none;
        transition: border-color 0.2s;
      }

      .chat-input:focus {
        border-color: var(--ngx-ai-bubble-user-bg, #1a73e8);
      }

      .send-btn {
        width: 38px;
        height: 38px;
        border-radius: 8px;
        background: var(--ngx-ai-bubble-user-bg, #1a73e8);
        color: #fff;
        border: none;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition:
          background-color 0.2s,
          transform 0.1s;
      }

      .send-btn:hover:not(:disabled) {
        background-color: #1557b0;
        transform: translateY(-1px);
      }

      .send-btn:disabled {
        background-color: #94a3b8;
        cursor: not-allowed;
      }

      /* Attachment Previews in Input Area */
      .attachments-preview-bar {
        display: flex;
        gap: 8px;
        padding: 8px;
        overflow-x: auto;
        border-bottom: 1px solid var(--ngx-ai-chat-border, #e2e8f0);
        background: var(--ngx-ai-chat-bg, #ffffff);
      }
      .attachment-preview-tag {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 8px;
        background: #f1f5f9;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-size: 11px;
        max-width: 150px;
      }
      .attachment-thumb {
        width: 18px;
        height: 18px;
        object-fit: cover;
        border-radius: 2px;
      }
      .attachment-icon {
        font-size: 12px;
      }
      .attachment-name {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        flex: 1;
        color: #334155;
      }
      .remove-attachment-btn {
        background: none;
        border: none;
        color: #94a3b8;
        cursor: pointer;
        padding: 0 2px;
        font-size: 10px;
      }
      .remove-attachment-btn:hover {
        color: #ef4444;
      }

      /* Attachments inside bubble */
      .message-attachments-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: 8px;
      }
      .msg-attachment-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        background: rgba(255, 255, 255, 0.7);
        border: 1px solid rgba(0, 0, 0, 0.06);
        border-radius: 8px;
        text-decoration: none;
        color: inherit;
        max-width: 250px;
        font-size: 12px;
        transition: background 0.2s;
      }
      .msg-attachment-item:hover {
        background: rgba(255, 255, 255, 0.9);
      }
      .msg-attachment-img-preview {
        width: 32px;
        height: 32px;
        overflow: hidden;
        border-radius: 4px;
      }
      .msg-attachment-img-preview img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .msg-attachment-icon {
        font-size: 16px;
      }
      .msg-attachment-name {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        font-weight: 500;
      }

      /* Attach button */
      .attach-btn {
        background: none;
        border: none;
        color: #64748b;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 8px;
        border-radius: 8px;
        transition: background 0.2s;
      }
      .attach-btn:hover:not(:disabled) {
        background: rgba(100, 116, 139, 0.1);
        color: #334155;
      }
      .attach-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      /* Meta Row / Feedback Row styling */
      .msg-meta-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-top: 4px;
        min-width: 80px;
      }
      .feedback-actions {
        display: flex;
        gap: 4px;
        opacity: 0.3;
        transition: opacity 0.2s;
      }
      .message-wrapper:hover .feedback-actions {
        opacity: 1;
      }
      .feedback-tiny-btn {
        background: transparent;
        border: none;
        cursor: pointer;
        font-size: 10px;
        padding: 2px;
        border-radius: 4px;
        transition: background 0.2s;
      }
      .feedback-tiny-btn:hover {
        background: rgba(0, 0, 0, 0.08);
      }
      .feedback-tiny-btn.selected {
        background: rgba(0, 0, 0, 0.12);
        transform: scale(1.1);
      }

      /* Drag & Drop Overlay */
      .ngx-ai-chat-container {
        position: relative;
      }
      .ngx-ai-chat-container.drag-over {
        border-color: #3b82f6 !important;
        box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.2);
      }
      .drag-dropzone-overlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 100;
        background: rgba(59, 130, 246, 0.85);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #ffffff;
        border-radius: 12px;
        pointer-events: none;
        animation: fadeIn 0.2s ease;
      }
      .drag-dropzone-content {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
        font-weight: 600;
        font-size: 15px;
      }
      .drag-icon {
        width: 48px;
        height: 48px;
        fill: currentColor;
      }
      @keyframes fadeIn {
        from {
          opacity: 0;
        }
        to {
          opacity: 1;
        }
      }

      /* Scroll to bottom pill button */
      .ngx-ai-chat-body {
        position: relative;
      }
      .scroll-bottom-pill {
        position: absolute;
        bottom: 16px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 10;
        display: flex;
        align-items: center;
        gap: 6px;
        background: #3b82f6;
        color: #ffffff;
        border: none;
        border-radius: 20px;
        padding: 6px 14px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
        transition: all 0.2s ease;
      }
      .scroll-bottom-pill:hover {
        background: #2563eb;
        transform: translateX(-50%) translateY(-2px);
      }
      .pill-icon {
        width: 16px;
        height: 16px;
        fill: currentColor;
      }

      /* Code block syntax highlighting */
      .code-container {
        background: #0f172a !important;
        color: #e2e8f0 !important;
        border-radius: 8px !important;
        padding: 10px 14px !important;
        font-family: 'Fira Code', Consolas, Monaco, monospace !important;
        font-size: 12.5px !important;
        margin: 10px 0 !important;
        border-left: 4px solid #3b82f6 !important;
        overflow-x: auto !important;
      }
      .code-header-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 10px;
        font-weight: 700;
        color: #94a3b8;
        margin-bottom: 6px;
        padding-bottom: 4px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .copy-code-btn {
        background: rgba(255, 255, 255, 0.1) !important;
        color: #f8fafc !important;
        border: 1px solid rgba(255, 255, 255, 0.15) !important;
        padding: 2px 8px !important;
        border-radius: 4px !important;
        cursor: pointer !important;
        font-size: 10px !important;
        font-family: sans-serif !important;
        transition: all 0.2s !important;
      }
      .copy-code-btn:hover {
        background: rgba(255, 255, 255, 0.2) !important;
      }
      .token-kw {
        color: #f472b6;
        font-weight: 600;
      }
      .token-str {
        color: #a7f3d0;
      }
      .token-num {
        color: #fde047;
      }
      .token-cmt {
        color: #64748b;
        font-style: italic;
      }
      .token-fn {
        color: #60a5fa;
      }

      /* Split Workspace & New UI Features */
      .chat-workspace {
        display: flex;
        flex: 1;
        min-height: 0;
        overflow: hidden;
      }
      .chat-main-column {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
        min-height: 0;
      }
      .artifact-split-panel {
        width: 45%;
        min-width: 260px;
        max-width: 520px;
        height: 100%;
      }
      .status-streaming {
        color: #4f46e5;
        font-weight: 600;
      }
      .header-model-select {
        border: 1px solid var(--ngx-ai-chat-border, #e2e8f0);
        background: var(--ngx-ai-chat-bg, #ffffff);
        color: var(--ngx-ai-header-text, #1e293b);
        border-radius: 999px;
        padding: 4px 10px;
        font-size: 11px;
        font-weight: 600;
        outline: none;
        cursor: pointer;
      }
      .chat-empty-state {
        margin: auto;
        text-align: center;
        max-width: 480px;
        padding: 24px 12px;
      }
      .empty-sparkle {
        font-size: 28px;
        margin-bottom: 8px;
      }
      .chat-empty-state h4 {
        margin: 0 0 6px;
        font-size: 16px;
        font-weight: 700;
      }
      .chat-empty-state p {
        margin: 0 0 16px;
        font-size: 12.5px;
        color: #64748b;
      }
      .suggested-prompts-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
        gap: 8px;
      }
      .suggested-prompt-card {
        display: flex;
        flex-direction: column;
        gap: 2px;
        text-align: left;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid var(--ngx-ai-chat-border, #e2e8f0);
        background: var(--ngx-ai-header-bg, #f8fafc);
        color: inherit;
        cursor: pointer;
        font-size: 12px;
      }
      .suggested-prompt-card:hover {
        border-color: #4f46e5;
      }
      .suggested-prompt-card span {
        font-size: 11px;
        color: #64748b;
      }
      .msg-sender-row,
      .msg-meta-left {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .msg-model-badge,
      .context-chip {
        font-weight: 600;
      }
      .msg-model-badge {
        font-size: 10px;
        padding: 1px 6px;
        border-radius: 999px;
        background: rgba(99, 102, 241, 0.12);
        color: #4f46e5;
      }
      .context-tags-row {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
      }
      .context-chip {
        font-size: 10.5px;
        padding: 2px 7px;
        border-radius: 6px;
        background: rgba(59, 130, 246, 0.12);
        color: #2563eb;
      }
      .msg-telemetry {
        font-size: 10px;
        color: #94a3b8;
        font-family: monospace;
      }
      .ngx-ai-chat-footer {
        position: relative;
      }
      .slash-menu-popover {
        position: absolute;
        left: 18px;
        right: 18px;
        bottom: calc(100% + 6px);
        background: var(--ngx-ai-chat-bg, #ffffff);
        border: 1px solid var(--ngx-ai-chat-border, #e2e8f0);
        border-radius: 10px;
        box-shadow: 0 10px 24px rgba(15, 23, 42, 0.14);
        padding: 6px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        z-index: 30;
      }
      .slash-menu-item {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 7px 10px;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: inherit;
        cursor: pointer;
        text-align: left;
        font-size: 12px;
      }
      .slash-menu-item:hover,
      .slash-menu-item.active {
        background: rgba(79, 70, 229, 0.1);
      }
      .slash-cmd {
        font-weight: 700;
        color: #4f46e5;
      }
      .slash-desc {
        color: #64748b;
        font-size: 11px;
      }
      textarea.chat-input {
        resize: none;
        font-family: inherit;
        line-height: 1.4;
        max-height: 120px;
      }
      .stop-btn {
        width: 38px;
        height: 38px;
        border-radius: 8px;
        border: 1px solid #ef4444;
        background: rgba(239, 68, 68, 0.1);
        color: #ef4444;
        cursor: pointer;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      ::ng-deep .md-heading {
        margin: 6px 0 4px;
        font-weight: 700;
        font-size: 14.5px;
      }
      ::ng-deep .md-li {
        display: block;
        padding-left: 12px;
      }
      ::ng-deep .md-link {
        color: #3b82f6;
        text-decoration: underline;
      }

      /* Dark Mode specific overrides */
      .dark-mode .header-model-select,
      .dark-mode .suggested-prompt-card,
      .dark-mode .slash-menu-popover {
        border-color: #334155;
      }
      .dark-mode .header-model-select,
      .dark-mode .slash-menu-popover,
      .dark-mode .attachment-name,
      .dark-mode .attach-btn:hover:not(:disabled) {
        color: #f8fafc;
      }
      .dark-mode .header-model-select {
        background: #1e293b;
      }
      .dark-mode .suggested-prompt-card,
      .dark-mode .slash-menu-popover {
        background: #0f172a;
      }
      .dark-mode .msg-model-badge,
      .dark-mode .slash-cmd {
        color: #a5b4fc;
      }
      .dark-mode .context-chip {
        color: #93c5fd;
      }
      .dark-mode .attachments-preview-bar {
        border-bottom-color: #334155;
        background: #1e293b;
      }
      .dark-mode .attachment-preview-tag {
        background: #334155;
        border-color: #475569;
      }
      .dark-mode .msg-attachment-item {
        background: rgba(15, 23, 42, 0.4);
        border-color: rgba(255, 255, 255, 0.06);
      }
      .dark-mode .msg-attachment-item:hover {
        background: rgba(15, 23, 42, 0.6);
      }
      .dark-mode .attach-btn {
        color: #94a3b8;
      }
      .dark-mode .attach-btn:hover:not(:disabled) {
        background: rgba(255, 255, 255, 0.05);
      }
      .dark-mode .feedback-tiny-btn:hover {
        background: rgba(255, 255, 255, 0.08);
      }
      .dark-mode .feedback-tiny-btn.selected {
        background: rgba(255, 255, 255, 0.15);
      }
      .session-tokens-pill,
      .char-counter {
        font-size: 10.5px;
        font-family: monospace;
        color: #64748b;
        white-space: nowrap;
      }
      .session-tokens-pill {
        padding: 3px 8px;
        border-radius: 999px;
        background: rgba(79, 70, 229, 0.1);
        color: #4f46e5;
      }
      .composer-context-bar,
      .attachment-error-banner {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        padding: 6px 14px;
        border-bottom: 1px solid var(--ngx-ai-chat-border, #e2e8f0);
      }
      .attachment-error-banner {
        justify-content: space-between;
        font-size: 11.5px;
        background: rgba(239, 68, 68, 0.08);
        color: #dc2626;
      }
      .inline-edit-box {
        display: flex;
        flex-direction: column;
        gap: 6px;
        min-width: 220px;
      }
      .inline-edit-textarea {
        width: 100%;
        border: 1px solid rgba(255, 255, 255, 0.35);
        border-radius: 6px;
        padding: 6px 8px;
        background: rgba(255, 255, 255, 0.15);
        color: inherit;
        font: inherit;
        resize: vertical;
      }
      .inline-edit-actions {
        display: flex;
        justify-content: flex-end;
        gap: 6px;
      }
      .mini-pill-btn {
        border: 1px solid rgba(255, 255, 255, 0.3);
        background: transparent;
        color: inherit;
        border-radius: 6px;
        padding: 3px 9px;
        font-size: 11px;
        cursor: pointer;
      }
      .mini-pill-btn.primary {
        background: #ffffff;
        color: #2563eb;
        font-weight: 600;
      }
    `,
  ],
})
export class AIChatComponent {
  private readonly i18nService = inject(NgxCoreI18nService);
  protected readonly i18n = computed(() => this.i18nService.translations().ai ?? DEFAULT_EN_I18N.ai!);
  private sanitizer = inject(DomSanitizer);
  messages = input<AIMessage[]>([]);
  agentName = input('AI Agent');
  agentAvatarUrl = input('');
  isOnline = input(true);
  isTyping = input(false);
  isStreaming = input(false);
  showSenderNames = input(false);
  theme = input<'light' | 'dark'>('light');
  placeholder = input('Type a message...');
  disabled = input(false);
  quickReplies = input<QuickReply[]>([]);
  avatarBg = input('#4f46e5');
  availableModels = input<string[]>([]);
  selectedModel = model<string>('');
  slashCommands = input<AISlashCommand[]>(DEFAULT_SLASH_COMMANDS);
  contextOptions = input<AIContextOption[]>([]);
  suggestedPrompts = input<{ label: string; prompt: string; description?: string }[]>([]);
  emptyTitle = input('');
  emptySubtitle = input('Type a prompt, use / for commands, @ for context, or drop files anywhere to attach context.');

  // Unified configuration object + individual granular overrides
  config = input<Partial<AIChatConfig>>({});
  showHeader = input<boolean | undefined>(undefined);
  showAttachments = input<boolean | undefined>(undefined);
  showExport = input<boolean | undefined>(undefined);
  showVoiceButton = input<boolean | undefined>(undefined);
  showClear = input<boolean | undefined>(undefined);
  showFeedback = input<boolean | undefined>(undefined);
  showCopy = input<boolean | undefined>(undefined);
  showRegenerate = input<boolean | undefined>(undefined);
  showEditUserMessage = input<boolean | undefined>(undefined);
  showMetrics = input<boolean | undefined>(undefined);
  showTimestamps = input<boolean | undefined>(undefined);
  showCharCount = input<boolean | undefined>(undefined);
  enableDragDrop = input<boolean | undefined>(undefined);
  submitOnEnter = input<boolean | undefined>(undefined);
  acceptedFileTypes = input<string | undefined>(undefined);
  maxAttachments = input<number | undefined>(undefined);
  maxFileSizeBytes = input<number | undefined>(undefined);
  maxLength = input<number | undefined>(undefined);
  autoScroll = input<boolean | undefined>(undefined);
  allowArtifactPane = input<boolean | undefined>(undefined);
  enablePiiGuard = input<boolean | undefined>(undefined);
  piiGuardMode = input<'warn' | 'redact' | 'block' | undefined>(undefined);

  resolvedConfig = computed<Required<AIChatConfig>>(() => {
    const cfg = this.config();
    return {
      showHeader: this.showHeader() ?? cfg.showHeader ?? true,
      showAttachments: this.showAttachments() ?? cfg.showAttachments ?? true,
      showVoiceButton: this.showVoiceButton() ?? cfg.showVoiceButton ?? false,
      showExport: this.showExport() ?? cfg.showExport ?? true,
      showClear: this.showClear() ?? cfg.showClear ?? true,
      showFeedback: this.showFeedback() ?? cfg.showFeedback ?? true,
      showCopy: this.showCopy() ?? cfg.showCopy ?? true,
      showRegenerate: this.showRegenerate() ?? cfg.showRegenerate ?? true,
      showEditUserMessage: this.showEditUserMessage() ?? cfg.showEditUserMessage ?? true,
      showMetrics: this.showMetrics() ?? cfg.showMetrics ?? true,
      showTimestamps: this.showTimestamps() ?? cfg.showTimestamps ?? true,
      showCharCount: this.showCharCount() ?? cfg.showCharCount ?? false,
      enableDragDrop: this.enableDragDrop() ?? cfg.enableDragDrop ?? true,
      submitOnEnter: this.submitOnEnter() ?? cfg.submitOnEnter ?? true,
      acceptedFileTypes: this.acceptedFileTypes() ?? cfg.acceptedFileTypes ?? '*/*',
      maxAttachments: this.maxAttachments() ?? cfg.maxAttachments ?? 10,
      maxFileSizeBytes: this.maxFileSizeBytes() ?? cfg.maxFileSizeBytes ?? 25 * 1024 * 1024,
      maxLength: this.maxLength() ?? cfg.maxLength ?? 4000,
      autoScroll: this.autoScroll() ?? cfg.autoScroll ?? true,
      allowArtifactPane: this.allowArtifactPane() ?? cfg.allowArtifactPane ?? true,
      enablePiiGuard: this.enablePiiGuard() ?? cfg.enablePiiGuard ?? false,
      piiGuardMode: this.piiGuardMode() ?? cfg.piiGuardMode ?? 'warn',
    };
  });

  sendMessage = output<string>();
  quickReplyClick = output<QuickReply>();
  cardActionClick = output<AICardAction>();
  clearHistory = output<void>();
  messageFeedback = output<{ messageId: string; rating: 'like' | 'dislike' }>();
  fileAttached = output<{ name: string; type: string; size: number; file: File }>();
  messageSent = output<{
    content: string;
    attachments: { name: string; url: string; type: string; size?: number }[];
    contextTags?: AIContextOption[];
  }>();
  editMessage = output<{ messageId: string; content: string }>();
  stopGeneration = output<void>();
  regenerateMessage = output<AIMessage>();
  toolDecision = output<{ messageId: string; approval: AIToolApproval; decision: 'approved' | 'rejected' }>();
  citationClick = output<AICitation>();
  artifactOpen = output<AIArtifact>();
  voiceInputClick = output<void>();
  variantChange = output<{ messageId: string; index: number }>();
  piiDetected = output<{ text: string; matches: PiiMatch[]; action: 'warned' | 'redacted' | 'blocked' }>();

  chatBody = viewChild<ElementRef>('chatBody');

  inputText = '';
  composerQuery = signal('');
  localVariantMap = signal<Record<string, number>>({});
  piiGuardMatches = computed(() => (this.resolvedConfig().enablePiiGuard ? detectPii(this.composerQuery()) : []));
  piiGuardSummary = computed(() => [...new Set(this.piiGuardMatches().map(m => m.label))].join(', '));
  slashActiveIndex = signal(0);
  mentionActiveIndex = signal(0);
  activeArtifact = signal<AIArtifact | null>(null);
  copiedMessageId = signal<string | null>(null);
  editingMessageId = signal<string | null>(null);
  editingDraft = signal('');
  attachmentError = signal('');
  selectedContextTags = signal<AIContextOption[]>([]);
  attachedFiles = signal<{ name: string; type: string; size: number; url: string; rawFile: File }[]>([]);
  msgFeedbackMap: Record<string, 'like' | 'dislike'> = {};

  sessionTokens = computed(() => this.messages().reduce((sum, m) => sum + (m.metrics?.tokens ?? 0), 0));

  filteredSlashCommands = computed(() => {
    const q = this.composerQuery().trim();
    if (!q.startsWith('/') || q.includes(' ')) return [];
    const lower = q.toLowerCase();
    return this.slashCommands().filter(c => c.command.toLowerCase().startsWith(lower));
  });

  filteredContextOptions = computed(() => {
    if (this.filteredSlashCommands().length > 0) return [];
    const opts = this.contextOptions();
    if (opts.length === 0) return [];
    const match = this.composerQuery().match(/(?:^|\s)@([^\s]*)$/);
    if (!match) return [];
    const term = match[1].toLowerCase();
    const chosen = new Set(this.selectedContextTags().map(t => t.id));
    return opts.filter(o => !chosen.has(o.id) && o.label.toLowerCase().includes(term));
  });

  isUserScrolledUp = signal(false);
  isDraggingOver = signal(false);

  @HostListener('click', ['$event'])
  onHostClick(event: MouseEvent) {
    const target = event.target as HTMLElement;
    if (target && target.classList.contains('copy-code-btn')) {
      const codeText = target.getAttribute('data-code');
      if (codeText) {
        navigator.clipboard.writeText(decodeURIComponent(codeText)).then(() => {
          target.innerText = 'Copied!';
          setTimeout(() => {
            target.innerText = 'Copy';
          }, 2000);
        });
      }
    }
  }

  onBodyScroll(): void {
    const el = this.chatBody()?.nativeElement;
    if (el) {
      const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
      this.isUserScrolledUp.set(!isAtBottom);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    if (!this.disabled() && this.resolvedConfig().enableDragDrop) {
      this.isDraggingOver.set(true);
    }
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.isDraggingOver.set(false);
    if (this.disabled() || !this.resolvedConfig().enableDragDrop) return;
    if (event.dataTransfer && event.dataTransfer.files.length > 0) {
      this.processFiles(Array.from(event.dataTransfer.files));
    }
  }

  onFileSelected(event: Event) {
    const inputEl = event.target as HTMLInputElement;
    if (inputEl && inputEl.files) {
      this.processFiles(Array.from(inputEl.files));
      inputEl.value = '';
    }
  }

  private processFiles(filesArray: File[]) {
    const cfg = this.resolvedConfig();
    this.attachmentError.set('');
    filesArray.forEach(file => {
      if (this.attachedFiles().length >= cfg.maxAttachments) {
        this.attachmentError.set(`Maximum ${cfg.maxAttachments} attachment(s) allowed.`);
        return;
      }
      if (cfg.maxFileSizeBytes > 0 && file.size > cfg.maxFileSizeBytes) {
        const maxMb = (cfg.maxFileSizeBytes / (1024 * 1024)).toFixed(1);
        this.attachmentError.set(`"${file.name}" exceeds the ${maxMb} MB limit.`);
        return;
      }
      const fileUrl = URL.createObjectURL(file);
      const attachment = {
        name: file.name,
        type: file.type,
        size: file.size,
        url: fileUrl,
        rawFile: file,
      };
      this.attachedFiles.update(current => [...current, attachment]);
      this.fileAttached.emit({
        name: file.name,
        type: file.type,
        size: file.size,
        file: file,
      });
    });
  }

  removeAttachment(file: any) {
    URL.revokeObjectURL(file.url);
    this.attachedFiles.update(current => current.filter(f => f.url !== file.url));
  }

  onMessageRating(messageId: string, rating: 'like' | 'dislike') {
    if (this.msgFeedbackMap[messageId] === rating) {
      delete this.msgFeedbackMap[messageId];
    } else {
      this.msgFeedbackMap[messageId] = rating;
    }
    this.messageFeedback.emit({ messageId, rating });
  }

  constructor() {
    // Automatically scroll to bottom when messages or typing status changes
    effect(() => {
      this.messages();
      this.isTyping();
      if (this.resolvedConfig().autoScroll) {
        this.scrollToBottom();
      }
    });
  }

  onSubmit(): void {
    let text = this.inputText.trim();
    const tags = this.selectedContextTags();
    if (!text && this.attachedFiles().length === 0 && tags.length === 0) return;
    if (this.disabled()) return;

    if (this.resolvedConfig().enablePiiGuard && text) {
      const matches = detectPii(text);
      if (matches.length > 0) {
        const mode = this.resolvedConfig().piiGuardMode;
        if (mode === 'block') {
          this.piiDetected.emit({ text, matches, action: 'blocked' });
          return;
        }
        if (mode === 'redact') {
          const { redacted } = redactPii(text);
          this.piiDetected.emit({ text, matches, action: 'redacted' });
          text = redacted;
        } else {
          this.piiDetected.emit({ text, matches, action: 'warned' });
        }
      }
    }

    const attachmentsData = this.attachedFiles().map(f => ({
      name: f.name,
      url: f.url,
      type: f.type,
      size: f.size,
    }));

    this.sendMessage.emit(text);
    this.messageSent.emit({ content: text, attachments: attachmentsData, contextTags: tags });

    this.attachedFiles.set([]);
    this.selectedContextTags.set([]);
    this.attachmentError.set('');
    this.inputText = '';
    this.composerQuery.set('');
    this.scrollToBottom(true);
  }

  redactComposerPii(): void {
    const { redacted, matches } = redactPii(this.inputText);
    if (matches.length === 0) return;
    this.inputText = redacted;
    this.composerQuery.set(redacted);
    this.piiDetected.emit({ text: redacted, matches, action: 'redacted' });
  }

  getActiveVariantIndex(msg: AIMessage): number {
    const variants = msg.variants ?? [];
    if (variants.length === 0) return 0;
    const raw = this.localVariantMap()[msg.id] ?? msg.activeVariantIndex ?? 0;
    return Math.min(variants.length - 1, Math.max(0, raw));
  }

  getDisplayedContent(msg: AIMessage): string {
    if (msg.variants && msg.variants.length > 0) {
      return msg.variants[this.getActiveVariantIndex(msg)] ?? msg.content;
    }
    return msg.content;
  }

  stepVariant(msg: AIMessage, delta: number): void {
    const len = msg.variants?.length ?? 0;
    if (len <= 1) return;
    const nextIdx = (this.getActiveVariantIndex(msg) + delta + len) % len;
    this.localVariantMap.update(map => ({ ...map, [msg.id]: nextIdx }));
    this.variantChange.emit({ messageId: msg.id, index: nextIdx });
  }

  onComposerChange(value: string): void {
    this.composerQuery.set(value || '');
    this.slashActiveIndex.set(0);
    this.mentionActiveIndex.set(0);
  }

  onComposerKeyDown(event: KeyboardEvent): void {
    const cmds = this.filteredSlashCommands();
    if (cmds.length > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.slashActiveIndex.update(i => (i + 1) % cmds.length);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.slashActiveIndex.update(i => (i - 1 + cmds.length) % cmds.length);
        return;
      }
      if (event.key === 'Escape') {
        this.composerQuery.set('');
        return;
      }
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        this.applySlashCommand(cmds[this.slashActiveIndex()] ?? cmds[0]);
        return;
      }
    }

    const mentions = this.filteredContextOptions();
    if (mentions.length > 0) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.mentionActiveIndex.update(i => (i + 1) % mentions.length);
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.mentionActiveIndex.update(i => (i - 1 + mentions.length) % mentions.length);
        return;
      }
      if (event.key === 'Escape') {
        this.composerQuery.set('');
        return;
      }
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        this.applyContextMention(mentions[this.mentionActiveIndex()] ?? mentions[0]);
        return;
      }
    }

    const enterSubmits = this.resolvedConfig().submitOnEnter;
    if (
      event.key === 'Enter' &&
      ((enterSubmits && !event.shiftKey) || (!enterSubmits && (event.ctrlKey || event.metaKey)))
    ) {
      event.preventDefault();
      this.onSubmit();
    }
  }

  applySlashCommand(cmd: AISlashCommand): void {
    this.inputText = cmd.template ?? `${cmd.command} `;
    this.composerQuery.set('');
  }

  applyContextMention(option: AIContextOption): void {
    this.selectedContextTags.update(list => (list.some(t => t.id === option.id) ? list : [...list, option]));
    this.inputText = this.inputText.replace(/(?:^|\s)@[^\s]*$/, match => (match.startsWith(' ') ? ' ' : ''));
    this.composerQuery.set('');
  }

  removeContextTag(tagId: string): void {
    this.selectedContextTags.update(list => list.filter(t => t.id !== tagId));
  }

  startEditMessage(msg: AIMessage): void {
    this.editingMessageId.set(msg.id);
    this.editingDraft.set(msg.content);
  }

  cancelEditMessage(): void {
    this.editingMessageId.set(null);
    this.editingDraft.set('');
  }

  saveEditMessage(msg: AIMessage): void {
    const trimmed = this.editingDraft().trim();
    if (trimmed) {
      this.editMessage.emit({ messageId: msg.id, content: trimmed });
    }
    this.cancelEditMessage();
  }

  useSuggestedPrompt(promptText: string): void {
    this.inputText = promptText;
    this.onSubmit();
  }

  onToolDecision(msg: AIMessage, decision: 'approved' | 'rejected'): void {
    if (!msg.toolApproval) return;
    msg.toolApproval.status = decision;
    this.toolDecision.emit({ messageId: msg.id, approval: msg.toolApproval, decision });
  }

  openArtifactPane(artifact: AIArtifact): void {
    this.activeArtifact.set(artifact);
    this.artifactOpen.emit(artifact);
  }

  copyFullMessage(msg: AIMessage): void {
    navigator.clipboard?.writeText(msg.content).then(() => {
      this.copiedMessageId.set(msg.id);
      setTimeout(() => {
        if (this.copiedMessageId() === msg.id) {
          this.copiedMessageId.set(null);
        }
      }, 1800);
    });
  }

  exportMarkdown(): void {
    const lines = this.messages().map(
      m =>
        `### ${m.role === 'user' ? 'User' : m.senderName || this.agentName()} (${m.timestamp.toISOString()})\n\n${m.content}\n`
    );
    const md = lines.join('\n---\n\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'ai-conversation.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  toggleStep(step: AgentStep): void {
    step.collapsed = !step.collapsed;
  }

  getCompletedStepsCount(steps: AgentStep[]): number {
    return steps.filter(s => s.status === 'success' || s.status === 'error').length;
  }

  getInitials(name: string): string {
    if (!name) return 'AI';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  scrollToBottom(force = false): void {
    if (this.isUserScrolledUp() && !force) return;
    setTimeout(() => {
      const el = this.chatBody()?.nativeElement;
      if (el) {
        el.scrollTop = el.scrollHeight;
        if (force) this.isUserScrolledUp.set(false);
      }
    }, 60);
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private highlightSyntax(rawCode: string): string {
    const tokenPattern =
      /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|\b(const|let|var|function|return|import|export|class|if|else|true|false|async|await|interface|type)\b|\b([a-zA-Z_]\w*)(?=\()|\b(\d+)\b/g;

    let result = '';
    let lastIndex = 0;
    for (const match of rawCode.matchAll(tokenPattern)) {
      const idx = match.index ?? 0;
      if (idx > lastIndex) {
        result += this.escapeHtml(rawCode.slice(lastIndex, idx));
      }
      const escapedToken = this.escapeHtml(match[0]);
      if (match[1]) {
        result += `<span class="token-str">${escapedToken}</span>`;
      } else if (match[2]) {
        result += `<span class="token-kw">${escapedToken}</span>`;
      } else if (match[3]) {
        result += `<span class="token-fn">${escapedToken}</span>`;
      } else if (match[4]) {
        result += `<span class="token-num">${escapedToken}</span>`;
      } else {
        result += escapedToken;
      }
      lastIndex = idx + match[0].length;
    }
    if (lastIndex < rawCode.length) {
      result += this.escapeHtml(rawCode.slice(lastIndex));
    }
    return result;
  }

  formatMessage(content: string): SafeHtml {
    if (!content) return '';

    let raw = content;
    const codeBlockCount = (raw.match(/```/g) || []).length;
    if (codeBlockCount % 2 !== 0) {
      raw += '\n```';
    }

    let markerPrefix = '__NGX_MSG_TOKEN_';
    while (raw.includes(markerPrefix)) {
      markerPrefix += 'X_';
    }

    const codePlaceholders: string[] = [];
    const withoutCodeBlocks = raw.replace(/```([A-Za-z0-9_+-]*)\n?([\s\S]*?)```/g, (_, lang: string, code: string) => {
      const language = this.escapeHtml(lang || 'code');
      const cleanCode = code.trim();
      const highlighted = this.highlightSyntax(cleanCode);
      const encoded = encodeURIComponent(cleanCode);
      const token = `${markerPrefix}CODE_${codePlaceholders.length}__`;
      codePlaceholders.push(`
        <div class="code-container">
          <div class="code-header-bar">
            <span>${language}</span>
            <button type="button" class="copy-code-btn" data-code="${encoded}">Copy</button>
          </div>
          <pre style="margin: 0; white-space: pre-wrap;"><code>${highlighted}</code></pre>
        </div>
      `);
      return token;
    });

    const inlinePlaceholders: string[] = [];
    const inlineCount = (withoutCodeBlocks.match(/`/g) || []).length;
    const balancedProse = inlineCount % 2 !== 0 ? `${withoutCodeBlocks}\`` : withoutCodeBlocks;
    const withoutInline = balancedProse.replace(/`([^`]+)`/g, (_, inlineCode: string) => {
      const token = `${markerPrefix}INLINE_${inlinePlaceholders.length}__`;
      inlinePlaceholders.push(
        `<code style="background: rgba(0,0,0,0.06); padding: 2px 4px; border-radius: 4px; font-family: monospace; font-size: 12px;">${this.escapeHtml(inlineCode)}</code>`
      );
      return token;
    });

    const boldCount = (withoutInline.match(/\*\*/g) || []).length;
    const balancedBold = boldCount % 2 !== 0 ? `${withoutInline}**` : withoutInline;
    let formatted = this.escapeHtml(balancedBold)
      .replace(/^### (.+)$/gm, '<div class="md-heading">$1</div>')
      .replace(/^## (.+)$/gm, '<div class="md-heading">$1</div>')
      .replace(/^# (.+)$/gm, '<div class="md-heading">$1</div>')
      .replace(/^- (.+)$/gm, '<span class="md-li">• $1</span>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(
        /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
        '<a class="md-link" href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
      );

    const restorePattern = new RegExp(`${markerPrefix}(CODE|INLINE)_(\\d+)__`, 'g');
    formatted = formatted.replace(restorePattern, (_, kind: string, index: string) =>
      kind === 'CODE' ? (codePlaceholders[Number(index)] ?? '') : (inlinePlaceholders[Number(index)] ?? '')
    );

    return this.sanitizer.bypassSecurityTrustHtml(formatted);
  }
}
