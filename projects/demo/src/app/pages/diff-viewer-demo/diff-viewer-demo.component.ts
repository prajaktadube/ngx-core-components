import { Component, computed, inject, signal } from '@angular/core';
import { DiffViewerComponent, type DiffLayout, type DiffMode } from 'ngx-core-components/views';
import { DemoThemeService } from '../../core/demo-theme.service';
import {
  DemoPlaygroundComponent,
  type PlaygroundChangeEvent,
  type PlaygroundControl,
} from '../../shared/demo-playground.component';

const SAMPLE_OLD_JSON = JSON.stringify(
  {
    service: 'billing-api',
    version: '1.4.0',
    timeoutMs: 5000,
    retries: 2,
    limits: { rpm: 600, burst: 60 },
    features: { invoices: true, taxAuto: false },
  },
  null,
  2
);

const SAMPLE_NEW_JSON = JSON.stringify(
  {
    features: { taxAuto: true, invoices: true, usageMeters: true },
    limits: { burst: 120, rpm: 600 },
    retries: 3,
    service: 'billing-api',
    timeoutMs: 10000,
    version: '2.0.0',
  },
  null,
  2
);

const SAMPLE_OLD_TEXT = `export interface RetryPolicy {
  maxAttempts: number;
  backoffMs: number;
  jitter: boolean;
}

export const DEFAULT_POLICY: RetryPolicy = {
  maxAttempts: 3,
  backoffMs: 250,
  jitter: false,
};

export function shouldRetry(status: number): boolean {
  return status === 429 || status >= 500;
}`;

const SAMPLE_NEW_TEXT = `export interface RetryPolicy {
  maxAttempts: number;
  backoffMs: number;
  maxBackoffMs: number;
  jitter: boolean;
}

export const DEFAULT_POLICY: RetryPolicy = {
  maxAttempts: 5,
  backoffMs: 300,
  maxBackoffMs: 5000,
  jitter: true,
};

export function shouldRetry(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}`;

