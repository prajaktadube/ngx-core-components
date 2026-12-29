import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SliderComponent } from './slider.component';

describe('SliderComponent', () => {
  let fixture: ComponentFixture<SliderComponent>;
  let component: SliderComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SliderComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(SliderComponent);
    component = fixture.componentInstance;
  });

  it('renders single slider rail, fill bar, ticks, and emits clamped values', () => {
    fixture.componentRef.setInput('label', 'Volume');
    fixture.componentRef.setInput('initialValue', 40);
    fixture.componentRef.setInput('showTicks', true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.slider-rail')).not.toBeNull();
    expect(component.pct()).toBe(40);
    expect(fixture.nativeElement.textContent).toContain('50'); // midpoint

    let emitted = -1;
    component.valueChange.subscribe(v => (emitted = v));
    const inputEl = fixture.nativeElement.querySelector('input[type="range"]') as HTMLInputElement;
    inputEl.value = '75';
    inputEl.dispatchEvent(new Event('input'));
    expect(emitted).toBe(75);
    expect(component.pct()).toBe(75);
  });

  it('renders dual-thumb range slider and prevents thumbs from crossing', () => {
    fixture.componentRef.setInput('range', true);
    fixture.componentRef.setInput('min', 0);
    fixture.componentRef.setInput('max', 100);
    fixture.componentRef.setInput('step', 5);
    fixture.componentRef.setInput('initialLow', 25);
    fixture.componentRef.setInput('initialHigh', 75);
    fixture.detectChanges();

    expect(component.lowPct()).toBe(25);
    expect(component.highPct()).toBe(25);

    const lowInput = fixture.nativeElement.querySelector('.slider-low') as HTMLInputElement;
    lowInput.value = '90';
    lowInput.dispatchEvent(new Event('input'));
    expect(component.low()).toBe(70); // clamped to high - step

    const highInput = fixture.nativeElement.querySelector('.slider-high') as HTMLInputElement;
    highInput.value = '40';
    highInput.dispatchEvent(new Event('input'));
    expect(component.high()).toBe(75); // clamped to low + step
  });
});
