import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RichTextEditorComponent } from './rich-text-editor.component';
import { htmlToDocJson, htmlToMarkdown, sanitizeRichHtml } from './rich-text-editor.util';

describe('RichTextEditorComponent', () => {
  it('sanitizes unsafe HTML tags, event handlers, and javascript URLs', () => {
    const dirty =
      '<p onclick="alert(1)">Hello</p><script>evil()</script><a href="javascript:alert(2)">Bad</a><a href="https://ok.dev">Good</a>';
    const clean = sanitizeRichHtml(dirty);
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onclick');
    expect(clean).not.toContain('javascript:');
    expect(clean).toContain('https://ok.dev');
  });

  it('converts rich HTML to Markdown and structured JSON document nodes', () => {
    const html =
      '<h1>Title</h1><p>Hello <strong>world</strong> and <span class="rte-mention" data-mention-id="alice">@Alice</span></p><ul><li>One</li></ul>';
    const md = htmlToMarkdown(html);
    expect(md).toContain('# Title');
    expect(md).toContain('**world**');
    expect(md).toContain('- One');

    const json = htmlToDocJson(html);
    expect(json.type).toBe('doc');
    expect(json.content?.[0].type).toBe('heading');
    expect(json.content?.[1].content?.some(n => n.type === 'mention')).toBeTrue();
    expect(json.content?.[2].type).toBe('bulletList');
  });

  it('renders toolbar, mode switching, AI hook, and word count', async () => {
    await TestBed.configureTestingModule({
      imports: [RichTextEditorComponent],
    }).compileComponents();

    const fixture: ComponentFixture<RichTextEditorComponent> = TestBed.createComponent(RichTextEditorComponent);
    fixture.componentRef.setInput('value', '<p>Hello Angular world</p>');
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(comp.wordCount()).toBe(3);

    comp.setMode('markdown');
    fixture.detectChanges();
    expect(comp.sourceViewText()).toContain('Hello Angular world');

    comp.setMode('json');
    fixture.detectChanges();
    expect(comp.sourceViewText()).toContain('"type": "doc"');

    // AI writing assistant hook
    fixture.componentRef.setInput('aiHandler', async () => '<p>Rewritten cleanly</p>');
    await comp.runAiCommand('rewrite');
    expect(comp.htmlContent()).toContain('Rewritten cleanly');
  });

  it('supports slash/mention keyboard navigation and table row/column mutations', async () => {
    await TestBed.configureTestingModule({
      imports: [RichTextEditorComponent],
    }).compileComponents();

    const fixture: ComponentFixture<RichTextEditorComponent> = TestBed.createComponent(RichTextEditorComponent);
    fixture.componentRef.setInput(
      'value',
      '<table><thead><tr><th>H1</th><th>H2</th></tr></thead><tbody><tr><td>A</td><td>B</td></tr></tbody></table>'
    );
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    const surface = fixture.nativeElement.querySelector('.rte-surface') as HTMLElement;

    // Slash menu keyboard navigation & Escape
    comp.slashMenuOpen.set(true);
    comp.slashQuery.set('');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.rte-float-menu')).not.toBeNull();
    surface.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(comp.slashActiveIndex()).toBe(1);
    surface.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(comp.slashMenuOpen()).toBeFalse();

    // Mention menu keyboard navigation & Escape
    comp.mentionMenuOpen.set(true);
    comp.mentionQuery.set('');
    fixture.detectChanges();
    surface.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(comp.mentionActiveIndex()).toBe(1);
    surface.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(comp.mentionMenuOpen()).toBeFalse();

    // Table row/col add & remove
    comp.modifyTable('add-row');
    expect(surface.querySelectorAll('tbody tr').length).toBe(2);
    comp.modifyTable('remove-row');
    expect(surface.querySelectorAll('tbody tr').length).toBe(1);
    comp.modifyTable('add-col');
    expect(surface.querySelectorAll('thead th').length).toBe(3);
    comp.modifyTable('remove-col');
    expect(surface.querySelectorAll('thead th').length).toBe(2);
  });
});
