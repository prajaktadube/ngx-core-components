import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TourOverlayComponent } from './tour-overlay.component';

describe('TourOverlayComponent', () => {
  let fixture: ComponentFixture<TourOverlayComponent>;
  let component: TourOverlayComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TourOverlayComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(TourOverlayComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders active step metadata and invokes next/prev/close callbacks', () => {
    let nextCount = 0;
    let prevCount = 0;
    let closeCount = 0;
    component.onNextCallback = () => nextCount++;
    component.onPrevCallback = () => prevCount++;
    component.onCloseCallback = () => closeCount++;

    component.totalSteps.set(2);
    component.activeIndex.set(0);
    component.step.set({ id: 's1', target: '#demo', title: 'Welcome', content: 'First step' });
    fixture.detectChanges();

    expect(component.isLastStep()).toBeFalse();
    expect(component.stepLabel()).toBe('1 / 2');
    expect(fixture.nativeElement.textContent).toContain('Welcome');

    component.onNext();
    component.onPrev();
    component.onBackdropClick();
    expect(nextCount).toBe(1);
    expect(prevCount).toBe(1);
    expect(closeCount).toBe(1);

    component.activeIndex.set(1);
    expect(component.isLastStep()).toBeTrue();
    component.onDocumentKeydown(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closeCount).toBe(2);
  });
});
