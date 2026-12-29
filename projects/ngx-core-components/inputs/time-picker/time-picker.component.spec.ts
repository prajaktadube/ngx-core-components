import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TimePickerComponent } from './time-picker.component';

describe('TimePickerComponent', () => {
  let fixture: ComponentFixture<TimePickerComponent>;
  let component: TimePickerComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TimePickerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TimePickerComponent);
    component = fixture.componentInstance;
  });

  it('syncs 24h value input into text field and column popover', () => {
    fixture.componentRef.setInput('value', '14:30');
    fixture.detectChanges();

    expect(component.hour24()).toBe(14);
    expect(component.minute()).toBe(30);
    expect(component.textValue()).toBe('14:30');

    const clockBtn = fixture.nativeElement.querySelector('.tp-clock-btn') as HTMLButtonElement;
    clockBtn.click();
    fixture.detectChanges();

    const activeOpts = Array.from(
      fixture.nativeElement.querySelectorAll('.tp-opt.active') as NodeListOf<HTMLElement>
    ).map(el => el.textContent?.trim());
    expect(activeOpts).toEqual(['14', '30']);
  });

  it('handles 12h mode, AM/PM draft selection, Cancel/Set commit, minuteStep, and Now button', () => {
    fixture.componentRef.setInput('use12h', true);
    fixture.componentRef.setInput('minuteStep', 15);
    fixture.componentRef.setInput('value', '14:30');
    fixture.detectChanges();

    expect(component.displayHour()).toBe(2);
    expect(component.period()).toBe('PM');
    expect(component.textValue()).toBe('02:30 PM');
    expect(component.minutes()).toEqual([0, 15, 30, 45]);

    const emitted: string[] = [];
    component.timeChange.subscribe(v => emitted.push(v));

    component.selectPeriod('AM');
    component.selectHour(12);
    component.selectMinute(45);
    // Draft is not emitted until Set is clicked
    expect(emitted.length).toBe(0);

    component.commitDraft();
    expect(emitted).toEqual(['00:45']);

    // Cancel reverts draft without emitting
    component.selectHour(5);
    component.cancelPopup();
    expect(emitted.length).toBe(1);
    expect(component.draftHour24()).toBe(0);

    // ArrowUp steps by minuteStep
    const arrowUp = new KeyboardEvent('keydown', { key: 'ArrowUp', cancelable: true });
    component.onInputKeydown(arrowUp);
    expect(emitted[1]).toBe('01:00');

    component.setNow();
    expect(component.isOpen()).toBeFalse();
  });
});
