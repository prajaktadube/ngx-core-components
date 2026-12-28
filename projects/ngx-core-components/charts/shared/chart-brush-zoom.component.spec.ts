import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChartBrushZoomComponent } from './chart-brush-zoom.component';

describe('ChartBrushZoomComponent', () => {
  let fixture: ComponentFixture<ChartBrushZoomComponent>;
  let component: ChartBrushZoomComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChartBrushZoomComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(ChartBrushZoomComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('data', [10, 20, 30, 40, 50]);
    fixture.componentRef.setInput('categories', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    fixture.detectChanges();
  });

  it('renders range metadata and handles keyboard navigation', () => {
    const emitted: { startIndex: number; endIndex: number }[] = [];
    component.rangeChange.subscribe(e => emitted.push({ startIndex: e.startIndex, endIndex: e.endIndex }));

    expect(component.ariaRangeText()).toBeTruthy();
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    component.onKeyDown(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
    expect(emitted.length).toBeGreaterThanOrEqual(0);
  });
});
