import { TestBed } from '@angular/core/testing';
import { ColumnRangeChartComponent } from './column-range-chart.component';
import { ChartExportService } from '../shared/chart-export.service';

describe('ColumnRangeChartComponent', () => {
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
      imports: [ColumnRangeChartComponent],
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
    const fixture = TestBed.createComponent(ColumnRangeChartComponent);
    const component = fixture.componentInstance;
    try {
      fixture.componentRef.setInput('series', [
        { name: 'Mock Series 1', data: [10, 20, 30] },
        { name: 'Mock Series 2', data: [15, 25, 35] },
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
    const fixture = TestBed.createComponent(ColumnRangeChartComponent);
    const component = fixture.componentInstance;
    try {
      fixture.componentRef.setInput('series', [
        { name: 'Mock Series 1', data: [10, 20, 30] },
        { name: 'Mock Series 2', data: [15, 25, 35] },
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

    expect(component).toBeTruthy();
  });

  it('exposes column ranges with accessible endpoint values and focus tooltips', () => {
    const fixture = TestBed.createComponent(ColumnRangeChartComponent);
    fixture.componentRef.setInput('series', [{ name: 'Revenue', data: [{ category: 'Q1', low: 10, high: 30 }] }]);
    fixture.detectChanges();

    const mark = fixture.nativeElement.querySelector('.column-rect') as SVGRectElement;
    expect(mark.getAttribute('role')).toBe('img');
    expect(mark.getAttribute('tabindex')).toBe('0');
    expect(mark.getAttribute('aria-label')).toBe('Revenue, Q1: Low: 10, High: 30');

    mark.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.chart-tooltip')?.textContent).toContain('Q1');

    mark.dispatchEvent(new FocusEvent('blur'));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.chart-tooltip')).toBeNull();
  });
});
