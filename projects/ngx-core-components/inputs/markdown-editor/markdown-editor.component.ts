import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { DEFAULT_EN_I18N, NGX_CORE_I18N } from 'ngx-core-components/i18n';

export type MarkdownEditorMode = 'write' | 'preview' | 'split';

let nextMarkdownEditorId = 0;

/**
 * Zero-dependency Markdown & Rich-Text editor with formatting toolbar,
 * keyboard shortcuts (Ctrl/Cmd+B/I/K), live preview/split mode, XSS-safe
 * HTML rendering, and ControlValueAccessor.
 */
@Component({
  selector: 'ngx-markdown-editor',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MarkdownEditorComponent),
      multi: true,
    },
  ],
  template: `
    <div class="ngx-md-wrapper" [class.disabled]="isDisabled()">
      @if (label()) {
        <label class="ngx-md-label" [for]="textareaId">{{ label() }}</label>
      }

      <div class="ngx-md-shell" [class.invalid]="resolvedStatus() === 'error'">
        @if (showToolbar()) {
          <div class="ngx-md-header">
            <div class="ngx-md-toolbar" role="toolbar" aria-label="Formatting options">
              <button
                type="button"
                class="md-tool-btn"
                title="Bold (Ctrl+B)"
                aria-label="Bold"
                [disabled]="isDisabled() || readonly() || mode() === 'preview'"
                (click)="wrapSelection('**', '**', 'bold text')"
              >
                <strong>B</strong>
              </button>
              <button
                type="button"
                class="md-tool-btn"
                title="Italic (Ctrl+I)"
                aria-label="Italic"
                [disabled]="isDisabled() || readonly() || mode() === 'preview'"
                (click)="wrapSelection('*', '*', 'italic text')"
              >
                <em>I</em>
              </button>
              <button
                type="button"
                class="md-tool-btn"
                title="Inline code"
                aria-label="Code"
                [disabled]="isDisabled() || readonly() || mode() === 'preview'"
                (click)="wrapSelection('\`', '\`', 'code')"
              >
                <code>&lt;/&gt;</code>
              </button>
              <button
                type="button"
                class="md-tool-btn"
                title="Heading"
                aria-label="Heading"
                [disabled]="isDisabled() || readonly() || mode() === 'preview'"
                (click)="prefixLine('## ')"
              >
                H2
              </button>
              <button
                type="button"
                class="md-tool-btn"
                title="Link (Ctrl+K)"
                aria-label="Link"
                [disabled]="isDisabled() || readonly() || mode() === 'preview'"
                (click)="insertLink()"
              >
                🔗
              </button>
              <button
                type="button"
                class="md-tool-btn"
                title="Bullet list"
                aria-label="Bullet list"
                [disabled]="isDisabled() || readonly() || mode() === 'preview'"
                (click)="prefixLine('- ')"
              >
                • List
              </button>
              <button
                type="button"
                class="md-tool-btn"
                title="Quote"
                aria-label="Blockquote"
                [disabled]="isDisabled() || readonly() || mode() === 'preview'"
                (click)="prefixLine('> ')"
              >
                ❝
              </button>
            </div>

            <div class="ngx-md-modes" role="tablist" aria-label="Editor view mode">
              @for (m of modes; track m) {
                <button
                  type="button"
                  role="tab"
                  class="md-mode-btn"
                  [class.active]="mode() === m"
                  [attr.aria-selected]="mode() === m"
                  (click)="mode.set(m)"
                >
                  {{ modeLabel(m) }}
                </button>
              }
            </div>
          </div>
        }

        <div class="ngx-md-body" [class.split]="mode() === 'split'">
          @if (mode() === 'write' || mode() === 'split') {
            <textarea
              #editorTextarea
              [id]="textareaId"
              class="ngx-md-textarea"
              [rows]="rows()"
              [value]="currentValue()"
              [placeholder]="placeholder()"
              [disabled]="isDisabled()"
              [readOnly]="readonly()"
              [attr.maxlength]="maxLength()"
              [attr.aria-invalid]="resolvedStatus() === 'error' ? 'true' : null"
              [attr.aria-describedby]="describedById()"
              (input)="onTextareaInput($event)"
              (keydown)="onTextareaKeydown($event)"
              (blur)="onBlur()"
            ></textarea>
          }

          @if (mode() === 'preview' || mode() === 'split') {
            <div class="ngx-md-preview" [innerHTML]="renderedPreview()"></div>
          }
        </div>

        @if (maxLength() !== null) {
          <div class="ngx-md-footer">
            <span>{{ currentValue().length }} / {{ maxLength() }}</span>
          </div>
        }
      </div>

      @if (error()) {
        <div class="ngx-md-error" [id]="errorId" role="alert">{{ error() }}</div>
      } @else if (hint()) {
        <div class="ngx-md-hint" [id]="hintId">{{ hint() }}</div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        font-family: var(--ngx-font-family, system-ui, sans-serif);
      }
      .ngx-md-wrapper {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .ngx-md-label {
        font-size: 13px;
        font-weight: 500;
        color: var(--ngx-input-label, #374151);
      }
      .ngx-md-shell {
        border: 1px solid var(--ngx-input-border, #d1d5db);
        border-radius: var(--ngx-input-radius, 10px);
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-input-text, #111827);
        overflow: hidden;
      }
      .ngx-md-shell.invalid {
        border-color: var(--ngx-color-danger, #ef4444);
      }
      .ngx-md-header {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        padding: 8px 10px;
        border-bottom: 1px solid var(--ngx-border, #e5e7eb);
        background: var(--ngx-surface-subtle, #f8fafc);
      }
      .ngx-md-toolbar,
      .ngx-md-modes {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }
      .md-tool-btn,
      .md-mode-btn {
        min-width: 30px;
        min-height: 30px;
        padding: 4px 8px;
        border: 1px solid transparent;
        border-radius: 6px;
        background: transparent;
        color: inherit;
        font: inherit;
        font-size: 12px;
        cursor: pointer;
      }
      .md-tool-btn:hover:not(:disabled),
      .md-mode-btn:hover {
        background: rgba(148, 163, 184, 0.16);
      }
      .md-tool-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .md-mode-btn.active {
        background: var(--ngx-color-primary, #4f46e5);
        color: #ffffff;
      }
      .ngx-md-body {
        display: grid;
        grid-template-columns: 1fr;
      }
      .ngx-md-body.split {
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      }
      .ngx-md-textarea {
        width: 100%;
        min-height: 150px;
        padding: 12px;
        border: 0;
        outline: none;
        resize: vertical;
        background: transparent;
        color: inherit;
        font-family: var(--ngx-font-mono, ui-monospace, SFMono-Regular, monospace);
        font-size: 13.5px;
        line-height: 1.55;
        box-sizing: border-box;
      }
      .ngx-md-body.split .ngx-md-textarea {
        border-inline-end: 1px solid var(--ngx-border, #e5e7eb);
      }
      .ngx-md-preview {
        min-height: 150px;
        padding: 12px 14px;
        font-size: 14px;
        line-height: 1.6;
        overflow-wrap: anywhere;
      }
      .ngx-md-preview :is(h1, h2, h3) {
        margin: 0 0 8px;
      }
      .ngx-md-preview p {
        margin: 0 0 8px;
      }
      .ngx-md-preview blockquote {
        margin: 8px 0;
        padding-inline-start: 12px;
        border-inline-start: 3px solid var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-text-muted, #6b7280);
      }
      .ngx-md-preview code {
        padding: 2px 5px;
        border-radius: 4px;
        background: rgba(148, 163, 184, 0.2);
        font-family: var(--ngx-font-mono, ui-monospace, monospace);
        font-size: 12.5px;
      }
      .ngx-md-footer {
        display: flex;
        justify-content: flex-end;
        padding: 4px 10px 6px;
        font-size: 11px;
        color: var(--ngx-text-muted, #6b7280);
      }
      .ngx-md-hint {
        font-size: 12px;
        color: var(--ngx-text-muted, #6b7280);
      }
      .ngx-md-error {
        font-size: 12px;
        color: var(--ngx-color-danger, #ef4444);
      }
      :host-context(body.dark),
      :host-context([data-theme='dark']),
      :host-context(.dark) {
        .ngx-md-label {
          color: var(--ngx-input-label, #e5e7eb);
        }
        .ngx-md-shell {
          background: var(--ngx-input-bg, #1f2937);
          color: var(--ngx-input-text, #f9fafb);
          border-color: var(--ngx-input-border, #374151);
        }
        .ngx-md-header {
          background: #111827;
          border-bottom-color: #374151;
        }
      }
    `,
  ],
})
export class MarkdownEditorComponent implements ControlValueAccessor {
  private readonly sanitizer = inject(DomSanitizer);
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;

