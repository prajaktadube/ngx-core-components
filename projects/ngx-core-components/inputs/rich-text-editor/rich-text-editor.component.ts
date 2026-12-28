import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewChild,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { DEFAULT_EN_I18N, NgxCoreI18nService } from 'ngx-core-components/i18n';
import {
  RichTextAiActionEvent,
  RichTextAiCommand,
  RichTextDocNode,
  RichTextEditorMode,
  RichTextMention,
  htmlToDocJson,
  htmlToMarkdown,
  sanitizeRichHtml,
} from './rich-text-editor.util';

interface SlashCommandItem {
  id: string;
  label: string;
  hint: string;
  icon: string;
}

const SLASH_COMMANDS: SlashCommandItem[] = [
  { id: 'h1', label: 'Heading 1', hint: 'Large section title', icon: 'H1' },
  { id: 'h2', label: 'Heading 2', hint: 'Medium heading', icon: 'H2' },
  { id: 'h3', label: 'Heading 3', hint: 'Small heading', icon: 'H3' },
  { id: 'ul', label: 'Bullet List', hint: 'Unordered list', icon: '•' },
  { id: 'ol', label: 'Numbered List', hint: 'Ordered list', icon: '1.' },
  { id: 'checklist', label: 'Checklist', hint: 'Interactive task item', icon: '☑' },
  { id: 'quote', label: 'Blockquote', hint: 'Callout quote block', icon: '❝' },
  { id: 'code', label: 'Code Block', hint: 'Monospace snippet', icon: '</>' },
  { id: 'table', label: 'Table (3×3)', hint: 'Structured data grid', icon: '⊞' },
  { id: 'hr', label: 'Divider', hint: 'Horizontal rule', icon: '—' },
];

const AI_COMMANDS: { id: RichTextAiCommand; label: string }[] = [
  { id: 'rewrite', label: 'Rewrite clearly' },
  { id: 'summarize', label: 'Summarize' },
  { id: 'fix-grammar', label: 'Fix grammar & spelling' },
  { id: 'professional', label: 'Professional tone' },
  { id: 'expand', label: 'Expand details' },
  { id: 'shorten', label: 'Make concise' },
];

/**
 * Enterprise zero-dependency WYSIWYG Rich Text Editor.
 * Supports formatting toolbar, `/` slash commands, `@mentions`, tables, checklists,
 * code blocks, drag/paste images, link popover, undo/redo, HTML/Markdown/JSON output,
 * and an AI writing assistant hook.
 */
