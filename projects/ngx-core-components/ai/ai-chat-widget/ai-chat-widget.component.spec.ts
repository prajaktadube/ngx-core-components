import { TestBed } from '@angular/core/testing';
import { provideNgxI18n } from 'ngx-core-components/i18n';
import { AIChatWidgetComponent } from './ai-chat-widget.component';

describe('AIChatWidgetComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AIChatWidgetComponent],
      providers: [
        provideNgxI18n({ ai: { sendMessage: 'Enviar', stopGenerating: 'Parar', typing: 'Pensando...' } }),
      ],
    }).compileComponents();
  });

  it('opens with welcome message, sends messages, handles quick replies, and clears chat', () => {
    const fixture = TestBed.createComponent(AIChatWidgetComponent);
    const comp = fixture.componentInstance;
    const sentSpy = spyOn(comp.messageSent, 'emit');
    const clearSpy = spyOn(comp.clearMessages, 'emit');

    fixture.componentRef.setInput('welcomeMessage', 'Welcome!');
    fixture.componentRef.setInput('quickReplies', ['Pricing', 'Docs']);
    fixture.detectChanges();

    comp.toggleOpen();
    fixture.detectChanges();
    expect(comp.isOpen()).toBeTrue();
    expect(comp.messages().length).toBe(1);
    expect(comp.messages()[0].text).toBe('Welcome!');

    comp.selectReply('Pricing');
    expect(sentSpy).toHaveBeenCalledWith('Pricing');
    expect(comp.messages().length).toBe(2);

    comp.addAssistantReply('Starts at $0.');
    expect(comp.messages().length).toBe(3);

    comp.clearChat();
    expect(comp.messages().length).toBe(0);
    expect(clearSpy).toHaveBeenCalledTimes(1);
  });

  it('supports controlled messages, dark theme, streaming stop button, and i18n overrides', () => {
    const fixture = TestBed.createComponent(AIChatWidgetComponent);
    const comp = fixture.componentInstance;
    const stopSpy = spyOn(comp.stopGeneration, 'emit');

    fixture.componentRef.setInput('theme', 'dark');
    fixture.componentRef.setInput('isStreaming', true);
    fixture.componentRef.setInput('messages', [{ sender: 'user', text: 'Hi', timestamp: new Date() }]);
    fixture.detectChanges();
    comp.isOpen.set(true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.widget-overlay-pane.dark')).not.toBeNull();
    expect(el.querySelector('.widget-status')?.textContent?.trim()).toBe('Pensando...');
    const stopBtn = el.querySelector('.stop-btn') as HTMLButtonElement;
    expect(stopBtn).not.toBeNull();
    stopBtn.click();
    expect(stopSpy).toHaveBeenCalledTimes(1);
  });
});