@Component({
  selector: 'app-diff-viewer-demo',
  standalone: true,
  imports: [DiffViewerComponent, DemoPlaygroundComponent],
  template: `
    <div class="demo-page">
      <div class="page-header">
        <div class="page-header-text">
          <h1>Diff Viewer</h1>
          <p>
            Zero-dependency side-by-side &amp; unified <strong>Text / JSON Diff Viewer</strong> with LCS line diff,
            word-level highlights, recursive JSON key sorting, changed-path chips, context folding, hunk navigation, and
            <code>.patch</code> export.
          </p>
        </div>
        <div class="header-badges">
          <span class="badge badge-green">Zero Deps</span>
          <span class="badge badge-blue">Split &amp; Unified</span>
          <span class="badge badge-purple">JSON Path Diff</span>
        </div>
      </div>

      <div class="tab-nav">
        @for (tab of tabs; track tab) {
          <button type="button" class="tab-btn" [class.active]="activeTab() === tab" (click)="activeTab.set(tab)">
            {{ tab }}
          </button>
        }
      </div>

      @if (activeTab() === 'Demo') {
        <div class="tab-content">
          <app-demo-playground
            title="Diff Viewer Playground — live snippet updates as you tweak options"
            [controls]="playgroundControls()"
            [code]="liveSnippet()"
            [dark]="theme() === 'dark'"
            [controlChange]="onPlaygroundChange"
          />

          <ngx-diff-viewer
            [original]="mode() === 'json' ? oldJson : oldText"
            [modified]="mode() === 'json' ? newJson : newText"
            [oldLabel]="mode() === 'json' ? 'billing-v1.json' : 'retry-v1.ts'"
            [newLabel]="mode() === 'json' ? 'billing-v2.json' : 'retry-v2.ts'"
            [mode]="mode()"
            [layout]="layout()"
            [theme]="theme()"
            [ignoreWhitespace]="ignoreWhitespace()"
            [ignoreCase]="ignoreCase()"
            [sortJsonKeys]="sortJsonKeys()"
            [contextLines]="contextLines()"
            [editable]="editable()"
            [height]="height()"
            (layoutChange)="layout.set($event)"
            (modeChange)="mode.set($event)"
          />
        </div>
      }

      @if (activeTab() === 'How to Use') {
        <div class="tab-content">
          <div class="section-label">Live Generated Snippet</div>
          <pre class="code-block">{{ liveSnippet() }}</pre>
        </div>
      }

      @if (activeTab() === 'API Reference') {
        <div class="tab-content">
          <div class="api-table-wrap">
            <table class="api-table">
              <thead>
                <tr>
                  <th>Input / Output</th>
                  <th>Type</th>
                  <th>Default</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                @for (row of apiRows; track row.name) {
                  <tr>
                    <td>
                      <code>{{ row.name }}</code>
                    </td>
                    <td>
                      <code>{{ row.type }}</code>
                    </td>
                    <td>
                      <code>{{ row.default }}</code>
                    </td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .demo-page {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding-bottom: 24px;
      }
      .page-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        padding: 14px 0;
        border-bottom: 1px solid #e9ecef;
      }
      .page-header-text {
        flex: 1;
        min-width: 280px;
      }
      .page-header-text h1 {
        margin: 0 0 6px;
        font-size: 24px;
        font-weight: 800;
        color: #1a1a2e;
      }
      .page-header-text p {
        margin: 0;
        font-size: 13px;
        color: #6c757d;
        line-height: 1.6;
        max-width: 760px;
      }
      .header-badges {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .tab-nav {
        display: flex;
        gap: 4px;
        border-bottom: 2px solid #e9ecef;
      }
      .tab-btn {
        padding: 9px 18px;
        border: 0;
        background: transparent;
        color: #6c757d;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        border-bottom: 2px solid transparent;
        margin-bottom: -2px;
      }
      .tab-btn.active {
        color: var(--primary-color, #0d9488);
        border-bottom-color: var(--primary-color, #0d9488);
      }
      .tab-content {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .section-label {
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        color: #64748b;
      }
      .code-block {
        margin: 0;
        padding: 16px;
        border-radius: 10px;
        background: #0b1220;
        color: #e2e8f0;
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 12.5px;
        line-height: 1.55;
        overflow: auto;
      }
      .api-table-wrap {
        overflow-x: auto;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
      }
      .api-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .api-table th,
      .api-table td {
        padding: 10px 12px;
        border-bottom: 1px solid #f1f3f5;
        text-align: left;
      }
      .api-table td:first-child code {
        color: var(--primary-color, #0d9488);
        font-weight: 600;
      }
      .api-table td:nth-child(2) code {
        color: #7c3aed;
      }
      :host-context(body.dark-theme) {
        .page-header {
          border-bottom-color: #23324a;
        }
        .page-header-text h1 {
          color: #f1f5f9;
        }
        .page-header-text p,
        .tab-btn,
        .section-label {
          color: #94a3b8;
        }
        .tab-nav {
          border-bottom-color: #23324a;
        }
        .tab-btn.active {
          color: var(--primary-color, #14b8a6);
          border-bottom-color: var(--primary-color, #14b8a6);
        }
        .api-table-wrap,
        .api-table th,
        .api-table td {
          border-color: #23324a;
          color: #e2e8f0;
        }
        .api-table th {
          background: #131f33;
        }
        .api-table td:nth-child(2) code {
          color: #c4b5fd;
        }
      }
    `,
  ],
})
export class DiffViewerDemoComponent {
  readonly tabs = ['Demo', 'How to Use', 'API Reference'];
  readonly activeTab = signal('Demo');

  readonly oldJson = SAMPLE_OLD_JSON;
  readonly newJson = SAMPLE_NEW_JSON;
  readonly oldText = SAMPLE_OLD_TEXT;
  readonly newText = SAMPLE_NEW_TEXT;

  private readonly demoTheme = inject(DemoThemeService);
  readonly mode = signal<DiffMode>('json');
  readonly layout = signal<DiffLayout>('split');
  readonly themeOverride = signal<'light' | 'dark' | null>(null);
  readonly theme = computed<'light' | 'dark'>(
    () => this.themeOverride() ?? (this.demoTheme.isDark() ? 'dark' : 'light')
  );
  readonly ignoreWhitespace = signal(false);
  readonly ignoreCase = signal(false);
  readonly sortJsonKeys = signal(true);
  readonly contextLines = signal(-1);
  readonly editable = signal(true);
  readonly height = signal(420);

