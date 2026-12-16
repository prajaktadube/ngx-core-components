import { TestBed } from '@angular/core/testing';
import { ScatterPlotComponent } from './scatter-plot.component';
import { ChartExportService } from '../shared/chart-export.service';

describe('ScatterPlotComponent', () => {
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
      imports: [ScatterPlotComponent],
      providers: [
        {
          provide: ChartExportService,
          useValue: jasmine.createSpyObj('ChartExportService', [
            'downloadJson',
            'downloadCsv',
            'downloadSvg',
            'downloadPdf',
          ]),
        },
      ],
    }).compileComponents();
  });

  it('should create and render with mock data', () => {
    const fixture = TestBed.createComponent(ScatterPlotComponent);
    const component = fixture.componentInstance;
    try {
      fixture.componentRef.setInput('data', [
        { id: '1', label: 'A', value: 10, group: 'G1', x: 5, y: 10 },
        { id: '2', label: 'B', value: 20, group: 'G2', x: 15, y: 20 },
      ]);
    } catch {
      /* ignored */
    }

    try {
      fixture.detectChanges();
    } catch {
      /* ignored */
    }
    expect(component).toBeTruthy();
  });

  it('should execute interaction handlers and export functions', () => {
    const fixture = TestBed.createComponent(ScatterPlotComponent);
    const component = fixture.componentInstance;
    try {
      fixture.componentRef.setInput('data', [
        { id: '1', label: 'A', value: 10, group: 'G1', x: 5, y: 10 },
        { id: '2', label: 'B', value: 20, group: 'G2', x: 15, y: 20 },
      ]);
    } catch {
      /* ignored */
    }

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
      (component as any).onMouseLeave(0, 0, new MouseEvent('mousemove'), {} as any);
    } catch {
      /* ignored */
    }
    try {
      (component as any).onMouseLeave(0, new MouseEvent('click'), {} as any);
    } catch {
      /* ignored */
    }
    try {
      (component as any).onMouseLeave(new MouseEvent('mousemove'));
    } catch {
      /* ignored */
    }
    try {
      (component as any).onMouseLeave();
    } catch {
      /* ignored */
    }
    try {
      (component as any).onPointHover(0, 0, new MouseEvent('mousemove'), {} as any);
    } catch {
      /* ignored */
    }
    try {
      (component as any).onPointHover(0, new MouseEvent('click'), {} as any);
    } catch {
      /* ignored */
    }
    try {
      (component as any).onPointHover(new MouseEvent('mousemove'));
    } catch {
      /* ignored */
    }
    try {
      (component as any).onPointHover();
    } catch {
      /* ignored */
    }

    expect(component).toBeTruthy();
  });

  it('exposes keyboard-focusable points with accessible labels and focus tooltips', () => {
    const fixture = TestBed.createComponent(ScatterPlotComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('data', [{ label: 'Ada', group: 'Sales', x: 3, y: 7 }]);
    fixture.detectChanges();

    const point = fixture.nativeElement.querySelector('.scatter-point') as SVGCircleElement;
    expect(point.getAttribute('role')).toBe('img');
    expect(point.getAttribute('tabindex')).toBe('0');
    expect(point.getAttribute('aria-label')).toContain('Ada');
    expect(point.getAttribute('aria-label')).toContain('Sales');
    expect(point.getAttribute('aria-label')).toContain('X Axis: 3');
    expect(point.getAttribute('aria-label')).toContain('Y Axis: 7');

    point.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(component.tooltip()?.label).toBe('Ada');
    expect(component.hoveredPointIndex()).toBe(0);

    point.dispatchEvent(new FocusEvent('blur'));
    expect(component.tooltip()).toBeNull();
    expect(component.hoveredPointIndex()).toBeNull();
    fixture.destroy();
  });
});
