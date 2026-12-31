import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PdfViewerComponent } from './pdf-viewer.component';
import {
  type PdfDocumentPage,
  highlightTextParts,
  inspectPdfBytes,
  sanitizePdfResourceUrl,
  searchDocumentPages,
} from './pdf-viewer.util';

const SAMPLE_PAGES: PdfDocumentPage[] = [
  {
    pageNumber: 1,
    heading: 'Master Service Agreement',
    paragraphs: [
      'This Agreement governs enterprise licensing for Angular components.',
      'Customer receives quarterly releases and priority support.',
    ],
  },
  {
    pageNumber: 2,
    heading: 'Payment & Renewal Terms',
    paragraphs: ['Invoices are payable net 30 days. Renewal requires written notice.'],
  },
];

describe('PdfViewerComponent & utilities', () => {
  it('inspects PDF header metadata from bytes', () => {
    const sample = new TextEncoder().encode(
      '%PDF-1.7\n1 0 obj << /Title (Contract) >>\n2 0 obj << /Type /Page >>\n3 0 obj << /Type /Page >>'
    );
    const meta = inspectPdfBytes(sample, 'fallback.pdf');
    expect(meta.version).toBe('1.7');
    expect(meta.pageCount).toBe(2);
    expect(meta.title).toBe('Contract');
  });

  it('searches document pages and splits highlight parts safely', () => {
    const matches = searchDocumentPages(SAMPLE_PAGES, 'renewal');
    expect(matches.length).toBe(2);
    expect(matches[0].pageNumber).toBe(2);

    const parts = highlightTextParts('Net 30 days renewal', '30');
    expect(parts).toEqual([
      { text: 'Net ', hit: false },
      { text: '30', hit: true },
      { text: ' days renewal', hit: false },
    ]);
  });

  it('handles page navigation, zoom, rotate, search jump, and annotation undo/clear', async () => {
    await TestBed.configureTestingModule({
      imports: [PdfViewerComponent],
    }).compileComponents();

    const fixture: ComponentFixture<PdfViewerComponent> = TestBed.createComponent(PdfViewerComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('pages', SAMPLE_PAGES);
    fixture.detectChanges();

    expect(component.totalPages()).toBe(2);
    component.goToPage(2);
    expect(component.currentPage()).toBe(2);

    component.setZoom(150);
    expect(component.zoom()).toBe(150);
    component.rotate(90);
    expect(component.rotation()).toBe(90);

    component.onSearchInput('quarterly');
    expect(component.currentPage()).toBe(1);
    expect(component.searchMatches().length).toBe(1);

    component.activeTool.set('highlight');
    component.annotations.set([
      {
        id: 'h1',
        page: 1,
        type: 'highlight',
        x: 10,
        y: 20,
        width: 30,
        height: 5,
        color: '#fde047',
        createdAt: new Date().toISOString(),
      },
    ]);
    expect(component.countAnnotationsOnPage(1)).toBe(1);
    component.clearPageAnnotations();
    expect(component.countAnnotationsOnPage(1)).toBe(0);
    component.undoAnnotation();
    expect(component.countAnnotationsOnPage(1)).toBe(1);
  });

  it('validates PDF resource URLs and blocks unsafe schemes', () => {
    expect(sanitizePdfResourceUrl('https://example.com/report.pdf')).toBe('https://example.com/report.pdf');
    expect(sanitizePdfResourceUrl('blob:https://example.com/1234')).toBe('blob:https://example.com/1234');
    expect(sanitizePdfResourceUrl('data:application/pdf;base64,JVBERi0x')).toBe('data:application/pdf;base64,JVBERi0x');
    expect(sanitizePdfResourceUrl('/assets/sample.pdf')).toBe('/assets/sample.pdf');
    expect(sanitizePdfResourceUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizePdfResourceUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizePdfResourceUrl('//evil.example/file.pdf')).toBeNull();
    expect(sanitizePdfResourceUrl('  ')).toBeNull();
  });
});
