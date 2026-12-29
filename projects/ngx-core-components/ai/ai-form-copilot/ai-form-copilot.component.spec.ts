import { TestBed } from '@angular/core/testing';
import { provideNgxI18n } from 'ngx-core-components/i18n';
import { NgxWebLlmService } from '../ngx-web-llm.service';
import { AIFormCopilotComponent } from './ai-form-copilot.component';

describe('AIFormCopilotComponent', () => {
  const llmMock = {
    isReady: jasmine.createSpy('isReady').and.returnValue(true),
    init: jasmine.createSpy('init').and.resolveTo(),
    generate: jasmine.createSpy('generate').and.resolveTo('{"name":"Alice","email":"alice@example.com"}'),
  };

  beforeEach(async () => {
    llmMock.generate.calls.reset();
    llmMock.generate.and.resolveTo('{"name":"Alice","email":"alice@example.com"}');
    await TestBed.configureTestingModule({
      imports: [AIFormCopilotComponent],
      providers: [
        { provide: NgxWebLlmService, useValue: llmMock },
        provideNgxI18n({ ai: { promptPlaceholder: 'Describe your form...' } }),
      ],
    }).compileComponents();
  });

  it('extracts JSON values via NgxWebLlmService and emits valuesExtracted', async () => {
    const fixture = TestBed.createComponent(AIFormCopilotComponent);
    const comp = fixture.componentInstance;
    const extractedSpy = spyOn(comp.valuesExtracted, 'emit');

    fixture.componentRef.setInput('fields', [
      { key: 'name', label: 'Name', type: 'text' },
      { key: 'email', label: 'Email', type: 'email' },
    ]);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('textarea')?.placeholder).toBe('Describe your form...');

    comp.promptText.set('My name is Alice and email is alice@example.com');
    await comp.autoFill();
    expect(llmMock.generate).toHaveBeenCalledTimes(1);
    expect(extractedSpy).toHaveBeenCalledWith({ name: 'Alice', email: 'alice@example.com' });
    expect(comp.hasError()).toBeFalse();
  });

  it('surfaces model errors cleanly', async () => {
    llmMock.generate.and.rejectWith(new Error('Model offline'));
    const fixture = TestBed.createComponent(AIFormCopilotComponent);
    const comp = fixture.componentInstance;
    comp.promptText.set('Fill it');
    await comp.autoFill();
    expect(comp.hasError()).toBeTrue();
    expect(comp.errorMessage()).toBe('Model offline');
  });
});