@Component({
  selector: 'ngx-rich-text-editor',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => RichTextEditorComponent),
      multi: true,
    },
  ],
  template: `
    <div
      class="ngx-rte"
      [class.dark]="theme() === 'dark'"
      [class.disabled]="isDisabled()"
      [class.readonly]="readOnly()"
    >
      <!-- Toolbar -->
      <div class="rte-toolbar" role="toolbar" [attr.aria-label]="i18n().toolbarLabel">
        <div class="rte-group">
          <button type="button" class="rte-btn" [title]="i18n().undo + ' (Ctrl+Z)'" (click)="undo()">↶</button>
          <button type="button" class="rte-btn" [title]="i18n().redo + ' (Ctrl+Y)'" (click)="redo()">↷</button>
        </div>

        <span class="rte-sep"></span>

        <div class="rte-group">
          <select
            class="rte-select"
            aria-label="Block format"
            (change)="formatBlock($any($event.target).value); $any($event.target).value = 'p'"
          >
            <option value="p">Paragraph</option>
            <option value="h1">Heading 1</option>
            <option value="h2">Heading 2</option>
            <option value="h3">Heading 3</option>
            <option value="blockquote">Quote</option>
          </select>
        </div>

        <span class="rte-sep"></span>

        <div class="rte-group">
          <button type="button" class="rte-btn" title="Bold (Ctrl+B)" (click)="exec('bold')"><strong>B</strong></button>
          <button type="button" class="rte-btn" title="Italic (Ctrl+I)" (click)="exec('italic')"><em>I</em></button>
          <button type="button" class="rte-btn" title="Underline (Ctrl+U)" (click)="exec('underline')">
            <u>U</u>
          </button>
          <button type="button" class="rte-btn" title="Strikethrough" (click)="exec('strikeThrough')">
            <s>S</s>
          </button>
          <button type="button" class="rte-btn" title="Code block" (click)="insertCodeBlock()">&lt;/&gt;</button>
        </div>

        <span class="rte-sep"></span>

        <div class="rte-group">
          <button type="button" class="rte-btn" title="Bullet list" (click)="exec('insertUnorderedList')">•≡</button>
          <button type="button" class="rte-btn" title="Numbered list" (click)="exec('insertOrderedList')">1≡</button>
          <button type="button" class="rte-btn" title="Checklist" (click)="insertChecklist()">☑</button>
          <button type="button" class="rte-btn" title="Insert 3×3 table" (click)="insertTable(3, 3)">⊞</button>
          <button type="button" class="rte-btn" title="Add table row" (click)="modifyTable('add-row')">+R</button>
          <button type="button" class="rte-btn" title="Remove last table row" (click)="modifyTable('remove-row')">
            −R
          </button>
          <button type="button" class="rte-btn" title="Add table column" (click)="modifyTable('add-col')">+C</button>
          <button type="button" class="rte-btn" title="Remove last table column" (click)="modifyTable('remove-col')">
            −C
          </button>
          <button type="button" class="rte-btn" title="Insert link" (click)="toggleLinkPopover()">🔗</button>
          <label class="rte-btn rte-upload" title="Insert image">
            🖼
            <input type="file" accept="image/*" hidden (change)="onImagePicked($event)" />
          </label>
          <button type="button" class="rte-btn" title="Divider" (click)="insertDivider()">—</button>
          <button type="button" class="rte-btn" title="Clear formatting" (click)="exec('removeFormat')">Tx</button>
        </div>

        @if (enableAiAssistant()) {
          <span class="rte-sep"></span>
          <div class="rte-ai-wrap">
            <button
              type="button"
              class="rte-btn rte-ai-btn"
              [disabled]="aiLoading()"
              (click)="aiMenuOpen.set(!aiMenuOpen()); slashMenuOpen.set(false); mentionMenuOpen.set(false)"
            >
              {{ aiLoading() ? '⏳ AI…' : '✨ AI' }}
            </button>
            @if (aiMenuOpen()) {
              <div class="rte-popover rte-ai-menu" role="menu">
                @for (cmd of aiCommands; track cmd.id) {
                  <button type="button" class="rte-menu-item" role="menuitem" (click)="runAiCommand(cmd.id)">
                    {{ cmd.label }}
                  </button>
                }
              </div>
            }
          </div>
        }

        <div class="rte-modes">
          @for (m of modes; track m) {
            <button type="button" class="rte-mode-btn" [class.active]="mode() === m" (click)="setMode(m)">
              {{ m }}
            </button>
          }
        </div>
      </div>

      <!-- Link Popover -->
      @if (linkPopoverOpen()) {
        <div class="rte-link-bar" role="dialog" aria-label="Insert hyperlink">
          <input
            type="url"
            class="rte-link-input"
            placeholder="https://example.com"
            [value]="linkUrl()"
            (input)="linkUrl.set($any($event.target).value)"
            (keydown.enter)="applyLink()"
          />
          <button type="button" class="rte-mini-btn primary" (click)="applyLink()">{{ i18n().apply }}</button>
          <button type="button" class="rte-mini-btn" (click)="linkPopoverOpen.set(false)">{{ i18n().cancel }}</button>
        </div>
      }

      <!-- Editor Body -->
      <div class="rte-body-wrap" [style.min-height.px]="minHeight()">
        @if (mode() === 'visual') {
          <div
            #editorEl
            class="rte-surface"
            role="textbox"
            tabindex="0"
            aria-multiline="true"
            [attr.aria-label]="placeholder()"
            [attr.contenteditable]="!isDisabled() && !readOnly()"
            [attr.data-placeholder]="placeholder()"
            (input)="onEditorInput()"
            (keydown)="onEditorKeyDown($event)"
            (paste)="onPaste($event)"
            (drop)="onDrop($event)"
            (dragover)="$event.preventDefault()"
          ></div>

          @if (slashMenuOpen()) {
            <div class="rte-float-menu" role="listbox" [attr.aria-label]="i18n().slashCommands">
              <div class="rte-menu-title">{{ i18n().slashCommands }}</div>
              @for (cmd of filteredSlashCommands(); track cmd.id; let i = $index) {
                <button
                  type="button"
                  class="rte-slash-item"
                  [class.active]="slashActiveIndex() === i"
                  (mousedown)="$event.preventDefault(); executeSlashCommand(cmd.id)"
                >
                  <span class="rte-slash-icon">{{ cmd.icon }}</span>
                  <span class="rte-slash-text">
                    <strong>{{ cmd.label }}</strong>
                    <small>{{ cmd.hint }}</small>
                  </span>
                </button>
              }
            </div>
          }

          @if (mentionMenuOpen() && filteredMentions().length > 0) {
            <div class="rte-float-menu" role="listbox" [attr.aria-label]="i18n().mention">
              <div class="rte-menu-title">{{ i18n().mention }}</div>
              @for (m of filteredMentions(); track m.id; let i = $index) {
                <button
                  type="button"
                  class="rte-slash-item"
                  [class.active]="mentionActiveIndex() === i"
                  (mousedown)="$event.preventDefault(); insertMention(m)"
                >
                  <span class="rte-mention-avatar">{{ m.label.slice(0, 1).toUpperCase() }}</span>
                  <span class="rte-slash-text">
                    <strong>{{ m.label }}</strong>
                    @if (m.subtitle) {
                      <small>{{ m.subtitle }}</small>
                    }
                  </span>
                </button>
              }
            </div>
          }
        } @else {
          <textarea
            class="rte-code-view"
            [readonly]="mode() !== 'html' || readOnly() || isDisabled()"
            [value]="sourceViewText()"
            (input)="mode() === 'html' ? onRawHtmlEdit($any($event.target).value) : null"
          ></textarea>
        }
      </div>

      <!-- Footer -->
      <div class="rte-footer">
        <span class="rte-hint"
          >Type <code>/</code> for commands · <code>&#64;</code> to mention · Paste or drop images</span
        >
        <span class="rte-stats">{{ wordCount() }} {{ i18n().words }} · {{ charCount() }} {{ i18n().chars }}</span>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .ngx-rte {
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 12px;
        background: var(--bg-primary, #ffffff);
        color: var(--text-primary, #0f172a);
        overflow: hidden;
        font-family: inherit;
        position: relative;
      }
      .ngx-rte.dark {
        background: #0f172a;
        color: #f1f5f9;
        border-color: #334155;
      }
      .ngx-rte.disabled {
        opacity: 0.6;
        pointer-events: none;
      }
      .rte-toolbar {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 4px;
        padding: 8px 10px;
        background: var(--border-light, #f8fafc);
        border-bottom: 1px solid var(--border-color, #e2e8f0);
      }
      .ngx-rte.dark .rte-toolbar {
        background: #1e293b;
        border-bottom-color: #334155;
      }
      .rte-group {
        display: inline-flex;
        align-items: center;
        gap: 2px;
      }
      .rte-sep {
        width: 1px;
        height: 20px;
        background: var(--border-color, #cbd5e1);
        margin: 0 4px;
      }
      .rte-btn {
        min-width: 28px;
        height: 28px;
        padding: 0 6px;
        border: 1px solid transparent;
        border-radius: 6px;
        background: transparent;
        color: inherit;
        font-size: 12px;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .rte-btn:hover {
        background: rgba(79, 70, 229, 0.1);
        color: #4f46e5;
      }
      .rte-select {
        height: 28px;
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 6px;
        padding: 0 6px;
        background: var(--bg-primary, #fff);
        color: inherit;
        font-size: 12px;
      }
      .ngx-rte.dark .rte-select {
        background: #0f172a;
        border-color: #475569;
      }
      .rte-upload {
        margin: 0;
      }
      .rte-ai-wrap {
        position: relative;
      }
      .rte-ai-btn {
        background: linear-gradient(135deg, rgba(79, 70, 229, 0.12), rgba(14, 165, 233, 0.14));
        border-color: rgba(79, 70, 229, 0.25);
        color: #4f46e5;
        font-weight: 700;
        padding: 0 9px;
      }
      .rte-popover {
        position: absolute;
        top: calc(100% + 6px);
        left: 0;
        min-width: 190px;
        background: var(--bg-primary, #ffffff);
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 10px;
        box-shadow: 0 14px 32px rgba(15, 23, 42, 0.14);
        padding: 6px;
        z-index: 40;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ngx-rte.dark .rte-popover {
        background: #1e293b;
        border-color: #475569;
      }
      .rte-menu-item {
        text-align: left;
        padding: 7px 10px;
        border: none;
        border-radius: 6px;
        background: transparent;
        color: inherit;
        font-size: 12px;
        cursor: pointer;
      }
      .rte-menu-item:hover {
        background: rgba(79, 70, 229, 0.1);
        color: #4f46e5;
      }
      .rte-modes {
        margin-left: auto;
        display: inline-flex;
        gap: 2px;
        background: rgba(148, 163, 184, 0.15);
        padding: 2px;
        border-radius: 7px;
      }
      .rte-mode-btn {
        border: none;
        background: transparent;
        color: inherit;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        padding: 4px 8px;
        border-radius: 5px;
        cursor: pointer;
      }
      .rte-mode-btn.active {
        background: #4f46e5;
        color: #ffffff;
      }
      .rte-link-bar {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 12px;
        background: rgba(79, 70, 229, 0.05);
        border-bottom: 1px solid var(--border-color, #e2e8f0);
      }
      .rte-link-input {
        flex: 1;
        height: 30px;
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 7px;
        padding: 0 10px;
        background: var(--bg-primary, #fff);
        color: inherit;
        font-size: 12px;
      }
      .rte-mini-btn {
        height: 30px;
        padding: 0 10px;
        border-radius: 7px;
        border: 1px solid var(--border-color, #cbd5e1);
        background: var(--bg-primary, #fff);
        color: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .rte-mini-btn.primary {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #fff;
      }
      .rte-body-wrap {
        position: relative;
        display: flex;
        flex-direction: column;
      }
      .rte-surface {
        flex: 1;
        padding: 14px 16px;
        outline: none;
        line-height: 1.65;
        font-size: 14px;
        overflow-y: auto;
      }
      .rte-surface:empty::before {
        content: attr(data-placeholder);
        color: #94a3b8;
        pointer-events: none;
      }
      .rte-surface :is(h1, h2, h3) {
        margin: 0.6em 0 0.3em;
      }
      .rte-surface blockquote {
        margin: 8px 0;
        padding: 6px 12px;
        border-left: 3px solid #4f46e5;
        background: rgba(79, 70, 229, 0.05);
      }
      .rte-surface pre {
        background: #0f172a;
        color: #e2e8f0;
        padding: 10px 12px;
        border-radius: 8px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 12.5px;
        overflow-x: auto;
      }
      .rte-surface table {
        width: 100%;
        border-collapse: collapse;
        margin: 8px 0;
      }
      .rte-surface :is(th, td) {
        border: 1px solid var(--border-color, #cbd5e1);
        padding: 6px 10px;
      }
      .rte-surface th {
        background: rgba(148, 163, 184, 0.14);
      }
      .rte-surface img {
        max-width: 100%;
        border-radius: 8px;
      }
      .rte-surface .rte-mention {
        display: inline-block;
        padding: 1px 7px;
        border-radius: 99px;
        background: rgba(79, 70, 229, 0.12);
        color: #4f46e5;
        font-weight: 700;
        font-size: 12.5px;
      }
      .rte-code-view {
        flex: 1;
        width: 100%;
        min-height: 220px;
        box-sizing: border-box;
        border: none;
        padding: 14px 16px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 12.5px;
        background: #0f172a;
        color: #e2e8f0;
        resize: vertical;
        outline: none;
      }
      .rte-float-menu {
        position: absolute;
        left: 16px;
        bottom: 12px;
        width: 240px;
        max-height: 240px;
        overflow-y: auto;
        background: var(--bg-primary, #ffffff);
        border: 1px solid var(--border-color, #cbd5e1);
        border-radius: 11px;
        box-shadow: 0 18px 36px rgba(15, 23, 42, 0.16);
        padding: 6px;
        z-index: 30;
      }
      .ngx-rte.dark .rte-float-menu {
        background: #1e293b;
        border-color: #475569;
      }
      .rte-menu-title {
        font-size: 10px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #64748b;
        padding: 4px 8px;
      }
      .rte-slash-item {
        width: 100%;
        display: flex;
        align-items: center;
        gap: 9px;
        padding: 6px 8px;
        border: none;
        border-radius: 7px;
        background: transparent;
        color: inherit;
        text-align: left;
        cursor: pointer;
      }
      .rte-slash-item.active,
      .rte-slash-item:hover {
        background: rgba(79, 70, 229, 0.12);
        color: #4f46e5;
      }
      .rte-slash-icon,
      .rte-mention-avatar {
        width: 26px;
        height: 26px;
        border-radius: 6px;
        background: rgba(79, 70, 229, 0.1);
        color: #4f46e5;
        font-size: 11px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .rte-mention-avatar {
        border-radius: 99px;
      }
      .rte-slash-text {
        display: flex;
        flex-direction: column;
        line-height: 1.25;
        font-size: 12px;
      }
      .rte-slash-text small {
        font-size: 10.5px;
        color: #64748b;
      }
      .rte-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
        padding: 6px 12px;
        font-size: 11px;
        color: #64748b;
        border-top: 1px solid var(--border-color, #e2e8f0);
        background: var(--border-light, #f8fafc);
      }
      .ngx-rte.dark .rte-footer {
        background: #1e293b;
        border-top-color: #334155;
      }
      .rte-footer code {
        padding: 1px 4px;
        border-radius: 4px;
        background: rgba(148, 163, 184, 0.2);
      }
    `,
  ],
})
export class RichTextEditorComponent implements ControlValueAccessor, AfterViewInit {
  private readonly i18nService = inject(NgxCoreI18nService);
  protected readonly i18n = computed(
    () => this.i18nService.translations().richTextEditor ?? DEFAULT_EN_I18N.richTextEditor!
  );
  @ViewChild('editorEl') editorEl?: ElementRef<HTMLDivElement>;

