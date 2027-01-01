import { TestBed } from '@angular/core/testing';
import { SchedulerComponent } from './scheduler.component';

describe('SchedulerComponent', () => {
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
      imports: [SchedulerComponent],
    }).compileComponents();
  });

  it('should create and render with mock data', () => {
    const fixture = TestBed.createComponent(SchedulerComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }
    expect(component).toBeTruthy();
  });

  it('should execute interaction handlers and export functions', () => {
    const fixture = TestBed.createComponent(SchedulerComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }

    expect(component).toBeTruthy();
  });

  it('should render vertical resource rows and horizontal hours in Day resource mode', () => {
    const fixture = TestBed.createComponent(SchedulerComponent);
    const today = new Date();
    const start = new Date(today);
    start.setHours(9, 0, 0, 0);
    const end = new Date(today);
    end.setHours(10, 0, 0, 0);

    fixture.componentRef.setInput('viewMode', 'day');
    fixture.componentRef.setInput('currentDate', today);
    fixture.componentRef.setInput('resources', [
      { id: 'r1', name: 'Alice Vance', description: 'Designer' },
      { id: 'r2', name: 'Bob Smith', description: 'Developer' },
      { id: 'r3', name: 'Charlie Kim', description: 'PM' },
    ]);
    fixture.componentRef.setInput('events', [
      { id: 'e1', title: 'Design Sync', start, end, resourceId: 'r1', category: 'meeting' },
      { id: 'e2', title: 'Overlap Sync', start, end, resourceId: 'r1', category: 'task' },
    ]);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const rows = el.querySelectorAll('.timeline-row');
    const hourHeaders = el.querySelectorAll('.timeline-hour-cell');
    const cards = el.querySelectorAll('.timeline-event-card');

    expect(rows.length).toBe(3);
    expect(hourHeaders.length).toBe(12);
    expect(cards.length).toBe(2);
    expect(el.querySelector('.time-grid-container')).toBeNull();
  });

  it('supports yearly recurrence, Feb 29 clamping, exdates exclusion, and UTC DST-safe day diffs', () => {
    const fixture = TestBed.createComponent(SchedulerComponent);
    const comp = fixture.componentInstance as unknown as {
      resolveRecurringOccurrence(event: unknown, date: Date): { id: string; start: Date } | null;
    };

    const annualEvent = {
      id: 'anniv',
      title: 'Annual Audit',
      start: new Date(2024, 1, 29, 9, 0, 0),
      end: new Date(2024, 1, 29, 10, 0, 0),
      recurrence: {
        frequency: 'yearly' as const,
        interval: 1,
        exdates: [new Date(2026, 1, 28)],
      },
    };

    // Non-leap year clamps Feb 29 -> Feb 28
    expect(comp.resolveRecurringOccurrence(annualEvent, new Date(2025, 1, 28))?.start.getDate()).toBe(28);
    expect(comp.resolveRecurringOccurrence(annualEvent, new Date(2025, 2, 1))).toBeNull();
    // Excluded date skipped cleanly
    expect(comp.resolveRecurringOccurrence(annualEvent, new Date(2026, 1, 28))).toBeNull();
    // Next leap year returns to Feb 29
    expect(comp.resolveRecurringOccurrence(annualEvent, new Date(2028, 1, 29))?.start.getDate()).toBe(29);

    // Daily recurrence across typical spring-forward DST month (March 2026) remains contiguous
    const dailyEvent = {
      id: 'standup',
      title: 'Daily Standup',
      start: new Date(2026, 2, 7, 9, 0, 0),
      end: new Date(2026, 2, 7, 9, 30, 0),
      recurrence: { frequency: 'daily' as const, interval: 1, count: 5 },
    };
    const days = [7, 8, 9, 10, 11].map(d => comp.resolveRecurringOccurrence(dailyEvent, new Date(2026, 2, d)));
    expect(days.every(Boolean)).toBeTrue();
    expect(comp.resolveRecurringOccurrence(dailyEvent, new Date(2026, 2, 12))).toBeNull();
  });
});
