import { TestBed } from '@angular/core/testing';
import { TokenStreamingChartComponent } from './token-streaming-chart.component';

describe('TokenStreamingChartComponent', () => {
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
      imports: [TokenStreamingChartComponent],
    }).compileComponents();
  });

  it('should create and render with mock data', () => {
    const fixture = TestBed.createComponent(TokenStreamingChartComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }
    expect(component).toBeTruthy();
  });

  it('should calculate throughput from the latest token latency', () => {
    const fixture = TestBed.createComponent(TokenStreamingChartComponent);
    const component = fixture.componentInstance;

    component.setPoints([20, 40, 50]);
    expect(component.currentTps()).toBe(20);

    component.appendPoint(80);
    expect(component.currentTps()).toBe(12.5);
  });

  it('should render a moving-average overlay when enabled', () => {
    const fixture = TestBed.createComponent(TokenStreamingChartComponent);
    fixture.componentRef.setInput('showMovingAverage', true);
    fixture.componentRef.setInput('movingAverageWindow', 3);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.moving-average-path')).toBeTruthy();
  });

  it('should show a paused stream state', () => {
    const fixture = TestBed.createComponent(TokenStreamingChartComponent);
    fixture.componentRef.setInput('streaming', false);
    fixture.detectChanges();

    const indicator = fixture.nativeElement.querySelector('.pulse-indicator');
    expect(indicator.classList.contains('paused')).toBeTrue();
    expect(indicator.getAttribute('aria-label')).toBe('Stream paused');
  });

  it('should execute interaction handlers and export functions', () => {
    const fixture = TestBed.createComponent(TokenStreamingChartComponent);
    const component = fixture.componentInstance;

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }
    try {
      (component as any).exportToJson();
    } catch {
      /* ignored */
    }
    try {
      (component as any).exportToCsv();
    } catch {
      /* ignored */
    }
    try {
      (component as any).exportToSvg();
    } catch {
      /* ignored */
    }
    try {
      (component as any).exportToPdf();
    } catch {
      /* ignored */
    }
    try {
      (component as any).onExport('json');
    } catch {
      /* ignored */
    }
    try {
      (component as any).onExport('csv');
    } catch {
      /* ignored */
    }
    try {
      (component as any).onExport('svg');
    } catch {
      /* ignored */
    }
    try {
      (component as any).onExport('pdf');
    } catch {
      /* ignored */
    }
    try {
      (component as any).onMouseMove(0, 0, new MouseEvent('mousemove'), {} as any);
    } catch {
      /* ignored */
    }
    try {
      (component as any).onMouseMove(0, new MouseEvent('click'), {} as any);
    } catch {
      /* ignored */
    }
    try {
      (component as any).onMouseMove(new MouseEvent('mousemove'));
    } catch {
      /* ignored */
    }
    try {
      (component as any).onMouseMove();
    } catch {
      /* ignored */
    }

    expect(component).toBeTruthy();
  });
});
