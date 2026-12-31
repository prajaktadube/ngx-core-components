import { Component, computed, signal } from '@angular/core';
import { PdfViewerComponent, type PdfDocumentPage } from 'ngx-core-components/views';
import {
  DemoPlaygroundComponent,
  type PlaygroundChangeEvent,
  type PlaygroundControl,
} from '../../shared/demo-playground.component';

@Component({
  selector: 'app-pdf-viewer-demo',
  standalone: true,
  imports: [PdfViewerComponent, DemoPlaygroundComponent],
  template: `
    <div class="demo-page">
      <div class="page-header">
        <div class="page-header-text">
          <h1>PDF Viewer</h1>
          <p>
            Zero-dependency PDF &amp; document viewer with local PDF upload (full-height native browser preview + byte
            header metadata inspection), zoom, rotate, full-text search with match navigation, interactive annotations
            (highlight, note, text callout, freehand draw), thumbnail strip, isolated print, and JSON export.
          </p>
        </div>
        <div class="header-badges">
          <span class="badge badge-green">Zero Deps</span>
          <span class="badge badge-blue">Annotations</span>
          <span class="badge badge-purple">Search &amp; Print</span>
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
            title="PDF Viewer Playground — live options & copyable snippet"
            [controls]="playgroundControls()"
            [code]="usageCode()"
            [controlChange]="onPlaygroundChange"
          />
          <ngx-pdf-viewer
            title="Architecture Review.pdf"
            [pages]="samplePages"
            [height]="viewerHeight()"
            [allowAnnotations]="allowAnnotations()"
          />
        </div>
      }

      @if (activeTab() === 'How to Use') {
        <div class="tab-content">
          <div class="section-label">Live Generated Usage</div>
          <pre class="code-block">{{ usageCode() }}</pre>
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
        padding: 14px 0 14px;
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
        letter-spacing: -0.3px;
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
        flex-shrink: 0;
        flex-wrap: wrap;
        align-items: center;
      }
      .tab-nav {
        display: flex;
        gap: 4px;
        border-bottom: 2px solid #e9ecef;
      }
      .tab-btn {
        padding: 8px 18px;
        background: none;
        border: none;
        font-size: 13px;
        font-weight: 500;
        color: #6c757d;
        cursor: pointer;
        border-bottom: 2px solid transparent;
        margin-bottom: -2px;
        font-family: inherit;
        transition:
          color 0.12s,
          border-color 0.12s;
      }
      .tab-btn:hover {
        color: #1a1a2e;
      }
      .tab-btn.active {
        color: var(--primary-color, #0d9488);
        border-bottom-color: var(--primary-color, #0d9488);
        font-weight: 600;
      }
      .tab-content {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .section-label {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.8px;
        color: #6c757d;
        border-bottom: 1px solid #f1f3f5;
        padding-bottom: 6px;
      }
      .code-block {
        background: #1e1e1e;
        color: #d4d4d4;
        padding: 18px 20px;
        border-radius: 8px;
        font-size: 12px;
        line-height: 1.55;
        font-family: 'Cascadia Code', Consolas, monospace;
        overflow-x: auto;
        white-space: pre;
        margin: 0;
      }
      .api-table-wrap {
        overflow-x: auto;
        border: 1px solid #e9ecef;
        border-radius: 8px;
        background: #fff;
      }
      .api-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .api-table thead tr {
        background: #f8f9fa;
      }
      .api-table th {
        padding: 10px 14px;
        text-align: left;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        color: #6c757d;
        border-bottom: 1px solid #e9ecef;
        white-space: nowrap;
      }
      .api-table td {
        padding: 10px 14px;
        border-bottom: 1px solid #f1f3f5;
        color: #495057;
        vertical-align: top;
      }
      .api-table tbody tr:last-child td {
        border-bottom: none;
      }
      .api-table tbody tr:hover td {
        background: #f8f9fa;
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
          color: #2dd4bf;
          border-bottom-color: #2dd4bf;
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
      }
    `,
  ],
})
export class PdfViewerDemoComponent {
  activeTab = signal('Demo');
  tabs = ['Demo', 'How to Use', 'API Reference'];

  readonly viewerHeight = signal(560);
  readonly allowAnnotations = signal(true);