  readonly value = input<string>('');
  readonly label = input<string>('');
  readonly placeholder = input<string>('Write Markdown here...');
  readonly mode = model<MarkdownEditorMode>('write');
  readonly rows = input<number>(7);
  readonly disabled = input<boolean>(false);
  readonly readonly = input<boolean>(false);
  readonly showToolbar = input<boolean>(true);
  readonly maxLength = input<number | null>(null);
  readonly hint = input<string>('');
  readonly error = input<string>('');
  readonly status = input<'default' | 'error'>('default');

  readonly valueChange = output<string>();
  readonly textareaEl = viewChild<ElementRef<HTMLTextAreaElement>>('editorTextarea');

  readonly modes: readonly MarkdownEditorMode[] = ['write', 'preview', 'split'];

  private readonly uid = ++nextMarkdownEditorId;
  readonly textareaId = `ngx-md-editor-${this.uid}`;
  readonly hintId = `ngx-md-hint-${this.uid}`;
  readonly errorId = `ngx-md-err-${this.uid}`;

  private readonly cvaValue = signal<string>('');
  private readonly cvaActive = signal(false);
  private readonly cvaDisabled = signal(false);

  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  readonly resolvedStatus = computed(() => (this.error() ? 'error' : this.status()));
  readonly currentValue = computed(() => (this.cvaActive() ? this.cvaValue() : this.value()) ?? '');

