import { TestBed } from '@angular/core/testing';
import { provideNgxI18n } from 'ngx-core-components/i18n';
import { AIAudioWaveComponent } from './ai-audio-wave.component';

describe('AIAudioWaveComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AIAudioWaveComponent],
      providers: [provideNgxI18n({ ai: { typing: 'Réflexion...' } })],
    }).compileComponents();
  });

  it('renders state labels with i18n override for thinking state', () => {
    const fixture = TestBed.createComponent(AIAudioWaveComponent);
    const comp = fixture.componentInstance;

    fixture.componentRef.setInput('state', 'thinking');
    fixture.detectChanges();
    expect(comp.stateLabel()).toBe('Réflexion...');

    fixture.componentRef.setInput('state', 'listening');
    fixture.detectChanges();
    expect(comp.stateLabel()).toBe('Listening...');
    expect(comp.volumePercent()).toBe(45);

    fixture.componentRef.setInput('state', 'speaking');
    fixture.detectChanges();
    expect(comp.stateLabel()).toBe('Speaking...');
    expect(comp.volumePercent()).toBe(78);
  });

  it('toggles mic and mute state and emits events', () => {
    const fixture = TestBed.createComponent(AIAudioWaveComponent);
    const comp = fixture.componentInstance;
    const muteSpy = spyOn(comp.mutedChange, 'emit');
    const micSpy = spyOn(comp.micToggle, 'emit');

    fixture.detectChanges();
    comp.toggleMute();
    expect(muteSpy).toHaveBeenCalledWith(true);

    comp.toggleMic();
    expect(micSpy).toHaveBeenCalledWith(false);
  });
});
