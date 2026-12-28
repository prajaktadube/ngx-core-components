import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MarkdownEditorComponent } from './markdown-editor.component';

describe('MarkdownEditorComponent', () => {
  let fixture: ComponentFixture<MarkdownEditorComponent>;
  let component: MarkdownEditorComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MarkdownEditorComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(MarkdownEditorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('supports writeValue, disabled state, and mode switching', () => {
    component.writeValue('# Hello **World**');
    component.mode.set('preview');
    fixture.detectChanges();

    expect(component.modeLabel('write')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Hello');

    component.setDisabledState(true);
    fixture.detectChanges();
    expect(component.mode()).toBe('preview');
  });

  it('applies toolbar formatting helpers and emits valueChange', () => {
    const emitted: string[] = [];
    component.valueChange.subscribe(v => emitted.push(v));

    component.wrapSelection('**', '**', 'bold');
    component.prefixLine('- ');
    component.insertLink();

    expect(emitted.length).toBeGreaterThanOrEqual(2);
    expect(emitted[0]).toContain('**bold**');
  });
});
