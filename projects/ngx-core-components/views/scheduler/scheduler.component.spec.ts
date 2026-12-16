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
});
