import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CalendarHeatmapComponent, CalendarHeatmapData } from './calendar-heatmap.component';

describe('CalendarHeatmapComponent', () => {
  const sampleData: CalendarHeatmapData[] = [
    { date: '2026-01-01', value: 0 },
    { date: '2026-01-02', value: 4 },
    { date: '2026-01-03', value: 12 },
  ];

  let fixture: ComponentFixture<CalendarHeatmapComponent>;
  let component: CalendarHeatmapComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CalendarHeatmapComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(CalendarHeatmapComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('data', sampleData);
    fixture.detectChanges();
  });

  it('maps values to heatmap colors and emits cellClick', () => {
    const clicks: CalendarHeatmapData[] = [];
    component.cellClick.subscribe(e => clicks.push(e));

    expect(fixture.nativeElement.querySelector('svg')).not.toBeNull();
    expect(component.getColor(0)).toBe('#ebedf0');
    expect(component.getColor(12)).not.toBe('#ebedf0');
    expect(component.accessibleCellLabel(sampleData[1])).toContain('2026-01-02');

    component.onCellClick(sampleData[1]);
    expect(clicks).toEqual([sampleData[1]]);
  });
});
