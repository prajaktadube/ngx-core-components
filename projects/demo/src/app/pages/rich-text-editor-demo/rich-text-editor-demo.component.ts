import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import {
  RichTextEditorComponent,
  type RichTextAiActionEvent,
  type RichTextDocNode,
  htmlToDocJson,
  htmlToMarkdown,
} from 'ngx-core-components';

@Component({
  selector: 'app-rich-text-editor-demo',
  standalone: true,
  imports: [CommonModule, RichTextEditorComponent],
  template: `
    <div class="demo-page" [class.dark]="theme() === 'dark'">
      <div class="page-header">
        <div>
          <h1>Rich Text Editor</h1>
          <p>
            Zero-dependency WYSIWYG editor with formatting toolbar, <code>/</code> slash commands,
            <code>&#64;mentions</code>, editable tables, drag/paste images, XSS-safe HTML/Markdown/JSON output, and an
            AI writing assistant hook.
          </p>
        </div>
        <button type="button" class="theme-btn" (click)="theme.set(theme() === 'light' ? 'dark' : 'light')">
          {{ theme() === 'light' ? '🌙 Dark Mode' : '☀️ Light Mode' }}
        </button>
      </div>

      <div class="tab-nav">
        @for (tab of tabs; track tab) {
          <button type="button" class="tab-btn" [class.active]="activeTab() === tab" (click)="activeTab.set(tab)">
            {{ tab }}
          </button>
        }
      </div>

      @if (activeTab() === 'Demo') {
        <div class="demo-card">
          <ngx-rich-text-editor
            [value]="content()"
            [theme]="theme()"
            [minHeight]="280"
            [aiHandler]="demoAiHandler"
            (valueChange)="onHtmlChange($event)"
            (markdownChange)="markdownOutput.set($event)"
            (jsonChange)="jsonOutput.set($event)"
            (aiAction)="lastAiAction.set($event.command)"
          />
          @if (lastAiAction()) {
            <p class="ai-status">
              Last AI action triggered: <strong>{{ lastAiAction() }}</strong>
            </p>
          }
        </div>

        <div class="output-grid">
          <div class="output-card">
            <h3>Markdown Output</h3>
            <pre>{{ markdownOutput() }}</pre>
          </div>
          <div class="output-card">
            <h3>Structured JSON Output</h3>
            <pre>{{ jsonString() }}</pre>
          </div>
        </div>
      }

      @if (activeTab() === 'How to Use') {
        <div class="demo-card">
          <h3>Basic Usage</h3>
          <pre class="code-block">{{ usageSnippet }}</pre>
        </div>
      }

      @if (activeTab() === 'API Reference') {
        <div class="demo-card">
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
                  <td>{{ row.desc }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .demo-page {
        max-width: 1120px;
        margin: 0 auto;
        padding: 24px;
        color: var(--text-primary, #0f172a);
      }
      .page-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 18px;
      }
      .page-header h1 {
        margin: 0 0 6px;
        font-size: 28px;
      }
      .page-header p {
        margin: 0;
        color: var(--text-secondary, #475569);
        max-width: 720px;
      }
      .theme-btn {
        padding: 8px 14px;
        border-radius: 9px;
        border: 1px solid var(--border-color, #cbd5e1);
        background: var(--bg-primary, #fff);
        color: inherit;
        font-weight: 600;
        cursor: pointer;
      }
      .tab-nav {
        display: flex;
        gap: 8px;
        margin-bottom: 16px;
        border-bottom: 1px solid var(--border-color, #e2e8f0);
      }
      .tab-btn {
        padding: 10px 16px;
        border: none;
        background: transparent;
        color: var(--text-secondary, #64748b);
        font-weight: 600;
        cursor: pointer;
        border-bottom: 2px solid transparent;
      }
      .tab-btn.active {
        color: #4f46e5;
        border-bottom-color: #4f46e5;
      }
      .demo-card,
      .output-card {
        background: var(--bg-primary, #fff);
        border: 1px solid var(--border-color, #e2e8f0);
        border-radius: 12px;
        padding: 16px;
      }
      .output-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 16px;
        margin-top: 16px;
      }
      .output-card h3 {
        margin: 0 0 8px;
        font-size: 13px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: var(--text-secondary, #64748b);
      }
      .output-card pre,
      .code-block {
        margin: 0;
        padding: 12px;
        border-radius: 8px;
        background: #0f172a;
        color: #e2e8f0;
        font-size: 12px;
        overflow-x: auto;
        max-height: 280px;
      }
      .ai-status {
        margin: 10px 0 0;
        font-size: 12px;
        color: #4f46e5;
      }
      .api-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .api-table th,
      .api-table td {
        text-align: left;
        padding: 10px;
        border-bottom: 1px solid var(--border-color, #e2e8f0);
      }
    `,
  ],
})
export class RichTextEditorDemoComponent {
  readonly tabs = ['Demo', 'How to Use', 'API Reference'];
  readonly activeTab = signal('Demo');
  readonly theme = signal<'light' | 'dark'>('light');
  readonly lastAiAction = signal<string | null>(null);