  readonly playgroundControls = computed<PlaygroundControl[]>(() => [
    {
      kind: 'select',
      key: 'mode',
      label: 'Mode',
      value: this.mode(),
      options: [
        { label: 'JSON', value: 'json' },
        { label: 'Text', value: 'text' },
      ],
    },
    {
      kind: 'select',
      key: 'layout',
      label: 'Layout',
      value: this.layout(),
      options: [
        { label: 'Split', value: 'split' },
        { label: 'Unified', value: 'unified' },
      ],
    },
    {
      kind: 'select',
      key: 'theme',
      label: 'Theme',
      value: this.theme(),
      options: [
        { label: 'Light', value: 'light' },
        { label: 'Dark', value: 'dark' },
      ],
    },
    {
      kind: 'select',
      key: 'contextLines',
      label: 'Context',
      value: String(this.contextLines()),
      options: [
        { label: 'All lines', value: '-1' },
        { label: '0 lines', value: '0' },
        { label: '2 lines', value: '2' },
        { label: '3 lines', value: '3' },
      ],
    },
    { kind: 'range', key: 'height', label: 'Height', value: this.height(), min: 260, max: 640, step: 20, unit: 'px' },
    { kind: 'toggle', key: 'sortJsonKeys', label: 'Sort Keys', value: this.sortJsonKeys() },
    { kind: 'toggle', key: 'ignoreWhitespace', label: 'Ignore WS', value: this.ignoreWhitespace() },
    { kind: 'toggle', key: 'ignoreCase', label: 'Ignore Case', value: this.ignoreCase() },
    { kind: 'toggle', key: 'editable', label: 'Editable', value: this.editable() },
  ]);

  readonly onPlaygroundChange = (ev: PlaygroundChangeEvent): void => {
    switch (ev.key) {
      case 'mode':
        this.mode.set(ev.value as DiffMode);
        break;
      case 'layout':
        this.layout.set(ev.value as DiffLayout);
        break;
      case 'theme':
        this.themeOverride.set(ev.value as 'light' | 'dark');
        break;
      case 'contextLines':
        this.contextLines.set(Number(ev.value));
        break;
      case 'height':
        this.height.set(Number(ev.value));
        break;
      case 'sortJsonKeys':
        this.sortJsonKeys.set(Boolean(ev.value));
        break;
      case 'ignoreWhitespace':
        this.ignoreWhitespace.set(Boolean(ev.value));
        break;
      case 'ignoreCase':
        this.ignoreCase.set(Boolean(ev.value));
        break;
      case 'editable':
        this.editable.set(Boolean(ev.value));
        break;
    }
  };

  readonly liveSnippet = computed(() => {
    const attrs: string[] = [
      `  [original]="oldContent"`,
      `  [modified]="newContent"`,
      `  mode="${this.mode()}"`,
      `  layout="${this.layout()}"`,
    ];
    if (this.theme() !== 'light') attrs.push(`  theme="${this.theme()}"`);
    if (this.contextLines() !== -1) attrs.push(`  [contextLines]="${this.contextLines()}"`);
    if (!this.sortJsonKeys()) attrs.push(`  [sortJsonKeys]="false"`);
    if (this.ignoreWhitespace()) attrs.push(`  [ignoreWhitespace]="true"`);
    if (this.ignoreCase()) attrs.push(`  [ignoreCase]="true"`);
    if (this.editable()) attrs.push(`  [editable]="true"`);
    if (this.height() !== 420) attrs.push(`  [height]="${this.height()}"`);
    return `import { DiffViewerComponent } from 'ngx-core-components/views';\n\n<ngx-diff-viewer\n${attrs.join('\n')}\n/>`;
  });

  readonly apiRows = [
    { name: 'original', type: 'string', default: "''", description: 'Baseline text or JSON document.' },
    { name: 'modified', type: 'string', default: "''", description: 'Updated text or JSON document.' },
    { name: 'mode', type: "'text' | 'json'", default: "'text'", description: 'Plain text or canonical JSON diff.' },
    {
      name: 'layout',
      type: "'split' | 'unified'",
      default: "'split'",
      description: 'Side-by-side or unified patch view.',
    },
    { name: 'theme', type: "'light' | 'dark'", default: "'light'", description: 'Color theme scheme.' },
    { name: 'sortJsonKeys', type: 'boolean', default: 'true', description: 'Recursively sort JSON keys before diff.' },
    {
      name: 'ignoreWhitespace',
      type: 'boolean',
      default: 'false',
      description: 'Normalize whitespace when comparing.',
    },
    { name: 'ignoreCase', type: 'boolean', default: 'false', description: 'Case-insensitive line/word comparison.' },
    { name: 'contextLines', type: 'number', default: '-1', description: 'Fold unchanged lines (-1 shows all).' },
    { name: 'editable', type: 'boolean', default: 'false', description: 'Allow live editing of both inputs.' },
    { name: 'height', type: 'number', default: '420', description: 'Max scroll height in pixels.' },
    { name: 'layoutChange', type: 'output<DiffLayout>', default: '—', description: 'Emitted when layout switches.' },
    {
      name: 'modeChange',
      type: 'output<DiffMode>',
      default: '—',
      description: 'Emitted when comparison mode switches.',
    },
  ];
}
