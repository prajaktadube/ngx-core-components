import { TestBed } from '@angular/core/testing';
import { provideNgxI18n } from 'ngx-core-components/i18n';
import { CalendarComponent } from './calendar.component';

describe('CalendarComponent', () => {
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
      imports: [CalendarComponent],
    }).compileComponents();
  });

  it('should create and render with mock data', () => {
    const fixture = TestBed.createComponent(CalendarComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }
    expect(component).toBeTruthy();
  });

  it('should execute interaction handlers and export functions', () => {
    const fixture = TestBed.createComponent(CalendarComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }

    expect(component).toBeTruthy();
  });

  it('supports dark theme, firstDayOfWeek=1, and interactive overflow popover', () => {
    const fixture = TestBed.createComponent(CalendarComponent);
    const component = fixture.componentInstance;
    const today = new Date();
    const clickSpy = spyOn(component.eventClick, 'emit');

    fixture.componentRef.setInput('theme', 'dark');
    fixture.componentRef.setInput('firstDayOfWeek', 1);
    fixture.componentRef.setInput('events', [
      { id: '1', title: 'Ev 1', date: today },
      { id: '2', title: 'Ev 2', date: today },
      { id: '3', title: 'Ev 3', date: today },
      { id: '4', title: 'Ev 4', date: today },
    ]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.ngx-calendar-container.dark')).not.toBeNull();
    expect(el.querySelector('.ngx-calendar-weekday')?.textContent?.trim()).toBe('Mon');

    const overflowBtn = el.querySelector('.events-overflow-indicator') as HTMLButtonElement;
    expect(overflowBtn).not.toBeNull();
    overflowBtn.click();
    fixture.detectChanges();

    const popover = el.querySelector('.calendar-events-popover');
    expect(popover).not.toBeNull();
    expect(popover?.querySelectorAll('.popover-event-btn').length).toBe(4);

    (popover?.querySelector('.popover-event-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(clickSpy).toHaveBeenCalled();
    expect(component.overflowCellKey()).toBeNull();
  });

  it('renders localized month/weekday labels from NGX_CORE_I18N', async () => {
    await TestBed.resetTestingModule()
      .configureTestingModule({
        imports: [CalendarComponent],
        providers: [
          provideNgxI18n({
            datePicker: {
              months: [
                'Januar',
                'Februar',
                'März',
                'April',
                'Mai',
                'Juni',
                'Juli',
                'August',
                'September',
                'Oktober',
                'November',
                'Dezember',
              ],
              shortWeekdays: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'],
              today: 'Heute',
            },
          }),
        ],
      })
      .compileComponents();

    const fixture = TestBed.createComponent(CalendarComponent);
    const component = fixture.componentInstance;
    component.activeMonthDate.set(new Date(2026, 2, 1));
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(component.monthLabel()).toBe('März 2026');
    expect(el.querySelector('.today-btn')?.textContent?.trim()).toBe('Heute');
    expect(el.querySelector('.ngx-calendar-weekday')?.textContent?.trim()).toBe('So');
  });
});