  readonly initialHtml =
    '<h2>Release Notes</h2><p>Welcome to <strong>ngx-rich-text-editor</strong>! Try typing <code>/</code> for slash commands, <code>@</code> to mention a teammate, or click <strong>✨ AI</strong>.</p><table><thead><tr><th>Area</th><th>Status</th></tr></thead><tbody><tr><td>Tables (+R/-R/+C/-C)</td><td>Ready</td></tr><tr><td>AI Writing Hook</td><td>Ready</td></tr></tbody></table>';

  readonly content = signal(this.initialHtml);
  readonly markdownOutput = signal(htmlToMarkdown(this.initialHtml));
  readonly jsonOutput = signal<RichTextDocNode>(htmlToDocJson(this.initialHtml));

  jsonString(): string {
    return JSON.stringify(this.jsonOutput(), null, 2);
  }

  onHtmlChange(html: string): void {
    this.content.set(html);
  }

  demoAiHandler = async (req: RichTextAiActionEvent): Promise<string> => {
    const src = req.selectedText || req.fullText || 'Sample text';
    switch (req.command) {
      case 'summarize':
        return `<p><strong>Summary:</strong> ${src.slice(0, 90)}${src.length > 90 ? '…' : ''}</p>`;
      case 'professional':
        return `<p>${src} — refined for executive clarity.</p>`;
      default:
        return `<p>${src} <em>(polished via AI hook)</em></p>`;
    }
  };

  readonly usageSnippet = `import { RichTextEditorComponent } from 'ngx-core-components/inputs';

<ngx-rich-text-editor
  [value]="html()"
  [theme]="'light'"
  [mentions]="team"
  [aiHandler]="handleAiCommand"
  (valueChange)="html.set($event)"
  (markdownChange)="md.set($event)"
  (jsonChange)="doc.set($event)"
/>`;

  readonly apiRows = [
    { name: 'value', type: 'string', default: "''", desc: 'Initial or controlled sanitized HTML content.' },
    { name: 'theme', type: "'light' | 'dark'", default: "'light'", desc: 'Color theme variant.' },
    { name: 'minHeight', type: 'number', default: '220', desc: 'Minimum editor surface height in pixels.' },
    { name: 'mentions', type: 'RichTextMention[]', default: '[...]', desc: 'Candidates shown in the @mention menu.' },
    { name: 'enableAiAssistant', type: 'boolean', default: 'true', desc: 'Shows the ✨ AI command menu.' },
    { name: 'aiHandler', type: '(req) => Promise<string>', default: 'null', desc: 'Async AI rewrite/summarize hook.' },
    {
      name: 'imageUploadHandler',
      type: '(file) => Promise<string>',
      default: 'null',
      desc: 'Custom image upload callback.',
    },
    { name: '(valueChange)', type: 'string', default: '—', desc: 'Emits sanitized HTML on edit.' },
    { name: '(markdownChange)', type: 'string', default: '—', desc: 'Emits converted Markdown on edit.' },
    { name: '(jsonChange)', type: 'RichTextDocNode', default: '—', desc: 'Emits structured JSON document tree.' },
    { name: '(aiAction)', type: 'RichTextAiActionEvent', default: '—', desc: 'Emits when an AI command is chosen.' },
    {
      name: 'modifyTable(action)',
      type: 'void',
      default: '—',
      desc: "Adds/removes table rows or columns ('add-row' | 'remove-row' | 'add-col' | 'remove-col').",
    },
  ];
}
