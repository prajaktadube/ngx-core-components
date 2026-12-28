import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DonutRing, NestedDonutChartComponent } from './nested-donut-chart.component';

describe('NestedDonutChartComponent', () => {
  const rings: DonutRing[] = [
    {
      name: 'Outer',
      data: [
        { label: 'Web', value: 60 },
        { label: 'Mobile', value: 40 },
      ],
    },
    {
      name: 'Inner',
      data: [
        { label: 'New', value: 30 },
        { label: 'Returning', value: 70 },
      ],
    },
  ];

  let fixture: ComponentFixture<NestedDonutChartComponent>;
  let component: NestedDonutChartComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NestedDonutChartComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(NestedDonutChartComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('rings', rings);
    fixture.componentRef.setInput('centerTitle', 'Total');
    fixture.componentRef.setInput('centerValue', '100');
    fixture.detectChanges();
  });

  it('renders concentric donut SVG rings and emits sliceClick', () => {
    const clicked: { ring: string; label: string; value: number }[] = [];
    component.sliceClick.subscribe(e => clicked.push(e));

    expect(fixture.nativeElement.querySelector('svg')).not.toBeNull();
    expect(component.getArcPath(0, Math.PI, 40, 70)).toContain('A');
    expect(component.accessibleSliceLabel('Outer', 'Web', 60)).toContain('Web');

    component.onSliceClick('Outer', { label: 'Web', value: 60 });
    expect(clicked).toEqual([{ ring: 'Outer', label: 'Web', value: 60 }]);
  });
});
