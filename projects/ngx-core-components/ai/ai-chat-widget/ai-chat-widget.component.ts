import {
  Component,
  input,
  model,
  signal,
  output,
  computed,
  inject,
  ElementRef,
  ViewChild,
  ChangeDetectionStrategy,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DEFAULT_EN_I18N, NgxCoreI18nService } from 'ngx-core-components/i18n';

export interface WidgetMessage {
  sender: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

@Component({
  selector: 'ngx-ai-chat-widget',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Floating Action Button (FAB) -->
    <button
      class="widget-fab"
      [class.active]="isOpen()"
      (click)="toggleOpen()"
      [title]="isOpen() ? 'Close Chat' : 'Open Chat'"
    >
      <span class="fab-icon">{{ isOpen() ? '✕' : icon() }}</span>
    </button>

    <!-- Chat Overlay Pane -->
    <div class="widget-overlay-pane" [class.open]="isOpen()" [class.dark]="theme() === 'dark'">
      <!-- Header -->
      <div class="widget-header">
        <div class="header-details">
          <div class="widget-avatar">🤖</div>
          <div>
            <h4 class="widget-title">{{ agentName() }}</h4>
            <span class="widget-status">{{ isStreaming() ? i18n().typing : 'Online' }}</span>
          </div>
        </div>
        <div class="header-actions">
          @if (messages().length > 0) {
            <button
              type="button"
              class="close-btn"
              (click)="clearChat()"
              [title]="i18n().clearChat"
              aria-label="Clear chat"
            >
              ↺
            </button>
          }
          <button type="button" class="close-btn" (click)="closeOpen()" aria-label="Close chat">✕</button>
        </div>
      </div>

      <!-- Feed Body -->
      <div class="widget-body" #scrollContainer (scroll)="onBodyScroll()">
        @if (isUserScrolledUp()) {
          <button type="button" class="widget-scroll-bottom-pill" (click)="scrollToBottom(true)">↓ New messages</button>
        }
        @for (msg of messages(); track $index) {
          <div class="message-row" [class.user-row]="msg.sender === 'user'">
            @if (msg.sender === 'assistant') {
              <div class="msg-avatar">🤖</div>
            }
            <div class="msg-bubble" [class.user-bubble]="msg.sender === 'user'">
              <div class="msg-text">{{ msg.text }}</div>
              <div class="msg-time">{{ msg.timestamp | date: 'shortTime' }}</div>
            </div>
          </div>
        }
        @if (isStreaming()) {
          <div class="message-row streaming-row">
            <div class="msg-avatar">🤖</div>
            <div class="msg-bubble streaming-bubble">
              <span class="streaming-dot"></span>
              <span class="streaming-dot"></span>
              <span class="streaming-dot"></span>
            </div>
          </div>
        }
      </div>

      <!-- Quick Replies -->
      @if (quickReplies().length > 0) {
        <div class="widget-quick-replies">
          @for (reply of quickReplies(); track reply) {
            <button class="reply-pill" (click)="selectReply(reply)">
              {{ reply }}
            </button>
          }
        </div>
      }

      <!-- Footer Input -->
      <div class="widget-footer">
        <input
          #inputBox
          type="text"
          [placeholder]="effectivePlaceholder()"
          (keydown.enter)="sendMessage(inputBox.value); inputBox.value = ''"
          class="widget-input"
        />
        @if (isStreaming()) {
          <button
            type="button"
            class="send-btn stop-btn"
            (click)="stopGeneration.emit()"
            [title]="i18n().stopGenerating"
            aria-label="Stop generating"
          >
            ■
          </button>
        } @else {
          <button
            type="button"
            class="send-btn"
            (click)="sendMessage(inputBox.value); inputBox.value = ''"
            [title]="i18n().sendMessage"
            aria-label="Send message"
          >
            ➔
          </button>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 9999;
        font-family: inherit;
      }

      /* FAB styling */
      .widget-fab {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        border: none;
        background: var(--primary-gradient, linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%));
        color: #ffffff;
        font-size: 24px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 16px rgba(79, 70, 229, 0.4);
        transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .widget-fab:hover {
        transform: scale(1.06);
      }
      .widget-fab.active {
        transform: rotate(90deg) scale(0.95);
        background: #0f172a;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
      }
      .fab-icon {
        line-height: 1;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      /* Overlay container pane */
      .widget-overlay-pane {
        position: absolute;
        bottom: 72px;
        right: 0;
        width: 360px;
        height: 500px;
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 16px;
        box-shadow:
          0 10px 25px -5px rgba(0, 0, 0, 0.15),
          0 8px 10px -6px rgba(0, 0, 0, 0.1);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        opacity: 0;
        transform: translateY(20px) scale(0.95);
        pointer-events: none;
        transition: all 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
        transform-origin: bottom right;
      }
      .widget-overlay-pane.open {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }

      /* Header styling */
      .widget-header {
        padding: 14px 16px;
        background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      .header-details {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .widget-avatar {
        font-size: 20px;
        background: rgba(255, 255, 255, 0.1);
        width: 36px;
        height: 36px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .widget-title {
        margin: 0;
        font-size: 14px;
        font-weight: 750;
      }
      .widget-status {
        font-size: 10px;
        color: #10b981;
        font-weight: 600;
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .widget-status::before {
        content: '';
        display: inline-block;
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #10b981;
      }
      .close-btn {
        background: none;
        border: none;
        color: rgba(255, 255, 255, 0.6);
        font-size: 16px;
        cursor: pointer;
        padding: 4px;
        transition: color 0.15s;
      }
      .close-btn:hover {
        color: #ffffff;
      }

      /* Body messages list feed */
      .widget-body {
        flex: 1;
        overflow-y: auto;
        padding: 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        background: var(--bg-primary, #f8fafc);
      }
      .message-row {
        display: flex;
        gap: 8px;
        align-items: flex-start;
        max-width: 85%;
      }
      .message-row.user-row {
        align-self: flex-end;
        flex-direction: row-reverse;
      }
      .msg-avatar {
        width: 28px;
        height: 28px;
        border-radius: 50%;
        background: #e2e8f0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        flex-shrink: 0;
      }
      .msg-bubble {
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--border-color, #e2e8f0);
        padding: 10px 12px;
        border-radius: 12px;
        border-top-left-radius: 2px;
        box-shadow: var(--shadow-sm);
      }
      .message-row.user-row .msg-bubble {
        background: var(--primary-color, #4f46e5);
        color: #ffffff;
        border: none;
        border-top-left-radius: 12px;
        border-top-right-radius: 2px;
      }
      .msg-text {
        font-size: 13px;
        line-height: 1.5;
        word-break: break-word;
      }
      .msg-time {
        font-size: 9px;
        color: var(--text-secondary, #64748b);
        text-align: right;
        margin-top: 4px;
      }
      .message-row.user-row .msg-time {
        color: rgba(255, 255, 255, 0.7);
      }

      /* Quick replies section */
      .widget-quick-replies {
        padding: 8px 12px;
        background: var(--bg-primary, #f8fafc);
        display: flex;
        gap: 6px;
        overflow-x: auto;
        border-top: 1px solid var(--border-color, #e2e8f0);
        white-space: nowrap;
      }
      .widget-quick-replies::-webkit-scrollbar {
        display: none;
      }
      .reply-pill {
        padding: 6px 12px;
        background: var(--bg-secondary, #ffffff);
        border: 1px solid var(--primary-color, #4f46e5);
        color: var(--primary-color, #4f46e5);
        border-radius: 16px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s;
        font-family: inherit;
      }
      .reply-pill:hover {
        background: var(--primary-color, #4f46e5);
        color: #ffffff;
      }

      /* Footer text area input */
      .widget-footer {
        padding: 12px 14px;
        background: var(--bg-secondary, #ffffff);
        border-top: 1px solid var(--border-color, #e2e8f0);
        display: flex;
        gap: 8px;
        align-items: center;
      }
      .widget-input {
        flex: 1;
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 20px;
        padding: 8px 16px;
        font-size: 13px;
        outline: none;
        background: var(--bg-primary, #f8fafc);
        color: var(--text-primary, #0f172a);
        transition: border-color 0.15s;
      }
      .widget-input:focus {
        border-color: var(--primary-color, #4f46e5);
      }
      .send-btn {
        width: 32px;
        height: 32px;
        border-radius: 50%;
        border: none;
        background: var(--primary-color, #4f46e5);
        color: #ffffff;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 14px;
        transition: background 0.15s;
      }
      .send-btn:hover {
        background: var(--primary-color-dark, #3730a3);
      }

      /* Scroll to bottom pill */
      .widget-body {
        position: relative;
      }
      .widget-scroll-bottom-pill {
        position: absolute;
        bottom: 12px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 10;
        background: #4f46e5;
        color: #ffffff;
        border: none;
        border-radius: 16px;
        padding: 4px 12px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 4px 10px rgba(79, 70, 229, 0.4);
        transition: all 0.2s ease;
      }
      .widget-scroll-bottom-pill:hover {
        background: #4338ca;
      }
      .header-actions {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .streaming-bubble {
        display: inline-flex;
        gap: 4px;
        align-items: center;
        padding: 10px 14px;
      }
      .streaming-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #64748b;
        animation: widgetPulse 1.1s infinite ease-in-out;
      }
      .streaming-dot:nth-child(2) {
        animation-delay: 0.15s;
      }
      .streaming-dot:nth-child(3) {
        animation-delay: 0.3s;
      }
      @keyframes widgetPulse {
        0%,
        80%,
        100% {
          opacity: 0.35;
          transform: scale(0.85);
        }
        40% {
          opacity: 1;
          transform: scale(1);
        }
      }
      .send-btn.stop-btn {
        background: #ef4444;
        font-size: 11px;
      }
      .widget-overlay-pane.dark {
        background: #0f172a;
        border-color: #334155;
        color: #f8fafc;
      }
      .widget-overlay-pane.dark .widget-body,
      .widget-overlay-pane.dark .widget-quick-replies {
        background: #111827;
        border-color: #1f2937;
      }
      .widget-overlay-pane.dark .msg-bubble:not(.user-bubble) {
        background: #1e293b;
        border-color: #334155;
        color: #f1f5f9;
      }
      .widget-overlay-pane.dark .widget-footer {
        background: #0f172a;
        border-color: #1f2937;
      }
      .widget-overlay-pane.dark .widget-input {
        background: #1e293b;
        border-color: #334155;
        color: #f8fafc;
      }
    `,
  ],
})
export class AIChatWidgetComponent {
  private readonly i18nService = inject(NgxCoreI18nService);
  protected readonly i18n = computed(() => this.i18nService.translations().ai ?? DEFAULT_EN_I18N.ai!);

  agentName = input<string>('AI Assistant');
  icon = input<string>('💬');
  placeholder = input<string>('');
  welcomeMessage = input<string>('Hi! How can I help you today?');
  quickReplies = input<string[]>([]);
  isStreaming = input<boolean>(false);
  theme = input<'light' | 'dark'>('light');

  effectivePlaceholder = computed(() => this.placeholder() || this.i18n().promptPlaceholder);

  messageSent = output<string>();
  stopGeneration = output<void>();
  clearMessages = output<void>();

  isOpen = signal<boolean>(false);
  messages = model<WidgetMessage[]>([]);
  isUserScrolledUp = signal<boolean>(false);

  @ViewChild('scrollContainer') scrollContainer!: ElementRef<HTMLDivElement>;

  onBodyScroll(): void {
    if (this.scrollContainer?.nativeElement) {
      const el = this.scrollContainer.nativeElement;
      const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 30;
      this.isUserScrolledUp.set(!isAtBottom);
    }
  }

  toggleOpen(): void {
    this.isOpen.update(o => !o);
    if (this.isOpen() && this.messages().length === 0) {
      this.messages.set([{ sender: 'assistant', text: this.welcomeMessage(), timestamp: new Date() }]);
    }
  }

  closeOpen(): void {
    this.isOpen.set(false);
  }

  clearChat(): void {
    this.messages.set([]);
    this.clearMessages.emit();
  }

  sendMessage(text: string): void {
    const trimmed = text.trim();
    if (!trimmed) return;

    this.messages.update(msgs => [...msgs, { sender: 'user', text: trimmed, timestamp: new Date() }]);
    this.messageSent.emit(trimmed);
    this.scrollToBottom(true);
  }

  selectReply(reply: string): void {
    this.sendMessage(reply);
  }

  addAssistantReply(text: string): void {
    this.messages.update(msgs => [...msgs, { sender: 'assistant', text, timestamp: new Date() }]);
    this.scrollToBottom();
  }

  scrollToBottom(force = false): void {
    if (this.isUserScrolledUp() && !force) return;
    setTimeout(() => {
      if (this.scrollContainer?.nativeElement) {
        this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
        if (force) this.isUserScrolledUp.set(false);
      }
    }, 50);
  }
}