  readonly playgroundControls = computed<PlaygroundControl[]>(() => [
    {
      kind: 'range',
      key: 'height',
      label: 'Height',
      value: this.viewerHeight(),
      min: 360,
      max: 760,
      step: 20,
      unit: 'px',
    },
    { kind: 'toggle', key: 'allowAnnotations', label: 'Allow Annotations', value: this.allowAnnotations() },
  ]);

  readonly onPlaygroundChange = (ev: PlaygroundChangeEvent): void => {
    if (ev.key === 'height') this.viewerHeight.set(Number(ev.value));
    if (ev.key === 'allowAnnotations') this.allowAnnotations.set(Boolean(ev.value));
  };

  readonly usageCode = computed(
    () => `import { PdfViewerComponent, type PdfDocumentPage } from 'ngx-core-components/views';

@Component({
  standalone: true,
  imports: [PdfViewerComponent],
  template: \`
    <ngx-pdf-viewer
      title="Contract.pdf"
      [pages]="pages"
      [height]="${this.viewerHeight()}"
      [allowAnnotations]="${this.allowAnnotations()}"
      (annotationsChange)="saveAnnotations($event)"
    />
  \`,
})
export class ContractViewerComponent {
  pages: PdfDocumentPage[] = [
    {
      pageNumber: 1,
      heading: 'Service Agreement',
      paragraphs: ['Click Open PDF to preview any local .pdf file natively.'],
    },
  ];
}`
  );

  apiRows = [
    { name: 'title', type: 'string', default: "'Document.pdf'", description: 'Fallback document title.' },
    { name: 'src', type: 'string | null', default: 'null', description: 'Optional PDF URL for native preview.' },
    {
      name: 'pages',
      type: 'PdfDocumentPage[]',
      default: '[]',
      description: 'Structured pages for search & annotations.',
    },
    { name: 'height', type: 'number', default: '540', description: 'Viewer body height in pixels.' },
    { name: 'allowAnnotations', type: 'boolean', default: 'true', description: 'Show/hide annotation toolbar.' },
    { name: 'pageChange', type: 'output<number>', default: '—', description: 'Emitted when the active page changes.' },
    {
      name: 'annotationsChange',
      type: 'output<PdfAnnotation[]>',
      default: '—',
      description: 'Emitted after adding, removing, or clearing annotations.',
    },
  ];

  samplePages: PdfDocumentPage[] = [
    {
      pageNumber: 1,
      title: 'Architecture Review.pdf',
      heading: '1. Executive Summary',
      paragraphs: [
        'ngx-core-components delivers 200+ standalone, signal-based Angular 19–21 components with zero runtime dependencies beyond tslib.',
        'The v0.5+ enterprise suite covers DataGrid, PivotGrid, TreeList, Spreadsheet, Enterprise Gantt Studio, Form Builder, Rich Text Editor, Dashboard Layout, and PDF Viewer.',
        'Use the search bar above to find terms like "security" or "bundle", or pick Highlight / Note / Draw from the annotation toolbar to mark up this page.',
      ],
      meta: 'Confidential — Internal Architecture Board · Page 1',
    },
    {
      pageNumber: 2,
      title: 'Architecture Review.pdf',
      heading: '2. Security & Bundle Performance',
      paragraphs: [
        'The demo initial bundle stays under 500 kB by isolating optional locale presets into ngx-core-components/i18n/locales.',
        'All HTML exports and isolated print frames escape untrusted strings before rendering, preventing XSS and markup injection.',
        'Local PDFs uploaded via "Open PDF" inspect PDF version and page counts directly from Uint8Array bytes without downloading pdf.js.',
      ],
      meta: 'Reviewed Dec 2026 · Security Pass',
    },
    {
      pageNumber: 3,
      title: 'Architecture Review.pdf',
      heading: '3. Next Milestones',
      paragraphs: [
        'Upcoming roadmap items include virtualized server-side TreeList lazy loading, downloadable vector PDF reports for DataGrid/Gantt, and expanded Playwright visual regression baselines.',
        'Click "Export JSON" to download your annotations or "Print" to launch an isolated print preview containing only document pages.',
      ],
      meta: 'End of Document · v1.0 Planning',
    },
  ];
}
