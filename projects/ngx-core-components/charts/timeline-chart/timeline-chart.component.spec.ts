import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TimelineChartComponent, TimelineEvent } from './timeline-chart.component';

describe('TimelineChartComponent', () => {
  const sampleEvents: TimelineEvent[] = [
    {
      id: '1',
      title: 'Kickoff',
      category: 'Plan',
      startDate: '2026-01-01',
      endDate: '2026-01-05',
      status: 'completed',
    },
    { id: '2', title: 'Release', category: 'Ship', startDate: '2026-01-10', status: 'in-progress' },
  ];

  let fixture: ComponentFixture<TimelineChartComponent>;
  let component: TimelineChartComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TimelineChartComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(TimelineChartComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('events', sampleEvents);
    fixture.detectChanges();
  });

  it('renders SVG timeline marks and formats accessible labels', () => {
    expect(fixture.nativeElement.querySelector('svg')).not.toBeNull();
    expect(component.accessibleEventLabel(sampleEvents[0])).toContain('Kickoff');
    expect(component.getDiamondPath(10, 10, 5)).toContain('M');
    expect(component.formatDate('2026-01-01')).toBeTruthy();
  });
});