  value = input<string>('');
  placeholder = input<string>('Start writing, or type "/" for commands...');
  readOnly = input<boolean>(false);
  disabled = input<boolean>(false);
  theme = input<'light' | 'dark'>('light');
  minHeight = input<number>(220);
  mentions = input<RichTextMention[]>([
    { id: 'alice', label: 'Alice Chen', subtitle: 'Product Lead' },
    { id: 'bob', label: 'Bob Patel', subtitle: 'Staff Engineer' },
    { id: 'maya', label: 'Maya Rao', subtitle: 'Design Systems' },
  ]);
  enableAiAssistant = input<boolean>(true);
  aiHandler = input<((req: RichTextAiActionEvent) => Promise<string>) | null>(null);
  imageUploadHandler = input<((file: File) => Promise<string>) | null>(null);

  valueChange = output<string>();
  markdownChange = output<string>();
  jsonChange = output<RichTextDocNode>();
  aiAction = output<RichTextAiActionEvent>();

  readonly modes: RichTextEditorMode[] = ['visual', 'html', 'markdown', 'json'];
  readonly aiCommands = AI_COMMANDS;
  readonly mode = signal<RichTextEditorMode>('visual');
  readonly htmlContent = signal<string>('');
  readonly cvaDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  readonly slashMenuOpen = signal(false);
  readonly slashQuery = signal('');
  readonly slashActiveIndex = signal(0);

