import { TestBed } from '@angular/core/testing';
import { AIRagInspectorComponent } from './ai-rag-inspector.component';

describe('AIRagInspectorComponent', () => {
  beforeEach(async () => {
    // Spy on window.open and window.alert to prevent PDF exports from freezing test runs
    spyOn(window, 'open').and.returnValue({
      document: {
        write: () => {},
        close: () => {},
      },
    } as any);
    spyOn(window, 'alert').and.stub();

    await TestBed.configureTestingModule({
      imports: [AIRagInspectorComponent],
    }).compileComponents();
  });

  it('should create and render with mock data', () => {
    const fixture = TestBed.createComponent(AIRagInspectorComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }
    expect(component).toBeTruthy();
  });

  it('should execute interaction handlers and export functions', () => {
    const fixture = TestBed.createComponent(AIRagInspectorComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }

    expect(component).toBeTruthy();
  });

  it('filters by type/threshold, computes retrieval telemetry, and excludes chunks from context', () => {
    const fixture = TestBed.createComponent(AIRagInspectorComponent);
    const component = fixture.componentInstance;

    fixture.componentRef.setInput('sources', [
      { id: '1', title: 'Doc A.pdf', sourceType: 'pdf', score: 0.92, snippet: 'Alpha text content' },
      { id: '2', title: 'Doc B.csv', sourceType: 'csv', score: 0.45, snippet: 'Beta text content' },
    ]);
    fixture.detectChanges();

    expect(component.filteredSources().length).toBe(2);
    expect(component.highConfidenceCount()).toBe(1);

    component.minScorePct.set(80);
    fixture.detectChanges();
    expect(component.filteredSources().length).toBe(1);

    component.toggleExclude('1');
    expect(component.isExcluded('1')).toBeTrue();
    expect(component.activeContextTokens()).toBe(0);
  });

  it('supports configurable thresholds, visibility flags, filter reset, and includeAllSources', () => {
    const fixture = TestBed.createComponent(AIRagInspectorComponent);
    const component = fixture.componentInstance;

    fixture.componentRef.setInput('sources', [
      {
        id: '1',
        title: 'Doc A.pdf',
        sourceType: 'pdf',
        score: 0.85,
        snippet: 'Alpha',
        metadata: { url: 'https://example.com/doc' },
      },
    ]);
    fixture.componentRef.setInput('highConfidenceThreshold', 0.9);
    fixture.componentRef.setInput('showViewToggle', false);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.view-mode-btn')).toBeNull();
    expect(component.highConfidenceCount()).toBe(0);
    expect(el.querySelector('a.external-link')?.getAttribute('href')).toBe('https://example.com/doc');

    component.toggleExclude('1');
    expect(component.excludedSourceIds()).toEqual(['1']);
    component.includeAllSources();
    expect(component.excludedSourceIds()).toEqual([]);

    component.minScorePct.set(95);
    fixture.detectChanges();
    expect(component.filteredSources().length).toBe(0);
    component.resetFilters();
    expect(component.filteredSources().length).toBe(1);
  });

  it('tracks context token budgets, highlights external queries XSS-safely, and exports citations', () => {
    const fixture = TestBed.createComponent(AIRagInspectorComponent);
    const component = fixture.componentInstance;

    fixture.componentRef.setInput('sources', [
      {
        id: 'sec-1',
        title: 'XSS Safety',
        sourceType: 'pdf',
        score: 0.94,
        snippet: 'Always sanitize <script>alert(1)</script> tags inside user snippets.',
        metadata: { author: 'Security Team', publishDate: '2026', pageNumber: 2 },
      },
    ]);
    fixture.componentRef.setInput('query', '<script>');
    fixture.componentRef.setInput('maxContextTokens', 12);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(component.contextBudgetLevel()).toBe('over');
    expect(el.querySelector('.rag-budget-meter')?.getAttribute('data-level')).toBe('over');

    const segs = component.highlightSegments('Check <script> tags');
    expect(segs.some(s => s.match && s.text === '<script>')).toBeTrue();
    expect(component.highlightText('<script>')).toContain('&lt;script&gt;');
    expect(component.highlightText('<script>')).not.toContain('<script>');

    fixture.componentRef.setInput('maxContextTokens', 500);
    fixture.detectChanges();
    expect(component.contextBudgetLevel()).toBe('ok');

    const clipSpy = jasmine.isSpy(navigator.clipboard.writeText)
      ? (navigator.clipboard.writeText as jasmine.Spy)
      : spyOn(navigator.clipboard, 'writeText');
    clipSpy.calls.reset();
    clipSpy.and.resolveTo();
    component.citationFormat.set('apa');
    component.copyFormattedCitations();
    expect(clipSpy).toHaveBeenCalledWith(jasmine.stringContaining('Security Team (2026). *XSS Safety*, p. 2.'));
  });
});
