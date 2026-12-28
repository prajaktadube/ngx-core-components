import { TestBed } from '@angular/core/testing';
import { GridExportService } from './grid-export.service';

describe('GridExportService', () => {
  let service: GridExportService;

  beforeEach(() => {
    // Spy on window.open and window.alert to prevent PDF exports from freezing test runs
    spyOn(window, 'open').and.returnValue({
      document: {
        write: () => {},
        close: () => {},
      },
    } as any);
    spyOn(window, 'alert').and.stub();

    TestBed.configureTestingModule({
      providers: [GridExportService],
    });
    service = TestBed.inject(GridExportService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('prints only the grid table inside an isolated hidden iframe without calling window.print', () => {
    const winPrintSpy = spyOn(window, 'print').and.stub();
    jasmine.clock().install();
    try {
      service.printTable(
        [
          { name: 'Alice', salary: 120000, trend: [1, 2, 3] },
          { name: 'Bob', salary: 95000, trend: [2, 3, 4] },
        ],
        [
          { field: 'name', title: 'Name' },
          { field: 'salary', title: 'Salary', align: 'right' },
          { field: 'trend', title: 'Trend', columnType: 'sparkline' },
        ],
        'Employees'
      );
      const iframe = document.body.querySelector('iframe[aria-hidden="true"]') as HTMLIFrameElement;
      expect(iframe).not.toBeNull();
      const html = iframe.contentDocument?.body.innerHTML ?? '';
      expect(html).toContain('Alice');
      expect(html).toContain('120000');
      expect(html).not.toContain('Trend');
      expect(winPrintSpy).not.toHaveBeenCalled();
      const framePrintSpy = spyOn(iframe.contentWindow!, 'print').and.stub();
      jasmine.clock().tick(150);
      expect(framePrintSpy).toHaveBeenCalled();
      jasmine.clock().tick(1100);
      expect(document.body.querySelector('iframe[aria-hidden="true"]')).toBeNull();
    } finally {
      jasmine.clock().uninstall();
    }
  });
});
