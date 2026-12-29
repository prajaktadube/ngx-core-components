import { Component } from '@angular/core';
import { PdfViewerComponent, type PdfDocumentPage } from 'ngx-core-components/views';

@Component({
  selector: 'app-pdf-viewer-demo',
  standalone: true,
  imports: [PdfViewerComponent],
  template: `
    <div class="demo-page">
      <div class="page-header">
        <div class="page-header-text">
          <h1>PDF Viewer</h1>
          <p>
            Zero-dependency PDF &amp; document viewer with local PDF upload (native browser preview + header metadata
            inspection), zoom, rotate, full-text search with match navigation, interactive annotations (highlight, note,
            text callout, freehand draw), thumbnail strip, isolated print, and JSON export.
          </p>
        </div>
        <div class="header-badges">
          <span class="badge badge-green">Zero Deps</span>
          <span class="badge badge-blue">Annotations</span>
          <span class="badge badge-purple">Search &amp; Print</span>
        </div>
      </div>

      <ngx-pdf-viewer title="Architecture Review.pdf" [pages]="samplePages" [height]="560" />
    </div>
  `,
})
export class PdfViewerDemoComponent {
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
