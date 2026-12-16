import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { AIArtifact } from '../models';

@Component({
  selector: 'ngx-ai-chat-artifact-pane',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="artifact-pane" [class.dark]="dark()">
      <div class="pane-header">
        <div class="pane-title-group">
          <span class="pane-badge">{{ artifact().language || artifact().type | uppercase }}</span>
          <h4 class="pane-title" [title]="artifact().title">{{ artifact().title }}</h4>
        </div>
        <div class="pane-actions">
          <div class="tab-switch">
            <button type="button" [class.active]="tab() === 'source'" (click)="tab.set('source')">Source</button>
            <button type="button" [class.active]="tab() === 'preview'" (click)="tab.set('preview')">Preview</button>
          </div>
          <button type="button" class="pane-icon-btn" (click)="copyContent()" title="Copy artifact">
            {{ copied() ? '✓ Copied' : 'Copy' }}
          </button>
          <button type="button" class="pane-icon-btn" (click)="downloadArtifact()" title="Download artifact">↓</button>
          <button type="button" class="pane-close-btn" (click)="closePane.emit()" aria-label="Close artifact">✕</button>
        </div>
      </div>

      <div class="pane-body">
        @if (tab() === 'source') {
          <pre class="source-pre"><code>{{ artifact().content }}</code></pre>
        } @else {
          <div class="preview-card">
            @if (artifact().type === 'json') {
              <pre class="preview-json"><code>{{ prettyJson() }}</code></pre>
            } @else {
              <div class="preview-prose">{{ artifact().content }}</div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        height: 100%;
        min-width: 0;
      }
      .artifact-pane {
        display: flex;
        flex-direction: column;
        height: 100%;
        background: #f8fafc;
        border-left: 1px solid #e2e8f0;
        color: #0f172a;
      }
      .artifact-pane.dark {
        background: #0b1120;
        border-left-color: #334155;
        color: #f8fafc;
      }
      .pane-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 10px 14px;
        border-bottom: 1px solid #e2e8f0;
        background: #ffffff;
      }
      .artifact-pane.dark .pane-header {
        background: #0f172a;
        border-bottom-color: #334155;
      }
      .pane-title-group {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }
      .pane-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 6px;
        background: rgba(79, 70, 229, 0.12);
        color: #4f46e5;
        flex-shrink: 0;
      }
      .artifact-pane.dark .pane-badge {
        background: rgba(99, 102, 241, 0.22);
        color: #a5b4fc;
      }
      .pane-title {
        margin: 0;
        font-size: 13px;
        font-weight: 700;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .pane-actions {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-shrink: 0;
      }
      .tab-switch {
        display: inline-flex;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        overflow: hidden;
      }
      .artifact-pane.dark .tab-switch {
        border-color: #334155;
      }
      .tab-switch button {
        border: none;
        background: transparent;
        padding: 4px 8px;
        font-size: 11px;
        font-weight: 600;
        color: inherit;
        cursor: pointer;
      }
      .tab-switch button.active {
        background: #4f46e5;
        color: #ffffff;
      }
      .pane-icon-btn,
      .pane-close-btn {
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #334155;
        border-radius: 6px;
        padding: 4px 8px;
        font-size: 11px;
        font-weight: 600;
        cursor: pointer;
      }
      .artifact-pane.dark .pane-icon-btn,
      .artifact-pane.dark .pane-close-btn {
        background: #1e293b;
        border-color: #334155;
        color: #e2e8f0;
      }
      .pane-body {
        flex: 1;
        overflow: auto;
        padding: 14px;
      }
      .source-pre,
      .preview-json {
        margin: 0;
        padding: 14px;
        border-radius: 10px;
        background: #0f172a;
        color: #e2e8f0;
        font-family: 'Fira Code', Consolas, monospace;
        font-size: 12px;
        line-height: 1.55;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .preview-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 10px;
        padding: 14px;
      }
      .artifact-pane.dark .preview-card {
        background: #1e293b;
        border-color: #334155;
      }
      .preview-prose {
        font-size: 13px;
        line-height: 1.6;
        white-space: pre-wrap;
      }
    `,
  ],
})
export class AIChatArtifactPaneComponent {
  artifact = input.required<AIArtifact>();
  dark = input(false);
  closePane = output<void>();

  tab = signal<'source' | 'preview'>('source');
  copied = signal(false);

  prettyJson = computed(() => {
    try {
      return JSON.stringify(JSON.parse(this.artifact().content), null, 2);
    } catch {
      return this.artifact().content;
    }
  });

  copyContent(): void {
    navigator.clipboard?.writeText(this.artifact().content).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    });
  }

  downloadArtifact(): void {
    const art = this.artifact();
    const ext = art.language || (art.type === 'json' ? 'json' : art.type === 'markdown' ? 'md' : 'txt');
    const filename = `${art.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${ext}`;
    const blob = new Blob([art.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
