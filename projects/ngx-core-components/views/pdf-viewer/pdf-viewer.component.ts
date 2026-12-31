import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import {
  type PdfAnnotation,
  type PdfAnnotationTool,
  type PdfDocumentPage,
  type PdfMetadata,
  escapePrintHtml,
  highlightTextParts,
  inspectPdfBytes,
  pointsToSvgPath,
  sanitizePdfResourceUrl,
  searchDocumentPages,
} from './pdf-viewer.util';

@Component({
  selector: 'ngx-pdf-viewer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="ngx-pdf" [class.fullscreen]="isFullscreen()">
      <!-- Top Toolbar -->
      <div class="pdf-toolbar" role="toolbar" aria-label="PDF viewer toolbar">
        <div class="pdf-group">
          @if (viewMode() === 'annotated') {
            <button
              type="button"
              class="pdf-btn"
              [class.active]="showThumbnails()"
              title="Toggle thumbnails"
              (click)="showThumbnails.set(!showThumbnails())"
            >
              ☰
            </button>
          }
          <label class="pdf-upload-btn" title="Open local PDF">
            Open PDF
            <input type="file" accept="application/pdf,.pdf" (change)="onFileSelected($event)" />
          </label>
          @if (nativePdfUrl()) {
            <button
              type="button"
              class="pdf-btn"
              [class.active]="viewMode() === 'native'"
              (click)="viewMode.set(viewMode() === 'native' ? 'annotated' : 'native')"
            >
              {{ viewMode() === 'native' ? 'Annotate Mode' : 'Native PDF' }}
            </button>
          }
        </div>

        @if (viewMode() === 'annotated') {
          <div class="pdf-group">
            <button
              type="button"
              class="pdf-btn"
              [disabled]="currentPage() <= 1"
              aria-label="Previous page"
              (click)="goToPage(currentPage() - 1)"
            >
              ‹
            </button>
            <input
              type="number"
              class="pdf-page-input"
              aria-label="Current page"
              [min]="1"
              [max]="totalPages()"
              [value]="currentPage()"
              (change)="goToPage(+$any($event.target).value)"
            />
            <span class="pdf-page-total">/ {{ totalPages() }}</span>
            <button
              type="button"
              class="pdf-btn"
              [disabled]="currentPage() >= totalPages()"
              aria-label="Next page"
              (click)="goToPage(currentPage() + 1)"
            >
              ›
            </button>
          </div>

          <div class="pdf-group">
            <button type="button" class="pdf-btn" aria-label="Zoom out" (click)="setZoom(zoom() - 25)">−</button>
            <select
              class="pdf-select"
              aria-label="Zoom level"
              [value]="zoom()"
              (change)="setZoom(+$any($event.target).value)"
            >
              @for (z of zoomOptions; track z) {
                <option [value]="z" [selected]="z === zoom()">{{ z }}%</option>
              }
            </select>
            <button type="button" class="pdf-btn" aria-label="Zoom in" (click)="setZoom(zoom() + 25)">+</button>
            <button type="button" class="pdf-btn" title="Rotate left" (click)="rotate(-90)">↺</button>
            <button type="button" class="pdf-btn" title="Rotate right" (click)="rotate(90)">↻</button>
          </div>

          <div class="pdf-group pdf-search-group">
            <input
              type="search"
              class="pdf-search"
              aria-label="Search document"
              placeholder="Find in document..."
              [value]="searchQuery()"
              (input)="onSearchInput($any($event.target).value)"
            />
            @if (searchMatches().length > 0) {
              <span class="pdf-match-count">{{ activeMatchIndex() + 1 }}/{{ searchMatches().length }}</span>
              <button type="button" class="pdf-btn" aria-label="Previous match" (click)="stepMatch(-1)">↑</button>
              <button type="button" class="pdf-btn" aria-label="Next match" (click)="stepMatch(1)">↓</button>
            }
          </div>
        } @else {
          <div class="pdf-group pdf-native-meta">
            <span class="pdf-file-badge">{{ metadata().title }}</span>
            <span class="pdf-page-total">
              {{ metadata().pageCount }} {{ metadata().pageCount === 1 ? 'page' : 'pages' }} · PDF
              {{ metadata().version }}
            </span>
          </div>
        }

        <div class="pdf-group">
          <button type="button" class="pdf-btn" title="Print" (click)="printDocument()">Print</button>
          <button type="button" class="pdf-btn" title="Download" (click)="downloadDocument()">Download</button>
          <button type="button" class="pdf-btn" title="Fullscreen" (click)="isFullscreen.set(!isFullscreen())">
            {{ isFullscreen() ? 'Exit' : '⛶' }}
          </button>
        </div>
      </div>

      <!-- Annotation Bar -->
      @if (viewMode() === 'annotated' && allowAnnotations()) {
        <div class="pdf-annot-bar" role="toolbar" aria-label="Annotation tools">
          <span class="pdf-annot-label">Annotate:</span>
          @for (tool of tools; track tool.id) {
            <button
              type="button"
              class="pdf-tool"
              [class.active]="activeTool() === tool.id"
              (click)="activeTool.set(tool.id)"
            >
              {{ tool.label }}
            </button>
          }
          <span class="pdf-divider"></span>
          <div class="pdf-swatches">
            @for (swatch of swatches; track swatch) {
              <button
                type="button"
                class="pdf-swatch"
                [class.active]="activeColor() === swatch"
                [style.background]="swatch"
                [attr.aria-label]="'Annotation color ' + swatch"
                (click)="activeColor.set(swatch)"
              ></button>
            }
          </div>
          <span class="pdf-divider"></span>
          <button type="button" class="pdf-tool" [disabled]="annotUndo().length === 0" (click)="undoAnnotation()">
            Undo
          </button>
          <button
            type="button"
            class="pdf-tool"
            [disabled]="pageAnnotations().length === 0"
            (click)="clearPageAnnotations()"
          >
            Clear Page
          </button>
          <button type="button" class="pdf-tool" (click)="exportAnnotations()">Export JSON</button>
          <span class="pdf-meta-chip">{{ metadata().title }} · PDF {{ metadata().version }}</span>
        </div>
      }

      <!-- Main Body -->
      <div class="pdf-body" [style.height.px]="isFullscreen() ? null : height()">
        @if (showThumbnails() && viewMode() === 'annotated') {
          <aside class="pdf-thumbs" aria-label="Page thumbnails">
            @for (page of resolvedPages(); track page.pageNumber) {
              <button
                type="button"
                class="pdf-thumb"
                [class.active]="page.pageNumber === currentPage()"
                (click)="goToPage(page.pageNumber)"
              >
                <div class="pdf-thumb-sheet">
                  <div class="thumb-line title"></div>
                  <div class="thumb-line"></div>
                  <div class="thumb-line short"></div>
                  <div class="thumb-line"></div>
                </div>
                <span class="pdf-thumb-num">
                  {{ page.pageNumber }}
                  @if (countAnnotationsOnPage(page.pageNumber) > 0) {
                    <span class="pdf-thumb-dot">{{ countAnnotationsOnPage(page.pageNumber) }}</span>
                  }
                </span>
              </button>
            }
          </aside>
        }

        <div class="pdf-stage" [class.native-mode]="viewMode() === 'native'">
          @if (viewMode() === 'native' && safeNativeUrl()) {
            <iframe class="pdf-native-frame" [src]="safeNativeUrl()" title="Native PDF Preview"></iframe>
          } @else {
            @if (activePage(); as page) {
              <div
                class="pdf-paper"
                [class.draw-cursor]="activeTool() === 'draw'"
                [class.cross-cursor]="
                  activeTool() === 'highlight' || activeTool() === 'note' || activeTool() === 'text'
                "
                [style.width.px]="paperWidth()"
                [style.transform]="'rotate(' + rotation() + 'deg)'"
                (pointerdown)="onPaperPointerDown($event)"
                (pointermove)="onPaperPointerMove($event)"
                (pointerup)="onPaperPointerUp($event)"
              >
                <!-- Document Content -->
                <div class="pdf-paper-header">
                  <span>{{ page.title || metadata().title }}</span>
                  <span>Page {{ page.pageNumber }} of {{ totalPages() }}</span>
                </div>

                @if (page.heading) {
                  <h2 class="pdf-paper-heading">
                    @for (part of getParts(page.heading); track $index) {
                      @if (part.hit) {
                        <mark class="pdf-search-hit">{{ part.text }}</mark>
                      } @else {
                        <span>{{ part.text }}</span>
                      }
                    }
                  </h2>
                }

                <div class="pdf-paper-text">
                  @for (para of page.paragraphs; track $index) {
                    <p>
                      @for (part of getParts(para); track $index) {
                        @if (part.hit) {
                          <mark class="pdf-search-hit">{{ part.text }}</mark>
                        } @else {
                          <span>{{ part.text }}</span>
                        }
                      }
                    </p>
                  }
                </div>

                @if (page.meta) {
                  <div class="pdf-paper-footer">{{ page.meta }}</div>
                }

                <!-- Annotations Overlay SVG (Draw Paths) -->
                <svg class="pdf-draw-layer" viewBox="0 0 100 100" preserveAspectRatio="none">
                  @for (annot of drawAnnotations(); track annot.id) {
                    <path
                      [attr.d]="pathFor(annot.path)"
                      fill="none"
                      [attr.stroke]="annot.color"
                      stroke-width="0.65"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  }
                  @if (draftDrawPath().length > 1) {
                    <path
                      [attr.d]="pathFor(draftDrawPath())"
                      fill="none"
                      [attr.stroke]="activeColor()"
                      stroke-width="0.65"
                      stroke-linecap="round"
                    />
                  }
                </svg>

                <!-- Highlight, Note, and Text Annotations -->
                @for (annot of nonDrawAnnotations(); track annot.id) {
                  @if (annot.type === 'highlight') {
                    <button
                      type="button"
                      class="pdf-annot-highlight"
                      [style.left.%]="annot.x"
                      [style.top.%]="annot.y"
                      [style.width.%]="annot.width || 24"
                      [style.height.%]="annot.height || 5"
                      [style.background]="annot.color"
                      aria-label="Remove highlight"
                      title="Click to remove highlight"
                      (click)="removeAnnotation(annot.id, $event)"
                    ></button>
                  } @else if (annot.type === 'note') {
                    <button
                      type="button"
                      class="pdf-annot-note"
                      [style.left.%]="annot.x"
                      [style.top.%]="annot.y"
                      [style.background]="annot.color"
                      [title]="annot.text || 'Sticky note'"
                      (click)="removeAnnotation(annot.id, $event)"
                    >
                      {{ annot.text || 'Note' }}
                    </button>
                  } @else if (annot.type === 'text') {
                    <button
                      type="button"
                      class="pdf-annot-callout"
                      [style.left.%]="annot.x"
                      [style.top.%]="annot.y"
                      [style.border-color]="annot.color"
                      title="Click to remove callout"
                      (click)="removeAnnotation(annot.id, $event)"
                    >
                      {{ annot.text || 'Callout' }}
                    </button>
                  }
                }
              </div>
            }
          }
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        font-family: var(--ngx-font-family, inherit);
      }
      .ngx-pdf {
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 12px;
        background: var(--ngx-color-surface, #ffffff);
        overflow: hidden;
        color: var(--ngx-color-text, #0f172a);
        display: flex;
        flex-direction: column;
      }
      .ngx-pdf.fullscreen {
        position: fixed;
        inset: 0;
        z-index: 2000;
        border-radius: 0;
        height: 100vh;
      }
      .pdf-toolbar,
      .pdf-annot-bar {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 12px;
        background: var(--ngx-color-surface-alt, #f8fafc);
        border-bottom: 1px solid var(--ngx-color-border, #e2e8f0);
      }
      .pdf-annot-bar {
        background: var(--ngx-color-surface, #ffffff);
        padding: 6px 12px;
      }
      .pdf-group {
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .pdf-btn,
      .pdf-upload-btn,
      .pdf-tool {
        height: 28px;
        padding: 0 9px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 6px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #334155);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        font-family: inherit;
        display: inline-flex;
        align-items: center;
      }
      .pdf-upload-btn input {
        display: none;
      }
      .pdf-btn:hover:not(:disabled),
      .pdf-upload-btn:hover,
      .pdf-tool:hover:not(:disabled) {
        border-color: var(--ngx-color-primary, #4f46e5);
        color: var(--ngx-color-primary, #4f46e5);
      }
      .pdf-btn.active,
      .pdf-tool.active {
        background: var(--ngx-color-primary, #4f46e5);
        border-color: var(--ngx-color-primary, #4f46e5);
        color: #ffffff;
      }
      .pdf-btn:disabled,
      .pdf-tool:disabled {
        opacity: 0.4;
        cursor: not-allowed;
      }
      .pdf-page-input {
        width: 44px;
        height: 28px;
        text-align: center;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 6px;
        font-size: 12px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
      }
      .pdf-page-total {
        font-size: 12px;
        color: var(--ngx-color-text-secondary, #64748b);
      }
      .pdf-select {
        height: 28px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 6px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
        font-size: 12px;
        padding: 0 6px;
      }
      .pdf-search-group {
        flex: 1;
        min-width: 180px;
      }
      .pdf-search {
        height: 28px;
        width: 100%;
        max-width: 220px;
        border: 1px solid var(--ngx-color-border, #cbd5e1);
        border-radius: 6px;
        padding: 0 8px;
        font-size: 12px;
        background: var(--ngx-color-surface, #ffffff);
        color: var(--ngx-color-text, #0f172a);
      }
      .pdf-match-count {
        font-size: 11px;
        font-weight: 700;
        color: var(--ngx-color-primary, #4f46e5);
        font-variant-numeric: tabular-nums;
      }
      .pdf-annot-label {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--ngx-color-text-secondary, #64748b);
      }
      .pdf-divider {
        width: 1px;
        height: 18px;
        background: var(--ngx-color-border, #cbd5e1);
      }
      .pdf-swatches {
        display: inline-flex;
        gap: 5px;
      }
      .pdf-swatch {
        width: 18px;
        height: 18px;
        border-radius: 999px;
        border: 2px solid transparent;
        cursor: pointer;
      }
      .pdf-swatch.active {
        border-color: var(--ngx-color-text, #0f172a);
        transform: scale(1.1);
      }
      .pdf-meta-chip {
        margin-inline-start: auto;
        font-size: 11px;
        color: var(--ngx-color-text-secondary, #64748b);
      }
      .pdf-native-meta {
        flex: 1;
        min-width: 160px;
        gap: 8px;
        overflow: hidden;
      }
      .pdf-file-badge {
        font-size: 12px;
        font-weight: 600;
        color: var(--ngx-color-text, #0f172a);
        background: var(--ngx-color-surface, #ffffff);
        border: 1px solid var(--ngx-color-border, #e2e8f0);
        border-radius: 6px;
        padding: 3px 9px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        max-width: 280px;
      }
      .pdf-body {
        display: flex;
        min-height: 0;
        background: var(--ngx-color-surface-alt, #e2e8f0);
      }
      .ngx-pdf.fullscreen .pdf-body {
        flex: 1;
        height: auto !important;
      }
      .pdf-thumbs {
        width: 118px;
        flex-shrink: 0;
        background: var(--ngx-color-surface, #f8fafc);
        border-inline-end: 1px solid var(--ngx-color-border, #cbd5e1);
        overflow-y: auto;
        padding: 10px 8px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .pdf-thumb {
        border: 2px solid transparent;
        border-radius: 8px;
        background: transparent;
        padding: 4px;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
      }
      .pdf-thumb.active {
        border-color: var(--ngx-color-primary, #4f46e5);
        background: var(--ngx-color-primary-light, #eef2ff);
      }
      .pdf-thumb-sheet {
        width: 72px;
        height: 92px;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        border-radius: 3px;
        padding: 10px 8px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .thumb-line {
        height: 4px;
        background: #cbd5e1;
        border-radius: 2px;
      }
      .thumb-line.title {
        width: 65%;
        height: 6px;
        background: #64748b;
      }
      .thumb-line.short {
        width: 80%;
      }
      .pdf-thumb-num {
        font-size: 11px;
        font-weight: 600;
        color: var(--ngx-color-text-secondary, #475569);
        display: inline-flex;
        align-items: center;
        gap: 4px;
      }
      .pdf-thumb-dot {
        background: var(--ngx-color-primary, #4f46e5);
        color: #ffffff;
        font-size: 9px;
        border-radius: 999px;
        padding: 0 5px;
      }
      .pdf-stage {
        flex: 1;
        min-width: 0;
        min-height: 0;
        height: 100%;
        overflow: auto;
        display: flex;
        justify-content: center;
        align-items: flex-start;
        padding: 24px;
        box-sizing: border-box;
      }
      .pdf-stage.native-mode {
        padding: 0;
        overflow: hidden;
        align-items: stretch;
      }
      .pdf-native-frame {
        display: block;
        flex: 1;
        width: 100%;
        height: 100%;
        min-height: 100%;
        border: none;
        background: #525659;
      }
      .pdf-paper {
        position: relative;
        min-height: 760px;
        background: #ffffff;
        color: #0f172a;
        border-radius: 4px;
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.16);
        padding: 40px 44px;
        box-sizing: border-box;
        transition: transform 0.2s ease;
        user-select: text;
      }
      .pdf-paper.draw-cursor {
        cursor: crosshair;
        user-select: none;
      }
      .pdf-paper.cross-cursor {
        cursor: crosshair;
        user-select: none;
      }
      .pdf-paper-header {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        color: #64748b;
        border-bottom: 1px solid #e2e8f0;
        padding-bottom: 10px;
        margin-bottom: 22px;
      }
      .pdf-paper-heading {
        font-size: 20px;
        margin: 0 0 16px;
        color: #0f172a;
      }
      .pdf-paper-text p {
        font-size: 13.5px;
        line-height: 1.7;
        margin: 0 0 14px;
        color: #334155;
      }
      .pdf-paper-footer {
        position: absolute;
        bottom: 24px;
        left: 44px;
        right: 44px;
        font-size: 11px;
        color: #94a3b8;
        border-top: 1px solid #f1f5f9;
        padding-top: 8px;
      }
      .pdf-search-hit {
        background: #fef08a;
        color: #0f172a;
        padding: 0 2px;
        border-radius: 2px;
      }
      .pdf-draw-layer {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
      }
      .pdf-annot-highlight {
        position: absolute;
        border: none;
        padding: 0;
        opacity: 0.35;
        border-radius: 3px;
        cursor: pointer;
      }
      .pdf-annot-note {
        position: absolute;
        border: none;
        border-radius: 6px;
        padding: 4px 8px;
        font-size: 11px;
        font-weight: 700;
        color: #0f172a;
        box-shadow: 0 4px 10px rgba(15, 23, 42, 0.16);
        cursor: pointer;
      }
      .pdf-annot-callout {
        position: absolute;
        background: #ffffff;
        border: 2px solid;
        border-radius: 6px;
        padding: 3px 8px;
        font-size: 11px;
        font-weight: 600;
        color: #0f172a;
        box-shadow: 0 4px 10px rgba(15, 23, 42, 0.12);
        cursor: pointer;
      }
    `,
  ],
})
export class PdfViewerComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly hostEl = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  title = input('Document.pdf');
  src = input<string | null>(null);
  pages = input<PdfDocumentPage[]>([]);
  height = input(540);
  allowAnnotations = input(true);

  pageChange = output<number>();
  annotationsChange = output<PdfAnnotation[]>();

  readonly zoomOptions = [50, 75, 100, 125, 150, 200];
  readonly tools: { id: PdfAnnotationTool; label: string }[] = [
    { id: 'select', label: 'Select' },
    { id: 'highlight', label: 'Highlight' },
    { id: 'note', label: 'Note' },
    { id: 'text', label: 'Text' },
    { id: 'draw', label: 'Draw' },
  ];
  readonly swatches = ['#fde047', '#86efac', '#93c5fd', '#fca5a5', '#c4b5fd'];

  currentPage = signal(1);
  zoom = signal(100);
  rotation = signal(0);
  showThumbnails = signal(true);
  isFullscreen = signal(false);
  searchQuery = signal('');
  activeMatchIndex = signal(0);

  activeTool = signal<PdfAnnotationTool>('select');
  activeColor = signal('#fde047');
  annotations = signal<PdfAnnotation[]>([]);
  annotUndo = signal<PdfAnnotation[][]>([]);
  draftDrawPath = signal<{ x: number; y: number }[]>([]);
  private isDrawing = signal(false);

  viewMode = signal<'annotated' | 'native'>('annotated');
  nativePdfUrl = signal<string | null>(null);
  metadata = signal<PdfMetadata>({ version: '1.7', pageCount: 1, byteSize: 0, title: 'Document.pdf' });

  constructor() {
    this.destroyRef.onDestroy(() => {
      const prevUrl = this.nativePdfUrl();
      if (prevUrl?.startsWith('blob:')) {
        URL.revokeObjectURL(prevUrl);
      }
    });
    effect(() => {
      const incomingSrc = sanitizePdfResourceUrl(this.src());
      if (incomingSrc) {
        this.nativePdfUrl.set(incomingSrc);
      } else if (this.src()) {
        this.nativePdfUrl.set(null);
      }
      this.metadata.update(m => ({ ...m, title: this.title(), pageCount: Math.max(1, this.resolvedPages().length) }));
    });
  }

  resolvedPages = computed<PdfDocumentPage[]>(() => {
    const p = this.pages();
    if (p.length > 0) return p;
    return [
      {
        pageNumber: 1,
        title: this.title(),
        heading: 'No pages provided',
        paragraphs: ['Upload a local PDF using "Open PDF" or pass structured pages via [pages].'],
      },
    ];
  });

  totalPages = computed(() => this.resolvedPages().length);
  activePage = computed(
    () => this.resolvedPages().find(p => p.pageNumber === this.currentPage()) ?? this.resolvedPages()[0]
  );
  paperWidth = computed(() => Math.round(620 * (this.zoom() / 100)));

  safeNativeUrl = computed<SafeResourceUrl | null>(() => {
    const url = sanitizePdfResourceUrl(this.nativePdfUrl());
    if (!url) return null;
    const hash = `#page=${this.currentPage()}&zoom=${this.zoom()}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(`${url}${url.includes('#') ? '' : hash}`);
  });

  searchMatches = computed(() => searchDocumentPages(this.resolvedPages(), this.searchQuery()));
  pageAnnotations = computed(() => this.annotations().filter(a => a.page === this.currentPage()));
  drawAnnotations = computed(() => this.pageAnnotations().filter(a => a.type === 'draw'));
  nonDrawAnnotations = computed(() => this.pageAnnotations().filter(a => a.type !== 'draw'));

  pathFor = pointsToSvgPath;
  getParts = (text: string) => highlightTextParts(text, this.searchQuery());

  goToPage(page: number): void {
    const clamped = Math.max(1, Math.min(this.totalPages(), Math.round(page || 1)));
    this.currentPage.set(clamped);
    this.pageChange.emit(clamped);
  }

  setZoom(next: number): void {
    this.zoom.set(Math.max(50, Math.min(200, next)));
  }

  rotate(delta: number): void {
    this.rotation.update(r => (r + delta + 360) % 360);
  }

  onSearchInput(q: string): void {
    this.searchQuery.set(q);
    this.activeMatchIndex.set(0);
    const matches = searchDocumentPages(this.resolvedPages(), q);
    if (matches.length > 0) this.goToPage(matches[0].pageNumber);
  }

  stepMatch(dir: -1 | 1): void {
    const matches = this.searchMatches();
    if (!matches.length) return;
    const nextIdx = (this.activeMatchIndex() + dir + matches.length) % matches.length;
    this.activeMatchIndex.set(nextIdx);
    this.goToPage(matches[nextIdx].pageNumber);
  }

  countAnnotationsOnPage(pageNum: number): number {
    return this.annotations().filter(a => a.page === pageNum).length;
  }

  async onFileSelected(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const meta = inspectPdfBytes(bytes, file.name);
    this.metadata.set(meta);
    const prevUrl = this.nativePdfUrl();
    if (prevUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(prevUrl);
    }
    const blobUrl = URL.createObjectURL(file);
    this.nativePdfUrl.set(blobUrl);
    this.viewMode.set('native');
    this.currentPage.set(1);
    inputEl.value = '';
  }

  onPaperPointerDown(event: PointerEvent): void {
    const tool = this.activeTool();
    if (tool === 'select' || !this.allowAnnotations()) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));

    if (tool === 'draw') {
      this.isDrawing.set(true);
      this.draftDrawPath.set([{ x, y }]);
      return;
    }

    this.pushAnnotHistory();
    const id = `annot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const next: PdfAnnotation = {
      id,
      page: this.currentPage(),
      type: tool,
      x: Math.max(2, Math.min(82, x)),
      y: Math.max(2, Math.min(92, y)),
      width: tool === 'highlight' ? 26 : undefined,
      height: tool === 'highlight' ? 4.5 : undefined,
      color: this.activeColor(),
      text: tool === 'note' ? 'Review' : tool === 'text' ? 'Approved' : undefined,
      createdAt: new Date().toISOString(),
    };
    this.annotations.update(list => [...list, next]);
    this.annotationsChange.emit(this.annotations());
  }

  onPaperPointerMove(event: PointerEvent): void {
    if (!this.isDrawing()) return;
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((event.clientY - rect.top) / rect.height) * 100));
    this.draftDrawPath.update(pts => [...pts, { x, y }]);
  }

  onPaperPointerUp(_event: PointerEvent): void {
    if (!this.isDrawing()) return;
    this.isDrawing.set(false);
    const pts = this.draftDrawPath();
    this.draftDrawPath.set([]);
    if (pts.length > 1) {
      this.pushAnnotHistory();
      this.annotations.update(list => [
        ...list,
        {
          id: `draw-${Date.now()}`,
          page: this.currentPage(),
          type: 'draw',
          x: 0,
          y: 0,
          color: this.activeColor(),
          path: pts,
          createdAt: new Date().toISOString(),
        },
      ]);
      this.annotationsChange.emit(this.annotations());
    }
  }

  removeAnnotation(id: string, event: Event): void {
    event.stopPropagation();
    this.pushAnnotHistory();
    this.annotations.update(list => list.filter(a => a.id !== id));
    this.annotationsChange.emit(this.annotations());
  }

  undoAnnotation(): void {
    const stack = this.annotUndo();
    if (!stack.length) return;
    const prev = stack[stack.length - 1];
    this.annotUndo.set(stack.slice(0, -1));
    this.annotations.set(prev);
    this.annotationsChange.emit(prev);
  }

  clearPageAnnotations(): void {
    this.pushAnnotHistory();
    this.annotations.update(list => list.filter(a => a.page !== this.currentPage()));
    this.annotationsChange.emit(this.annotations());
  }

  exportAnnotations(): void {
    const json = JSON.stringify(this.annotations(), null, 2);
    this.downloadBlob(json, `${this.metadata().title}-annotations.json`, 'application/json');
  }

  downloadDocument(): void {
    const url = this.nativePdfUrl();
    if (url) {
      const a = document.createElement('a');
      a.href = url;
      a.download = this.metadata().title;
      a.click();
      return;
    }
    const text = this.resolvedPages()
      .map(p => `# ${p.heading ?? `Page ${p.pageNumber}`}\n\n${p.paragraphs.join('\n\n')}`)
      .join('\n\n---\n\n');
    this.downloadBlob(text, `${this.metadata().title}.txt`, 'text/plain;charset=utf-8;');
  }

  printDocument(): void {
    if (typeof document === 'undefined') return;
    if (this.viewMode() === 'native') {
      const nativeFrame = this.hostEl.nativeElement.querySelector('.pdf-native-frame') as HTMLIFrameElement | null;
      if (nativeFrame?.contentWindow) {
        nativeFrame.contentWindow.focus();
        nativeFrame.contentWindow.print();
        return;
      }
    }
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const html = this.resolvedPages()
      .map(
        p =>
          `<section style="page-break-after:always;padding:32px;font-family:sans-serif;">
            <h2>${escapePrintHtml(p.heading ?? `Page ${p.pageNumber}`)}</h2>
            ${p.paragraphs.map(line => `<p style="line-height:1.6;">${escapePrintHtml(line)}</p>`).join('')}
          </section>`
      )
      .join('');
    iframe.contentDocument?.open();
    iframe.contentDocument?.write(`<!doctype html><html><body>${html}</body></html>`);
    iframe.contentDocument?.close();
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 500);
  }

  private pushAnnotHistory(): void {
    this.annotUndo.update(u => [...u.slice(-20), [...this.annotations()]]);
  }

  private downloadBlob(content: string, filename: string, mime: string): void {
    if (typeof document === 'undefined' || typeof URL === 'undefined') return;
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }
}