  readonly mentionMenuOpen = signal(false);
  readonly mentionQuery = signal('');
  readonly mentionActiveIndex = signal(0);

  readonly linkPopoverOpen = signal(false);
  readonly linkUrl = signal('https://');
  readonly aiMenuOpen = signal(false);
  readonly aiLoading = signal(false);

  private readonly history: string[] = [''];
  private historyIdx = 0;
  private onChange: (val: string) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  readonly filteredSlashCommands = computed(() => {
    const q = this.slashQuery().trim().toLowerCase();
    if (!q) return SLASH_COMMANDS;
    return SLASH_COMMANDS.filter(c => c.label.toLowerCase().includes(q) || c.id.includes(q));
  });

  readonly filteredMentions = computed(() => {
    const q = this.mentionQuery().trim().toLowerCase();
    const list = this.mentions();
    if (!q) return list;
    return list.filter(m => m.label.toLowerCase().includes(q) || m.id.toLowerCase().includes(q));
  });

  readonly sourceViewText = computed(() => {
    const html = this.htmlContent();
    switch (this.mode()) {
      case 'markdown':
        return htmlToMarkdown(html);
      case 'json':
        return JSON.stringify(htmlToDocJson(html), null, 2);
      default:
        return html;
    }
  });

  readonly plainText = computed(() =>
    this.htmlContent()
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
  );

