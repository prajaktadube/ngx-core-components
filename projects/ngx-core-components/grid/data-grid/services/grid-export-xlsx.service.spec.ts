import { TestBed } from '@angular/core/testing';
import { GridExportXlsxService } from './grid-export-xlsx.service';
import type { GridColumnDef } from '../models';

describe('GridExportXlsxService', () => {
  let service: GridExportXlsxService;

  const cols: GridColumnDef<Record<string, unknown>>[] = [
    { field: 'name', title: 'Name', columnType: 'text' },
    { field: 'dept', title: 'Department', columnType: 'text' },
    { field: 'salary', title: 'Salary', columnType: 'number' },
    { field: 'joined', title: 'Joined', columnType: 'date' },
    { field: 'active', title: 'Active', columnType: 'boolean' },
  ];

  const rows: Record<string, unknown>[] = [
    { name: 'Alice & Co', dept: 'Eng/Core', salary: 120000, joined: new Date(2026, 0, 5), active: true },
    { name: '=Formula', dept: '', salary: 95000, joined: new Date(2026, 2, 10), active: false },
    { name: 'Bob', dept: 'Eng/Core', salary: 110000, joined: null, active: true },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [GridExportXlsxService] });
    service = TestBed.inject(GridExportXlsxService);
  });

  it('builds single-sheet and multi-sheet grouped .xlsx blobs', () => {
    const createSpy = spyOn(URL, 'createObjectURL').and.returnValue('blob:mock');
    spyOn(URL, 'revokeObjectURL');
    const clickSpy = spyOn(HTMLAnchorElement.prototype, 'click');

    // Empty data no-op
    service.exportToXlsx([], cols);
    expect(createSpy).not.toHaveBeenCalled();

    // Single sheet with title, footer, freeze header, autofilter
    service.exportToXlsx(rows, cols, 'single.xlsx', {
      sheetName: 'Report',
      title: 'Team Report',
      includeFooter: true,
      freezeHeader: true,
      autoFilter: true,
    });
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    const firstBlob = createSpy.calls.mostRecent().args[0] as Blob;
    expect(firstBlob.type).toBe('application/zip');
    expect(firstBlob.size).toBeGreaterThan(200);

    // Multi-sheet grouped export (covers sanitizeSheetName + '(Blank)')
    service.exportToXlsx(rows, cols, 'grouped.xlsx', {
      groupBy: { field: 'dept', dir: 'asc' },
      freezeHeader: false,
      autoFilter: false,
    });
    expect(createSpy).toHaveBeenCalledTimes(2);
    const secondBlob = createSpy.calls.mostRecent().args[0] as Blob;
    expect(secondBlob.size).toBeGreaterThan(firstBlob.size * 0.5);
  });

  it('handles PDF export when popup is blocked and when window opens', () => {
    const warnSpy = spyOn(console, 'warn');
    const openSpy = spyOn(window, 'open').and.returnValue(null);

    service.exportToPdf([], cols);
    expect(openSpy).not.toHaveBeenCalled();

    service.exportToPdf(rows, cols, { title: 'Blocked Test' });
    expect(warnSpy).toHaveBeenCalled();

    const docWrite = jasmine.createSpy('write');
    const docClose = jasmine.createSpy('close');
    const printSpy = jasmine.createSpy('print');
    openSpy.and.returnValue({
      document: { open: jasmine.createSpy('open'), write: docWrite, close: docClose },
      print: printSpy,
      focus: jasmine.createSpy('focus'),
    } as unknown as Window);

    service.exportToPdf(rows, cols, {
      title: 'Payroll <2026>',
      orientation: 'portrait',
      pageSize: 'Letter',
      showPageNumbers: true,
      showDate: true,
    });
    expect(docWrite).toHaveBeenCalled();
    const html = docWrite.calls.mostRecent().args[0] as string;
    expect(html).toContain('Payroll &lt;2026&gt;');
    expect(docClose).toHaveBeenCalled();
  });
});
