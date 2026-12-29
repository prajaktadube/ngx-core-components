import { TestBed } from '@angular/core/testing';
import { DateTimePickerComponent } from './date-time-picker.component';

describe('DateTimePickerComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DateTimePickerComponent],
    }).compileComponents();
  });

  it('opens with Date tab, drills up to month/year views, and commits draft on Set', () => {
    const fixture = TestBed.createComponent(DateTimePickerComponent);
    fixture.componentRef.setInput('value', new Date(2026, 5, 15, 14, 30));
    fixture.detectChanges();

    const emitted: (Date | null)[] = [];
    fixture.componentInstance.valueChange.subscribe(v => emitted.push(v));

    (fixture.nativeElement.querySelector('.dtp-trigger-btn') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(fixture.componentInstance.activeTab()).toBe('date');
    expect(fixture.componentInstance.view()).toBe('day');

    // Drill up: day -> month -> year
    fixture.componentInstance.drillUp();
    fixture.detectChanges();
    expect(fixture.componentInstance.view()).toBe('month');

    fixture.componentInstance.drillUp();
    fixture.detectChanges();
    expect(fixture.componentInstance.view()).toBe('year');

    fixture.componentInstance.selectYear(2027);
    fixture.componentInstance.selectMonth(2);
    expect(fixture.componentInstance.view()).toBe('day');

    // Select day -> advances to Time tab
    fixture.componentInstance.selectDraftDate(new Date(2027, 2, 10));
    fixture.detectChanges();
    expect(fixture.componentInstance.activeTab()).toBe('time');

    fixture.componentInstance.selectDraftHour(16);
    fixture.componentInstance.selectDraftMinute(45);
    fixture.componentInstance.commitDraft();
    fixture.detectChanges();

    expect(emitted.length).toBe(1);
    expect(emitted[0]?.getFullYear()).toBe(2027);
    expect(emitted[0]?.getMonth()).toBe(2);
    expect(emitted[0]?.getDate()).toBe(10);
    expect(emitted[0]?.getHours()).toBe(16);
    expect(emitted[0]?.getMinutes()).toBe(45);
    expect(fixture.componentInstance.isOpen()).toBeFalse();
  });

  it('reverts draft on Cancel without emitting valueChange', () => {
    const fixture = TestBed.createComponent(DateTimePickerComponent);
    fixture.componentRef.setInput('value', new Date(2026, 5, 15, 9, 0));
    fixture.detectChanges();

    const emitted: (Date | null)[] = [];
    fixture.componentInstance.valueChange.subscribe(v => emitted.push(v));

    (fixture.nativeElement.querySelector('.dtp-trigger-btn') as HTMLButtonElement).click();
    fixture.detectChanges();

    fixture.componentInstance.selectDraftHour(22);
    fixture.componentInstance.cancelPopup();
    fixture.detectChanges();

    expect(emitted.length).toBe(0);
    expect(fixture.componentInstance.resolvedValue()?.getHours()).toBe(9);
  });

  it('supports 12-hour format and minuteStep', () => {
    const fixture = TestBed.createComponent(DateTimePickerComponent);
    fixture.componentRef.setInput('use12h', true);
    fixture.componentRef.setInput('minuteStep', 15);
    fixture.componentRef.setInput('value', new Date(2026, 5, 15, 14, 30));
    fixture.detectChanges();

    expect(fixture.componentInstance.textValue()).toContain('02:30 PM');
    expect(fixture.componentInstance.minutes()).toEqual([0, 15, 30, 45]);
  });

  it('clears value via clear button and supports ControlValueAccessor', () => {
    const fixture = TestBed.createComponent(DateTimePickerComponent);
    const onChange = jasmine.createSpy('onChange');
    fixture.componentInstance.registerOnChange(onChange);
    fixture.componentInstance.writeValue(new Date(2026, 0, 5, 8, 15));
    fixture.detectChanges();

    const clearBtn = fixture.nativeElement.querySelector('.dtp-icon-btn') as HTMLButtonElement;
    clearBtn.click();
    fixture.detectChanges();

    expect(onChange).toHaveBeenCalledWith(null);
    expect(fixture.componentInstance.resolvedValue()).toBeNull();
  });
});
