import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { buildUnifiedPatch, computeDiff, type DiffLayout, type DiffMode, type DiffResult } from './diff-viewer.util';

@Component({
  selector: 'ngx-diff-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="ngx-diff"
      [class.dark]="theme() === 'dark'"
      [attr.aria-label]="oldLabel() + ' compared with ' + newLabel()"
    >
      @if (showHeader()) {
        <header class="diff-toolbar" role="toolbar" aria-label="Diff viewer controls">
          <div class="diff-stats" aria-live="polite">
            <span class="stat stat-add">+{{ diff().stats.added }}</span>
            <span class="stat stat-rem">-{{ diff().stats.removed }}</span>
            <span class="stat stat-mod">~{{ diff().stats.modified }}</span>
            @if (diff().stats.added === 0 && diff().stats.removed === 0 && diff().stats.modified === 0) {
              <span class="stat-identical">Identical</span>
            }
          </div>

          <div class="diff-controls">
            <div class="seg-group" role="group" aria-label="Diff layout">
              <button
                type="button"
                class="seg-btn"
                [class.active]="activeLayout() === 'split'"
                [attr.aria-pressed]="activeLayout() === 'split'"
                (click)="setLayout('split')"
              >
                Split
              </button>
              <button
                type="button"
                class="seg-btn"
                [class.active]="activeLayout() === 'unified'"
                [attr.aria-pressed]="activeLayout() === 'unified'"
                (click)="setLayout('unified')"
              >
                Unified
              </button>
            </div>

            <div class="seg-group" role="group" aria-label="Comparison mode">
              <button
                type="button"
                class="seg-btn"
                [class.active]="activeMode() === 'text'"
                [attr.aria-pressed]="activeMode() === 'text'"
                (click)="setMode('text')"
              >
                Text
              </button>
              <button
                type="button"
                class="seg-btn"
                [class.active]="activeMode() === 'json'"
                [attr.aria-pressed]="activeMode() === 'json'"
                (click)="setMode('json')"
              >
                JSON
              </button>
            </div>

            <label class="ctx-label">
              Context
              <select
                class="ctx-select"
                [value]="activeContext()"
                (change)="contextOverride.set(+$any($event.target).value)"
              >
                <option value="-1">All lines</option>
                <option value="0">0 lines</option>
                <option value="2">2 lines</option>
                <option value="3">3 lines</option>
                <option value="5">5 lines</option>
              </select>
            </label>

            <button
              type="button"
              class="tool-btn"
              [class.active]="activeIgnoreWs()"
              [attr.aria-pressed]="activeIgnoreWs()"
              title="Ignore leading/trailing and repeated whitespace"
              (click)="wsOverride.set(!activeIgnoreWs())"
            >
              WS
            </button>
            <button
              type="button"
              class="tool-btn"
              [class.active]="activeIgnoreCase()"
              [attr.aria-pressed]="activeIgnoreCase()"
              title="Ignore letter case"
              (click)="caseOverride.set(!activeIgnoreCase())"
            >
              Aa
            </button>
            @if (activeMode() === 'json') {
              <button
                type="button"
                class="tool-btn"
                [class.active]="activeSortKeys()"
                [attr.aria-pressed]="activeSortKeys()"
                title="Sort object keys recursively before diffing"
                (click)="sortKeysOverride.set(!activeSortKeys())"
              >
                Sort Keys
              </button>
            }

            @if (diff().hunkRowIndices.length > 0) {
              <div class="nav-group">
                <button type="button" class="tool-btn" aria-label="Previous change" (click)="stepHunk(-1)">↑</button>
                <span class="hunk-pos">{{ activeHunk() + 1 }}/{{ diff().hunkRowIndices.length }}</span>
                <button type="button" class="tool-btn" aria-label="Next change" (click)="stepHunk(1)">↓</button>
              </div>
            }

            @if (editable()) {
              <button
                type="button"
                class="tool-btn"
                [class.active]="editorOpen()"
                (click)="editorOpen.set(!editorOpen())"
              >
                Edit
              </button>
            }

            <button type="button" class="tool-btn" (click)="copyPatch()">
              {{ copied() ? 'Copied ✓' : 'Copy Patch' }}
            </button>
            <button type="button" class="tool-btn" (click)="downloadPatch()">.patch</button>
          </div>
        </header>
      }

      @if (diff().jsonError) {
        <div class="diff-alert" role="alert">{{ diff().jsonError }} — showing raw text diff.</div>
      }

      @if (activeMode() === 'json' && diff().jsonChanges.length > 0) {
        <div class="json-summary" aria-label="Changed JSON paths">
          <span class="json-summary-label">Paths ({{ diff().jsonChanges.length }}):</span>
          @for (ch of diff().jsonChanges.slice(0, 12); track ch.path) {
            <span class="json-chip" [class]="'chip-' + ch.kind">
              {{ ch.kind === 'added' ? '+' : ch.kind === 'removed' ? '-' : '~' }} {{ ch.path }}
            </span>
          }
          @if (diff().jsonChanges.length > 12) {
            <span class="json-more">+{{ diff().jsonChanges.length - 12 }} more</span>
          }
        </div>
      }

      @if (editable() && editorOpen()) {
        <div class="diff-editors">
          <label class="editor-pane">
            <span>{{ oldLabel() }}</span>
            <textarea
              [value]="currentOriginal()"
              spellcheck="false"
              (input)="onOriginalInput($any($event.target).value)"
            ></textarea>
          </label>
          <label class="editor-pane">
            <span>{{ newLabel() }}</span>
            <textarea
              [value]="currentModified()"
              spellcheck="false"
              (input)="onModifiedInput($any($event.target).value)"
            ></textarea>
          </label>
        </div>
      }

      <div #scrollHost class="diff-scroll" [style.maxHeight.px]="height()">
        @if (activeLayout() === 'split') {
          <div class="split-head">
            <span class="pane-title">{{ oldLabel() }}</span>
            <span class="pane-title">{{ newLabel() }}</span>
          </div>
          <div class="split-body" role="table" aria-label="Side-by-side diff">
            @for (row of diff().splitRows; track row.index) {
              @if (row.collapsedCount) {
                <div class="fold-row" role="row">
                  <button type="button" class="fold-btn" (click)="contextOverride.set(-1)">
                    ⋯ {{ row.collapsedCount }} unchanged lines (expand all)
                  </button>
                </div>
              } @else {
                <div
                  class="split-row"
                  role="row"
                  [attr.data-row]="row.index"
                  [class.row-active-hunk]="isRowInActiveHunk(row.index)"
                >
                  <div
                    class="split-cell cell-left"
                    role="cell"
                    [class.cell-remove]="row.kind === 'remove' || row.kind === 'modify'"
                    [class.cell-empty]="row.kind === 'add'"
                  >
                    <span class="line-no">{{ row.oldLineNo ?? '' }}</span>
                    <span class="line-sign">{{ row.kind === 'remove' || row.kind === 'modify' ? '-' : '' }}</span>
                    <span class="line-text">
                      @if (row.oldSpans) {
                        @for (sp of row.oldSpans; track $index) {
                          <span [class.word-del]="sp.changed">{{ sp.text }}</span>
                        }
                      } @else {
                        {{ row.oldText }}
                      }
                    </span>
                  </div>
                  <div
                    class="split-cell cell-right"
                    role="cell"
                    [class.cell-add]="row.kind === 'add' || row.kind === 'modify'"
                    [class.cell-empty]="row.kind === 'remove'"
                  >
                    <span class="line-no">{{ row.newLineNo ?? '' }}</span>
                    <span class="line-sign">{{ row.kind === 'add' || row.kind === 'modify' ? '+' : '' }}</span>
                    <span class="line-text">
                      @if (row.newSpans) {
                        @for (sp of row.newSpans; track $index) {
                          <span [class.word-add]="sp.changed">{{ sp.text }}</span>
                        }
                      } @else {
                        {{ row.newText }}
                      }
                    </span>
                  </div>
                </div>
              }
            }
          </div>
        } @else {
          <div class="unified-body" role="table" aria-label="Unified diff">
            @for (row of diff().unifiedRows; track row.index) {
              @if (row.kind === 'fold') {
                <div class="fold-row" role="row">
                  <button type="button" class="fold-btn" (click)="contextOverride.set(-1)">
                    ⋯ {{ row.collapsedCount }} unchanged lines (expand all)
                  </button>
                </div>
              } @else {
                <div
                  class="uni-row"
                  role="row"
                  [class.cell-add]="row.kind === 'add'"
                  [class.cell-remove]="row.kind === 'remove'"
                >
                  <span class="line-no">{{ row.oldLineNo ?? '' }}</span>
                  <span class="line-no">{{ row.newLineNo ?? '' }}</span>
                  <span class="line-sign">{{ row.kind === 'add' ? '+' : row.kind === 'remove' ? '-' : ' ' }}</span>
                  <span class="line-text">
                    @if (row.spans) {
                      @for (sp of row.spans; track $index) {
                        <span
                          [class.word-del]="sp.changed && row.kind === 'remove'"
                          [class.word-add]="sp.changed && row.kind === 'add'"
                          >{{ sp.text }}</span
                        >
                      }
                    } @else {
                      {{ row.text }}
                    }
                  </span>
                </div>
              }
            }
          </div>
        }
      </div>
    </section>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .ngx-diff {
        --d-bg: #ffffff;
        --d-surface: #f8fafc;
        --d-border: #e2e8f0;
        --d-ink: #0f172a;
        --d-muted: #64748b;
        --d-gutter: #f1f5f9;
        --d-add-bg: #ecfdf5;
        --d-add-word: #a7f3d0;
        --d-add-ink: #065f46;
        --d-rem-bg: #fef2f2;
        --d-rem-word: #fecaca;
        --d-rem-ink: #991b1b;
        --d-accent: #0d9488;
        border: 1px solid var(--d-border);
        border-radius: 12px;
        background: var(--d-bg);
        color: var(--d-ink);
        overflow: hidden;
        font-size: 12.5px;
      }
      .ngx-diff.dark {
        --d-bg: #0f172a;
        --d-surface: #1e293b;
        --d-border: #334155;
        --d-ink: #f1f5f9;
        --d-muted: #94a3b8;
        --d-gutter: #162032;
        --d-add-bg: rgba(16, 185, 129, 0.14);
        --d-add-word: rgba(16, 185, 129, 0.34);
        --d-add-ink: #6ee7b7;
        --d-rem-bg: rgba(239, 68, 68, 0.14);
        --d-rem-word: rgba(239, 68, 68, 0.36);
        --d-rem-ink: #fca5a5;
        --d-accent: #2dd4bf;
      }
      .diff-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        background: var(--d-surface);
        border-bottom: 1px solid var(--d-border);
      }
      .diff-stats {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 11.5px;
        font-weight: 700;
      }
      .stat {
        padding: 2px 7px;
        border-radius: 999px;
      }
      .stat-add {
        background: var(--d-add-bg);
        color: var(--d-add-ink);
      }
      .stat-rem {
        background: var(--d-rem-bg);
        color: var(--d-rem-ink);
      }
      .stat-mod {
        background: rgba(245, 158, 11, 0.14);
        color: #b45309;
      }
      .ngx-diff.dark .stat-mod {
        color: #fcd34d;
      }
      .stat-identical {
        color: var(--d-muted);
        font-weight: 600;
      }
      .diff-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }
      .seg-group {
        display: inline-flex;
        border: 1px solid var(--d-border);
        border-radius: 7px;
        overflow: hidden;
      }
      .seg-btn,
      .tool-btn,
      .ctx-select {
        height: 28px;
        padding: 0 9px;
        border: 0;
        background: var(--d-bg);
        color: var(--d-ink);
        font: inherit;
        font-size: 11.5px;
        font-weight: 600;
        cursor: pointer;
      }
      .seg-btn + .seg-btn {
        border-left: 1px solid var(--d-border);
      }
      .tool-btn,
      .ctx-select {
        border: 1px solid var(--d-border);
        border-radius: 7px;
      }
      .seg-btn.active,
      .tool-btn.active {
        background: var(--d-accent);
        color: #ffffff;
        border-color: var(--d-accent);
      }
      .ctx-label {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        color: var(--d-muted);
        font-size: 11.5px;
        font-weight: 600;
      }
      .nav-group {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .hunk-pos {
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 11px;
        color: var(--d-muted);
      }
      .diff-alert {
        padding: 8px 12px;
        background: rgba(245, 158, 11, 0.14);
        color: #92400e;
        border-bottom: 1px solid var(--d-border);
        font-size: 12px;
        font-weight: 600;
      }
      .ngx-diff.dark .diff-alert {
        color: #fcd34d;
      }
      .json-summary {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        padding: 7px 12px;
        background: var(--d-surface);
        border-bottom: 1px solid var(--d-border);
        font-size: 11.5px;
      }
      .json-summary-label,
      .json-more {
        color: var(--d-muted);
        font-weight: 600;
      }
      .json-chip {
        padding: 1px 7px;
        border-radius: 5px;
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 11px;
        font-weight: 600;
      }
      .chip-added {
        background: var(--d-add-bg);
        color: var(--d-add-ink);
      }
      .chip-removed {
        background: var(--d-rem-bg);
        color: var(--d-rem-ink);
      }
      .chip-changed {
        background: rgba(59, 130, 246, 0.12);
        color: #1d4ed8;
      }
      .ngx-diff.dark .chip-changed {
        color: #93c5fd;
      }
      .diff-editors {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
        padding: 10px 12px;
        background: var(--d-surface);
        border-bottom: 1px solid var(--d-border);
      }
      .editor-pane {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 11.5px;
        font-weight: 700;
        color: var(--d-muted);
      }
      .editor-pane textarea {
        min-height: 110px;
        resize: vertical;
        padding: 8px;
        border: 1px solid var(--d-border);
        border-radius: 8px;
        background: var(--d-bg);
        color: var(--d-ink);
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 12px;
        line-height: 1.45;
      }
      .diff-scroll {
        overflow: auto;
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 12px;
        line-height: 1.5;
      }
      .split-head {
        position: sticky;
        top: 0;
        z-index: 2;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        background: var(--d-surface);
        border-bottom: 1px solid var(--d-border);
      }
      .pane-title {
        padding: 5px 10px;
        font-family: system-ui, sans-serif;
        font-size: 11.5px;
        font-weight: 700;
        color: var(--d-muted);
      }
      .pane-title + .pane-title {
        border-left: 1px solid var(--d-border);
      }
      .split-row {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        border-bottom: 1px solid transparent;
      }
      .row-active-hunk {
        outline: 2px solid var(--d-accent);
        outline-offset: -2px;
      }
      .split-cell {
        display: grid;
        grid-template-columns: 40px 16px minmax(0, 1fr);
        min-width: 0;
      }
      .cell-right {
        border-left: 1px solid var(--d-border);
      }
      .uni-row {
        display: grid;
        grid-template-columns: 40px 40px 18px minmax(0, 1fr);
        min-width: 0;
      }
      .cell-add {
        background: var(--d-add-bg);
      }
      .cell-remove {
        background: var(--d-rem-bg);
      }
      .cell-empty {
        background: var(--d-gutter);
        opacity: 0.65;
      }
      .line-no {
        padding: 0 6px;
        background: var(--d-gutter);
        color: var(--d-muted);
        text-align: right;
        user-select: none;
        font-size: 11px;
      }
      .line-sign {
        text-align: center;
        color: var(--d-muted);
        user-select: none;
        font-weight: 700;
      }
      .cell-add .line-sign {
        color: var(--d-add-ink);
      }
      .cell-remove .line-sign {
        color: var(--d-rem-ink);
      }
      .line-text {
        padding: 0 8px 0 2px;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .word-add {
        background: var(--d-add-word);
        border-radius: 2px;
      }
      .word-del {
        background: var(--d-rem-word);
        border-radius: 2px;
      }
      .fold-row {
        display: flex;
        justify-content: center;
        background: var(--d-gutter);
        border-block: 1px solid var(--d-border);
      }
      .fold-btn {
        padding: 4px 12px;
        border: 0;
        background: transparent;
        color: var(--d-muted);
        font: inherit;
        font-size: 11px;
        cursor: pointer;
      }
      .fold-btn:hover {
        color: var(--d-ink);
      }
      @media (max-width: 720px) {
        .diff-editors,
        .split-head,
        .split-row {
          grid-template-columns: 1fr;
        }
        .cell-right,
        .pane-title + .pane-title {
          border-left: 0;
          border-top: 1px solid var(--d-border);
        }
      }
    `,
  ],
})
export class DiffViewerComponent {
  readonly original = input<string>('');
  readonly modified = input<string>('');
  readonly oldLabel = input<string>('Original');
  readonly newLabel = input<string>('Modified');
  readonly mode = input<DiffMode>('text');
  readonly layout = input<DiffLayout>('split');
  readonly theme = input<'light' | 'dark'>('light');
  readonly ignoreWhitespace = input<boolean>(false);
  readonly ignoreCase = input<boolean>(false);
  readonly sortJsonKeys = input<boolean>(true);
  readonly contextLines = input<number>(-1);
  readonly showHeader = input<boolean>(true);
  readonly editable = input<boolean>(false);
  readonly height = input<number>(420);

  readonly layoutChange = output<DiffLayout>();
  readonly modeChange = output<DiffMode>();
  readonly originalChange = output<string>();
  readonly modifiedChange = output<string>();

  readonly scrollHost = viewChild<ElementRef<HTMLElement>>('scrollHost');

  readonly layoutOverride = signal<DiffLayout | null>(null);
  readonly modeOverride = signal<DiffMode | null>(null);
  readonly wsOverride = signal<boolean | null>(null);
  readonly caseOverride = signal<boolean | null>(null);
  readonly sortKeysOverride = signal<boolean | null>(null);
  readonly contextOverride = signal<number | null>(null);
  readonly originalOverride = signal<string | null>(null);
  readonly modifiedOverride = signal<string | null>(null);
  readonly editorOpen = signal<boolean>(false);
  readonly copied = signal<boolean>(false);
  readonly activeHunk = signal<number>(0);

  readonly activeLayout = computed<DiffLayout>(() => this.layoutOverride() ?? this.layout());
  readonly activeMode = computed<DiffMode>(() => this.modeOverride() ?? this.mode());
  readonly activeIgnoreWs = computed<boolean>(() => this.wsOverride() ?? this.ignoreWhitespace());
  readonly activeIgnoreCase = computed<boolean>(() => this.caseOverride() ?? this.ignoreCase());
  readonly activeSortKeys = computed<boolean>(() => this.sortKeysOverride() ?? this.sortJsonKeys());
  readonly activeContext = computed<number>(() => this.contextOverride() ?? this.contextLines());
  readonly currentOriginal = computed<string>(() => this.originalOverride() ?? this.original());
  readonly currentModified = computed<string>(() => this.modifiedOverride() ?? this.modified());

  readonly diff = computed<DiffResult>(() =>
    computeDiff(this.currentOriginal(), this.currentModified(), {
      mode: this.activeMode(),
      ignoreWhitespace: this.activeIgnoreWs(),
      ignoreCase: this.activeIgnoreCase(),
      sortJsonKeys: this.activeSortKeys(),
      contextLines: this.activeContext(),
    })
  );

  setLayout(next: DiffLayout): void {
    this.layoutOverride.set(next);
    this.layoutChange.emit(next);
  }

  setMode(next: DiffMode): void {
    this.modeOverride.set(next);
    this.modeChange.emit(next);
  }

  onOriginalInput(val: string): void {
    this.originalOverride.set(val);
    this.originalChange.emit(val);
  }

  onModifiedInput(val: string): void {
    this.modifiedOverride.set(val);
    this.modifiedChange.emit(val);
  }

  isRowInActiveHunk(rowIndex: number): boolean {
    const hunks = this.diff().hunkRowIndices;
    if (!hunks.length) return false;
    return hunks[Math.min(this.activeHunk(), hunks.length - 1)] === rowIndex;
  }

  stepHunk(delta: -1 | 1): void {
    const hunks = this.diff().hunkRowIndices;
    if (!hunks.length) return;
    const next = (this.activeHunk() + delta + hunks.length) % hunks.length;
    this.activeHunk.set(next);
    const targetRow = hunks[next];
    const el = this.scrollHost()?.nativeElement.querySelector(`[data-row="${targetRow}"]`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  getPatch(): string {
    return buildUnifiedPatch(this.diff(), this.oldLabel(), this.newLabel());
  }

  async copyPatch(): Promise<void> {
    const patch = this.getPatch();
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(patch);
      }
      this.copied.set(true);
      if (typeof window !== 'undefined') {
        window.setTimeout(() => this.copied.set(false), 1600);
      }
    } catch {
      this.copied.set(false);
    }
  }

  downloadPatch(): void {
    if (typeof document === 'undefined' || typeof URL === 'undefined') return;
    const blob = new Blob([this.getPatch()], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'changes.patch';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
