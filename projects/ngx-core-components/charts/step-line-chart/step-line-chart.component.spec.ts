import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StepLineChartComponent } from './step-line-chart.component';

describe('StepLineChartComponent', () => {
  let fixture: ComponentFixture<StepLineChartComponent>;
  let component: StepLineChartComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StepLineChartComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(StepLineChartComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('categories', ['Q1', 'Q2', 'Q3']);
    fixture.componentRef.setInput('series', [{ name: 'Revenue', data: [10, 25, 18] }]);
    fixture.detectChanges();
  });

  it('generates SVG step paths for before, after, and middle modes', () => {
    expect(fixture.nativeElement.querySelector('svg')).not.toBeNull();
    const afterPath = component.stepPath([
      [0, 10],
      [50, 25],
      [100, 18],
    ]);
    expect(afterPath).toContain('M');

    fixture.componentRef.setInput('stepMode', 'before');
    fixture.detectChanges();
    expect(component.linePath({ name: 'Revenue', data: [10, 25, 18] })).toContain('M');

    fixture.componentRef.setInput('stepMode', 'middle');
    fixture.detectChanges();
    expect(component.areaPath({ name: 'Revenue', data: [10, 25, 18] })).toContain('Z');
  });
});