  readonly describedById = computed(() => {
    if (this.error()) return this.errorId;
    if (this.hint()) return this.hintId;
    return null;
  });

  readonly renderedPreview = computed<SafeHtml>(() => {
    const html = renderSafeMarkdown(this.currentValue());
    return this.sanitizer.bypassSecurityTrustHtml(html);
  });

  private onChange: (value: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  modeLabel(mode: MarkdownEditorMode): string {
    if (mode === 'write') return 'Write';
    if (mode === 'preview') return 'Preview';
    return 'Split';
  }

  onTextareaInput(event: Event): void {
    const val = (event.target as HTMLTextAreaElement).value;
    this.commitValue(val);
  }

  onTextareaKeydown(event: KeyboardEvent): void {
    if (this.isDisabled() || this.readonly()) return;
    if (event.ctrlKey || event.metaKey) {
      const key = event.key.toLowerCase();
      if (key === 'b') {
        event.preventDefault();
        this.wrapSelection('**', '**', 'bold text');
      } else if (key === 'i') {
        event.preventDefault();
        this.wrapSelection('*', '*', 'italic text');
      } else if (key === 'k') {
        event.preventDefault();
        this.insertLink();
      }
    }
  }

  wrapSelection(before: string, after: string, fallbackText: string): void {
    if (this.isDisabled() || this.readonly()) return;
    const textarea = this.textareaEl()?.nativeElement;
    const text = this.currentValue();
    const start = textarea?.selectionStart ?? text.length;
    const end = textarea?.selectionEnd ?? text.length;
    const selected = text.slice(start, end) || fallbackText;
    const next = `${text.slice(0, start)}${before}${selected}${after}${text.slice(end)}`;
    this.commitValue(next);
  }

  prefixLine(prefix: string): void {
    if (this.isDisabled() || this.readonly()) return;
    const textarea = this.textareaEl()?.nativeElement;
    const text = this.currentValue();
    const start = textarea?.selectionStart ?? text.length;
    const lineStart = text.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
    const next = `${text.slice(0, lineStart)}${prefix}${text.slice(lineStart)}`;
    this.commitValue(next);
  }

  insertLink(): void {
    if (this.isDisabled() || this.readonly()) return;
    const textarea = this.textareaEl()?.nativeElement;
    const text = this.currentValue();
    const start = textarea?.selectionStart ?? text.length;
    const end = textarea?.selectionEnd ?? text.length;
    const selected = text.slice(start, end) || 'link text';
    const next = `${text.slice(0, start)}[${selected}](https://example.com)${text.slice(end)}`;
    this.commitValue(next);
  }

  onBlur(): void {
    this.onTouched();
  }

  writeValue(value: string | null): void {
    this.cvaActive.set(true);
    this.cvaValue.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  private commitValue(val: string): void {
    this.cvaActive.set(true);
    this.cvaValue.set(val);
    this.onChange(val);
    this.valueChange.emit(val);
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInlineMarkdown(escapedLine: string): string {
  return escapedLine
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

export function renderSafeMarkdown(markdown: string): string {
  if (!markdown.trim()) return '<p></p>';
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const htmlParts: string[] = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      htmlParts.push('</ul>');
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const escaped = escapeHtml(rawLine);
    if (!escaped.trim()) {
      closeList();
      continue;
    }

    if (escaped.startsWith('### ')) {
      closeList();
      htmlParts.push(`<h3>${formatInlineMarkdown(escaped.slice(4))}</h3>`);
    } else if (escaped.startsWith('## ')) {
      closeList();
      htmlParts.push(`<h2>${formatInlineMarkdown(escaped.slice(3))}</h2>`);
    } else if (escaped.startsWith('# ')) {
      closeList();
      htmlParts.push(`<h1>${formatInlineMarkdown(escaped.slice(2))}</h1>`);
    } else if (escaped.startsWith('&gt; ')) {
      closeList();
      htmlParts.push(`<blockquote>${formatInlineMarkdown(escaped.slice(5))}</blockquote>`);
    } else if (escaped.startsWith('- ') || escaped.startsWith('* ')) {
      if (!inList) {
        htmlParts.push('<ul>');
        inList = true;
      }
      htmlParts.push(`<li>${formatInlineMarkdown(escaped.slice(2))}</li>`);
    } else {
      closeList();
      htmlParts.push(`<p>${formatInlineMarkdown(escaped)}</p>`);
    }
  }

  closeList();
  return htmlParts.join('');
}
