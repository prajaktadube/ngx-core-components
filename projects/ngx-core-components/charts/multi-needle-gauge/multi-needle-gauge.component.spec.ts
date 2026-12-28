import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GaugeNeedle, MultiNeedleGaugeComponent } from './multi-needle-gauge.component';

describe('MultiNeedleGaugeComponent', () => {
  const sampleNeedles: GaugeNeedle[] = [
    { label: 'Actual', value: 72, color: '#2563eb', type: 'needle' },
    { label: 'Target', value: 85, color: '#16a34a', type: 'target-line' },
  ];

  let fixture: ComponentFixture<MultiNeedleGaugeComponent>;
  let component: MultiNeedleGaugeComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MultiNeedleGaugeComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(MultiNeedleGaugeComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('needles', sampleNeedles);
    fixture.componentRef.setInput('units', '%');
    fixture.componentRef.setInput('thresholds', [
      { value: 50, color: '#ef4444' },
      { value: 100, color: '#22c55e' },
    ]);
    fixture.detectChanges();
  });

  it('renders SVG gauge and exposes accessible needle labels', () => {
    expect(fixture.nativeElement.querySelector('svg')).not.toBeNull();
    expect(component.accessibleNeedleLabel(sampleNeedles[0])).toContain('Actual');
    expect(component.accessibleNeedleLabel(sampleNeedles[0])).toContain('72');
  });
});