  readonly wordCount = computed(() => (this.plainText() ? this.plainText().split(/\s+/).length : 0));
  readonly charCount = computed(() => this.plainText().length);

  constructor() {
    effect(() => {
      const incoming = sanitizeRichHtml(this.value());
      if (incoming !== this.htmlContent()) {
        this.htmlContent.set(incoming);
        this.syncSurface(incoming);
      }
    });
  }

  ngAfterViewInit(): void {
    this.syncSurface(this.htmlContent());
  }

  writeValue(val: string | null): void {
    const safe = sanitizeRichHtml(val ?? '');
    this.htmlContent.set(safe);
    this.syncSurface(safe);
  }

  registerOnChange(fn: (val: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  setMode(next: RichTextEditorMode): void {
    this.mode.set(next);
    if (next === 'visual') {
      setTimeout(() => this.syncSurface(this.htmlContent()), 0);
    }
  }

  private syncSurface(html: string): void {
    const el = this.editorEl?.nativeElement;
    if (el && el.innerHTML !== html) {
      el.innerHTML = html;
    }
  }

  private commitHtml(raw: string, pushHistory = true): void {
    const safe = sanitizeRichHtml(raw);
    this.htmlContent.set(safe);
    if (pushHistory && this.history[this.historyIdx] !== safe) {
      this.history.splice(this.historyIdx + 1);
      this.history.push(safe);
      if (this.history.length > 60) this.history.shift();
      this.historyIdx = this.history.length - 1;
    }
    this.onChange(safe);
    this.onTouched();
    this.valueChange.emit(safe);
    this.markdownChange.emit(htmlToMarkdown(safe));
    this.jsonChange.emit(htmlToDocJson(safe));
  }

  onEditorInput(): void {
    const el = this.editorEl?.nativeElement;
    if (!el) return;
    this.commitHtml(el.innerHTML);
    this.detectTriggers();
  }

  onRawHtmlEdit(raw: string): void {
    this.commitHtml(raw);
  }

  private detectTriggers(): void {
    const sel = typeof window !== 'undefined' ? window.getSelection() : null;
    if (!sel || !sel.rangeCount) return;
    const node = sel.anchorNode;
    const before = node?.textContent?.slice(0, sel.anchorOffset) ?? '';
    const slashMatch = before.match(/(?:^|\s)\/([a-z0-9]*)$/i);
    if (slashMatch) {
      this.slashQuery.set(slashMatch[1]);
      this.slashActiveIndex.set(0);
      this.slashMenuOpen.set(true);
      this.mentionMenuOpen.set(false);
      return;
    }
    const mentionMatch = before.match(/(?:^|\s)@([a-z0-9_ ]*)$/i);
    if (mentionMatch) {
      this.mentionQuery.set(mentionMatch[1]);
      this.mentionActiveIndex.set(0);
      this.mentionMenuOpen.set(true);
      this.slashMenuOpen.set(false);
      return;
    }
    this.slashMenuOpen.set(false);
    this.mentionMenuOpen.set(false);
  }

  onEditorKeyDown(event: KeyboardEvent): void {
    if (this.slashMenuOpen()) {
      const list = this.filteredSlashCommands();
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.slashActiveIndex.update(i => (i + 1) % Math.max(1, list.length));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.slashActiveIndex.update(i => (i - 1 + Math.max(1, list.length)) % Math.max(1, list.length));
        return;
      }
      if (event.key === 'Enter' && list[this.slashActiveIndex()]) {
        event.preventDefault();
        this.executeSlashCommand(list[this.slashActiveIndex()].id);
        return;
      }
      if (event.key === 'Escape') {
        this.slashMenuOpen.set(false);
        return;
      }
    }
    if (this.mentionMenuOpen()) {
      const list = this.filteredMentions();
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        this.mentionActiveIndex.update(i => (i + 1) % Math.max(1, list.length));
        return;
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        this.mentionActiveIndex.update(i => (i - 1 + Math.max(1, list.length)) % Math.max(1, list.length));
        return;
      }
      if (event.key === 'Enter' && list[this.mentionActiveIndex()]) {
        event.preventDefault();
        this.insertMention(list[this.mentionActiveIndex()]);
        return;
      }
      if (event.key === 'Escape') {
        this.mentionMenuOpen.set(false);
        return;
      }
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) this.redo();
      else this.undo();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      this.redo();
    }
  }

  undo(): void {
    if (this.historyIdx <= 0) return;
    this.historyIdx--;
    const prev = this.history[this.historyIdx];
    this.htmlContent.set(prev);
    this.syncSurface(prev);
    this.commitHtml(prev, false);
  }

  redo(): void {
    if (this.historyIdx >= this.history.length - 1) return;
    this.historyIdx++;
    const next = this.history[this.historyIdx];
    this.htmlContent.set(next);
    this.syncSurface(next);
    this.commitHtml(next, false);
  }

  exec(command: string, val?: string): void {
    if (this.mode() !== 'visual') return;
    this.editorEl?.nativeElement.focus();
    if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
      document.execCommand(command, false, val);
    }
    this.onEditorInput();
  }

  formatBlock(tag: string): void {
    this.exec('formatBlock', tag);
  }

  insertCodeBlock(): void {
    this.insertHtml('<pre><code>// code snippet</code></pre><p><br></p>');
  }

  insertChecklist(): void {
    this.insertHtml('<p><input type="checkbox"> Task item</p>');
  }

  insertTable(rows: number, cols: number): void {
    const header = `<tr>${Array.from({ length: cols }, (_, c) => `<th>Header ${c + 1}</th>`).join('')}</tr>`;
    const body = Array.from(
      { length: Math.max(1, rows - 1) },
      () => `<tr>${Array.from({ length: cols }, () => '<td>Cell</td>').join('')}</tr>`
    ).join('');
    this.insertHtml(`<table><thead>${header}</thead><tbody>${body}</tbody></table><p><br></p>`);
  }

  /** Add or remove a row/column on the active (or last) table inside the editor. */
  modifyTable(action: 'add-row' | 'remove-row' | 'add-col' | 'remove-col'): void {
    const surface = this.editorEl?.nativeElement;
    if (!surface) return;
    const sel = typeof window !== 'undefined' ? window.getSelection() : null;
    const anchorEl = sel?.anchorNode instanceof HTMLElement ? sel.anchorNode : (sel?.anchorNode?.parentElement ?? null);
    const tables = surface.querySelectorAll('table');
    const table = anchorEl?.closest('table') ?? tables[tables.length - 1] ?? null;
    if (!table) return;

    if (action === 'add-row') {
      const tbody = table.tBodies[0] ?? table.createTBody();
      const colCount = table.rows[0]?.cells.length ?? 1;
      const row = tbody.insertRow();
      for (let i = 0; i < colCount; i++) {
        const td = row.insertCell();
        td.textContent = 'Cell';
      }
    } else if (action === 'remove-row') {
      const tbody = table.tBodies[0];
      if (tbody && tbody.rows.length > 0) tbody.deleteRow(tbody.rows.length - 1);
    } else if (action === 'add-col') {
      for (const row of Array.from(table.rows)) {
        const isHeader = row.parentElement?.tagName.toLowerCase() === 'thead';
        const cell = document.createElement(isHeader ? 'th' : 'td');
        cell.textContent = isHeader ? `Header ${row.cells.length + 1}` : 'Cell';
        row.appendChild(cell);
      }
    } else if (action === 'remove-col') {
      const colCount = table.rows[0]?.cells.length ?? 0;
      if (colCount <= 1) return;
      for (const row of Array.from(table.rows)) {
        if (row.cells.length > 1) row.deleteCell(row.cells.length - 1);
      }
    }
    this.onEditorInput();
  }

  insertDivider(): void {
    this.insertHtml('<hr><p><br></p>');
  }

  toggleLinkPopover(): void {
    this.linkPopoverOpen.update(v => !v);
    this.aiMenuOpen.set(false);
  }

  applyLink(): void {
    const url = this.linkUrl().trim();
    if (url && /^https?:\/\//i.test(url)) {
      this.exec('createLink', url);
    }
    this.linkPopoverOpen.set(false);
  }

  executeSlashCommand(cmdId: string): void {
    this.stripTriggerToken('/');
    this.slashMenuOpen.set(false);
    switch (cmdId) {
      case 'h1':
      case 'h2':
      case 'h3':
        this.formatBlock(cmdId);
        break;
      case 'ul':
        this.exec('insertUnorderedList');
        break;
      case 'ol':
        this.exec('insertOrderedList');
        break;
      case 'checklist':
        this.insertChecklist();
        break;
      case 'quote':
        this.formatBlock('blockquote');
        break;
      case 'code':
        this.insertCodeBlock();
        break;
      case 'table':
        this.insertTable(3, 3);
        break;
      case 'hr':
        this.insertDivider();
        break;
    }
  }

  insertMention(mention: RichTextMention): void {
    this.stripTriggerToken('@');
    this.mentionMenuOpen.set(false);
    this.insertHtml(
      `<span class="rte-mention" contenteditable="false" data-mention-id="${mention.id}">@${mention.label}</span>&nbsp;`
    );
  }

  private stripTriggerToken(prefix: '/' | '@'): void {
    const sel = typeof window !== 'undefined' ? window.getSelection() : null;
    if (!sel || !sel.rangeCount) return;
    const node = sel.anchorNode;
    if (!node || node.nodeType !== Node.TEXT_NODE) return;
    const txt = node.textContent ?? '';
    const offset = sel.anchorOffset;
    const start = txt.lastIndexOf(prefix, offset - 1);
    if (start >= 0) {
      const range = document.createRange();
      range.setStart(node, start);
      range.setEnd(node, offset);
      range.deleteContents();
    }
  }

  private insertHtml(fragment: string): void {
    this.editorEl?.nativeElement.focus();
    if (typeof document !== 'undefined' && typeof document.execCommand === 'function') {
      document.execCommand('insertHTML', false, fragment);
      this.onEditorInput();
    } else {
      this.commitHtml(this.htmlContent() + fragment);
    }
  }

  onImagePicked(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) void this.handleImageFile(file);
  }

  onPaste(event: ClipboardEvent): void {
    const items = event.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          event.preventDefault();
          void this.handleImageFile(file);
          return;
        }
      }
    }
  }

  onDrop(event: DragEvent): void {
    const file = event.dataTransfer?.files?.[0];
    if (file && file.type.startsWith('image/')) {
      event.preventDefault();
      void this.handleImageFile(file);
    }
  }

  private async handleImageFile(file: File): Promise<void> {
    const uploader = this.imageUploadHandler();
    if (uploader) {
      const url = await uploader(file);
      if (url) this.insertHtml(`<img src="${url}" alt="${file.name}" />`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.insertHtml(`<img src="${reader.result}" alt="${file.name}" />`);
      }
    };
    reader.readAsDataURL(file);
  }

  async runAiCommand(command: RichTextAiCommand): Promise<void> {
    this.aiMenuOpen.set(false);
    const selectedText = typeof window !== 'undefined' ? (window.getSelection()?.toString() ?? '') : '';
    const payload: RichTextAiActionEvent = {
      command,
      selectedText,
      fullText: this.plainText(),
      fullHtml: this.htmlContent(),
    };
    this.aiAction.emit(payload);
    const handler = this.aiHandler();
    if (!handler) return;
    this.aiLoading.set(true);
    try {
      const resultHtml = await handler(payload);
      if (resultHtml) {
        if (selectedText) this.insertHtml(resultHtml);
        else {
          this.syncSurface(sanitizeRichHtml(resultHtml));
          this.commitHtml(resultHtml);
        }
      }
    } finally {
      this.aiLoading.set(false);
    }
  }
}
