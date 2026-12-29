import { TestBed } from '@angular/core/testing';
import { AICodeEditorComponent } from './ai-code-editor.component';

describe('AICodeEditorComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AICodeEditorComponent],
    }).compileComponents();
  });

  it('computes real LCS hunk diffs and supports per-hunk accept/reject', () => {
    const fixture = TestBed.createComponent(AICodeEditorComponent);
    const comp = fixture.componentInstance;
    const changeSpy = spyOn(comp.codeChange, 'emit');
    const hunkSpy = spyOn(comp.hunkApplied, 'emit');

    fixture.componentRef.setInput(
      'code',
      'const a = 1;\nconst b = 2;\nconst c = 3;\nconst d = 4;\nconst e = 5;\nconst f = 6;\nconst g = 7;'
    );
    fixture.componentRef.setInput(
      'proposedCode',
      'const a = 1;\nconst b = 20;\nconst c = 3;\nconst d = 4;\nconst e = 5;\nconst f = 6;\nconst g = 70;'
    );
    fixture.detectChanges();

    comp.toggleDiffMode();
    fixture.detectChanges();

    const hunks = comp.diffHunks();
    expect(hunks.length).toBe(2);
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('.diff-hunk-card').length).toBe(2);

    comp.setHunkDecision(hunks[0], 'accept');
    comp.setHunkDecision(hunks[1], 'reject');
    comp.applyHunkSelections();

    expect(changeSpy).toHaveBeenCalledWith(
      'const a = 1;\nconst b = 20;\nconst c = 3;\nconst d = 4;\nconst e = 5;\nconst f = 6;\nconst g = 7;'
    );
    expect(hunkSpy).toHaveBeenCalled();
  });

  it('respects readOnly and disabled configs and navigates suggestions', () => {
    const fixture = TestBed.createComponent(AICodeEditorComponent);
    const comp = fixture.componentInstance;
    const changeSpy = spyOn(comp.codeChange, 'emit');

    fixture.componentRef.setInput('code', 'let x = 1;');
    fixture.componentRef.setInput('suggestions', [' // first', ' // second']);
    fixture.componentRef.setInput('config', { readOnly: true, showLineNumbers: false, showCopy: false });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.readonly-pill')).not.toBeNull();
    expect(el.querySelector('.line-numbers')).toBeNull();
    expect(el.querySelector('.icon-btn')).toBeNull();

    comp.onCodeChange('mutated');
    comp.accept();
    expect(changeSpy).not.toHaveBeenCalled();

    fixture.componentRef.setInput('config', { readOnly: false });
    fixture.detectChanges();
    comp.nextSuggestion();
    expect(comp.currentSuggestion()).toBe(' // second');
    comp.prevSuggestion();
    expect(comp.currentSuggestion()).toBe(' // first');
  });

  it('accepts via Tab and declines via Esc keyboard shortcuts', () => {
    const fixture = TestBed.createComponent(AICodeEditorComponent);
    const comp = fixture.componentInstance;
    const acceptSpy = spyOn(comp.acceptSuggestion, 'emit');
    const declineSpy = spyOn(comp.declineSuggestion, 'emit');

    fixture.componentRef.setInput('code', 'const ok = ');
    fixture.componentRef.setInput('suggestion', 'true;');
    fixture.detectChanges();

    comp.handleKeydown(new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }));
    expect(acceptSpy).toHaveBeenCalledTimes(1);

    comp.suggestionAccepted.set(false);
    comp.handleKeydown(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }));
    expect(declineSpy).toHaveBeenCalledTimes(1);
  });
});
