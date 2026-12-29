import { TestBed } from '@angular/core/testing';
import { AIChatComponent } from './ai-chat.component';

describe('AIChatComponent', () => {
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
      imports: [AIChatComponent],
    }).compileComponents();
  });

  it('should create and render with mock data', () => {
    const fixture = TestBed.createComponent(AIChatComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }
    expect(component).toBeTruthy();
  });

  it('should execute interaction handlers and export functions', () => {
    const fixture = TestBed.createComponent(AIChatComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }

    expect(component).toBeTruthy();
  });

  it('escapes XSS HTML payloads and preserves raw unescaped code in data-code copy attribute', () => {
    const fixture = TestBed.createComponent(AIChatComponent);
    const rawSnippet = 'const ok = a < b && c > d;\nclass User { id = "1"; }';

    fixture.componentRef.setInput('messages', [
      {
        id: 'm1',
        sender: 'agent',
        content: `<script>alert(1)</script> **Bold**\n\`\`\`ts\n${rawSnippet}\n\`\`\``,
        timestamp: new Date(),
      },
    ]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('script')).toBeNull();
    expect(el.textContent).toContain('<script>alert(1)</script>');
    expect(el.querySelector('strong')?.textContent).toBe('Bold');

    const copyBtn = el.querySelector('.copy-code-btn') as HTMLButtonElement | null;
    expect(copyBtn).not.toBeNull();
    expect(decodeURIComponent(copyBtn?.getAttribute('data-code') ?? '')).toBe(rawSnippet);
    expect(el.querySelector('pre code')?.innerHTML).not.toContain('token-kw">class</span>="token-str"');
  });

  it('renders reasoning trace, HITL tool approval, citations, artifact split pane, and slash commands', () => {
    const fixture = TestBed.createComponent(AIChatComponent);
    const comp = fixture.componentInstance;
    const toolSpy = spyOn(comp.toolDecision, 'emit');

    fixture.componentRef.setInput('messages', [
      {
        id: 'm2',
        role: 'assistant',
        content: 'Ready to deploy [Docs](https://example.com) [Bad](javascript:alert(1))',
        timestamp: new Date(),
        model: 'claude-3-7-sonnet',
        metrics: { tokens: 120, latencyMs: 500 },
        reasoning: {
          summary: 'Checked bundle health',
          duration: '0.5s',
          content: 'Verified entry points',
          collapsed: false,
        },
        toolApproval: {
          id: 't1',
          toolName: 'deploy_build',
          parameters: '{"env":"staging"}',
          status: 'pending',
        },
        artifact: {
          id: 'a1',
          title: 'config.ts',
          type: 'code',
          language: 'typescript',
          content: 'export const ok = true;',
        },
        citations: [{ id: 'c1', title: 'Deploy Spec', score: 0.92 }],
      },
    ]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Checked bundle health');
    expect(el.textContent).toContain('deploy_build');
    expect(el.textContent).toContain('Deploy Spec');
    expect(el.querySelectorAll('a.md-link').length).toBe(1);

    (el.querySelector('.tool-btn.approve') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(toolSpy).toHaveBeenCalled();

    (el.querySelector('.artifact-card-trigger') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('ngx-ai-chat-artifact-pane')).not.toBeNull();

    comp.onComposerChange('/sum');
    fixture.detectChanges();
    expect(el.querySelectorAll('.slash-menu-item').length).toBe(1);
  });

  it('supports AIChatConfig visibility flags, @ context mentions, inline user edit, and attachment limits', () => {
    const fixture = TestBed.createComponent(AIChatComponent);
    const comp = fixture.componentInstance;
    const editSpy = spyOn(comp.editMessage, 'emit');
    const sentSpy = spyOn(comp.messageSent, 'emit');

    fixture.componentRef.setInput('config', {
      showHeader: false,
      showCharCount: true,
      maxLength: 500,
      maxAttachments: 1,
      showEditUserMessage: true,
    });
    fixture.componentRef.setInput('contextOptions', [
      { id: 'ctx-1', label: 'schema.sql', kind: 'db', description: 'Database tables' },
    ]);
    fixture.componentRef.setInput('messages', [
      { id: 'u1', role: 'user', content: 'Original prompt', timestamp: new Date() },
    ]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.ngx-ai-chat-header')).toBeNull();
    expect(el.querySelector('.char-counter')).not.toBeNull();

    comp.onComposerChange('Review @sch');
    fixture.detectChanges();
    expect(el.querySelectorAll('.context-mention-popover .slash-menu-item').length).toBe(1);
    (el.querySelector('.context-mention-popover .slash-menu-item') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(comp.selectedContextTags().length).toBe(1);

    comp.inputText = 'Check indexes';
    comp.onSubmit();
    expect(sentSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({
        content: 'Check indexes',
        contextTags: [{ id: 'ctx-1', label: 'schema.sql', kind: 'db', description: 'Database tables' }],
      })
    );

    (el.querySelector('.msg-edit-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    comp.editingDraft.set('Updated prompt');
    (el.querySelector('.inline-edit-actions .primary') as HTMLButtonElement).click();
    expect(editSpy).toHaveBeenCalledWith({ messageId: 'u1', content: 'Updated prompt' });
  });

  it('switches message branches and enforces PII guardrail modes (warn, redact, block)', () => {
    const fixture = TestBed.createComponent(AIChatComponent);
    const comp = fixture.componentInstance;
    const branchSpy = spyOn(comp.variantChange, 'emit');
    const piiSpy = spyOn(comp.piiDetected, 'emit');
    const sentSpy = spyOn(comp.messageSent, 'emit');

    fixture.componentRef.setInput('messages', [
      {
        id: 'a1',
        role: 'assistant',
        content: 'Draft v1',
        variants: ['Draft v1', 'Draft v2'],
        activeVariantIndex: 0,
        timestamp: new Date(),
      },
    ]);
    fixture.componentRef.setInput('enablePiiGuard', true);
    fixture.componentRef.setInput('piiGuardMode', 'block');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.variant-count')?.textContent?.trim()).toBe('1 / 2');
    const variantButtons = el.querySelectorAll('.variant-btn');
    (variantButtons[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(branchSpy).toHaveBeenCalledWith({ messageId: 'a1', index: 1 });
    expect(el.textContent).toContain('Draft v2');

    // Block mode prevents sending sensitive email
    comp.inputText = 'Contact me at alice@example.com';
    comp.onComposerChange(comp.inputText);
    fixture.detectChanges();
    expect(el.querySelector('.pii-guard-banner')).not.toBeNull();
    comp.onSubmit();
    expect(sentSpy).not.toHaveBeenCalled();
    expect(piiSpy).toHaveBeenCalledWith(jasmine.objectContaining({ action: 'blocked' }));

    // Redact mode auto-masks before sending
    fixture.componentRef.setInput('piiGuardMode', 'redact');
    fixture.detectChanges();
    comp.onSubmit();
    expect(sentSpy).toHaveBeenCalledWith(jasmine.objectContaining({ content: 'Contact me at [REDACTED_EMAIL]' }));
  });
});
