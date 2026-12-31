import { TestBed } from '@angular/core/testing';
import { DiffViewerComponent } from './diff-viewer.component';
import {
  buildUnifiedPatch,
  canonicalizeJson,
  computeDiff,
  computeJsonChanges,
  computeWordDiff,
} from './diff-viewer.util';

describe('DiffViewerComponent & utilities', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DiffViewerComponent],
    }).compileComponents();
  });

  it('computes line diffs, word highlights, and stats accurately', () => {
    const res = computeDiff(
      'const a = 1;\nconst b = 2;\nconst c = 3;',
      'const a = 1;\nconst b = 99;\nconst c = 3;\nconst d = 4;'
    );
    expect(res.stats.unchanged).toBe(2);
    expect(res.stats.modified).toBe(1);
    expect(res.stats.added).toBe(1);
    expect(res.stats.removed).toBe(0);
    expect(res.hunkRowIndices.length).toBe(2);

    const words = computeWordDiff('timeout: 30s', 'timeout: 60s');
    expect(words.oldSpans.some(s => s.changed && s.text.includes('30'))).toBeTrue();
    expect(words.newSpans.some(s => s.changed && s.text.includes('60'))).toBeTrue();
  });

  it('respects ignoreWhitespace, ignoreCase, and context folding', () => {
    const ws = computeDiff('hello   world', 'hello world', { ignoreWhitespace: true });
    expect(ws.stats.modified).toBe(0);
    expect(ws.stats.unchanged).toBe(1);

    const ci = computeDiff('Hello', 'hello', { ignoreCase: true });
    expect(ci.stats.modified).toBe(0);

    const many = Array.from({ length: 12 }, (_, i) => `line ${i + 1}`);
    const mod = [...many];
    mod[6] = 'line 7 UPDATED';
    const folded = computeDiff(many.join('\n'), mod.join('\n'), { contextLines: 1 });
    expect(folded.splitRows.some(r => (r.collapsedCount ?? 0) > 1)).toBeTrue();
    expect(folded.unifiedRows.some(r => r.kind === 'fold')).toBeTrue();
  });

  it('canonicalizes JSON with deep key sorting and computes structural path changes', () => {
    const a = JSON.stringify({ z: 1, a: { y: true, x: 'old' } });
    const b = JSON.stringify({ a: { x: 'new', y: true }, z: 1, extra: [1, 2] });
    const res = computeDiff(a, b, { mode: 'json', sortJsonKeys: true });
    expect(res.jsonError).toBeUndefined();
    expect(res.jsonChanges.map(c => `${c.kind}:${c.path}`)).toEqual(['changed:a.x', 'added:extra']);

    const bad = canonicalizeJson('{broken');
    expect(bad.valid).toBeFalse();
    const fallback = computeDiff('{broken', '{}', { mode: 'json' });
    expect(fallback.jsonError).toContain('Original JSON');

    const direct = computeJsonChanges({ arr: [1, 2] }, { arr: [1, 3, 4] });
    expect(direct.map(c => `${c.kind}:${c.path}`)).toEqual(['changed:arr[1]', 'added:arr[2]']);
  });

  it('builds unified patches and supports component layout/mode/hunk interactions', () => {
    const fixture = TestBed.createComponent(DiffViewerComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('original', 'alpha\nbeta\ngamma');
    fixture.componentRef.setInput('modified', 'alpha\nBETA\ngamma\ndelta');
    fixture.detectChanges();

    expect(comp.activeLayout()).toBe('split');
    comp.setLayout('unified');
    expect(comp.activeLayout()).toBe('unified');
    comp.stepHunk(1);
    expect(comp.activeHunk()).toBe(1);

    const patch = buildUnifiedPatch(comp.diff(), 'a.txt', 'b.txt');
    expect(patch).toContain('--- a.txt');
    expect(patch).toContain('+++ b.txt');
    expect(patch).toContain('+delta');
  });
});
