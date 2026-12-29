import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  type SpreadsheetCell,
  type SpreadsheetSheet,
  colIndexToLabel,
  computeRangeStats,
  evaluateSheetCell,
  expandCellRange,
  parseTsv,
  sheetToCsv,
  shiftFormulaRefs,
} from './spreadsheet-formula.util';
import { SpreadsheetComponent } from './spreadsheet.component';

describe('Spreadsheet formula engine & component', () => {
  it('converts column indices and expands cell ranges', () => {
    expect(colIndexToLabel(0)).toBe('A');
    expect(colIndexToLabel(25)).toBe('Z');
    expect(colIndexToLabel(26)).toBe('AA');
    expect(expandCellRange('A1', 'B2')).toEqual(['A1', 'B1', 'A2', 'B2']);
  });

  it('evaluates SUM, AVG, MIN, MAX, IF, ROUND, arithmetic, and detects cycles/div-by-zero', () => {
    const cells: Record<string, SpreadsheetCell> = {
      A1: { raw: '10' },
      A2: { raw: '20' },
      A3: { raw: '30' },
      B1: { raw: '=SUM(A1:A3)' },
      B2: { raw: '=AVG(A1:A3)' },
      B3: { raw: '=IF(B1>50, "Over", "Under")' },
      C1: { raw: '=ROUND(B1 / 7, 2)' },
      C2: { raw: '=10 / 0' },
      D1: { raw: '=D2 + 1' },
      D2: { raw: '=D1 + 1' },
    };

    expect(evaluateSheetCell('B1', cells)).toBe(60);
    expect(evaluateSheetCell('B2', cells)).toBe(20);
    expect(evaluateSheetCell('B3', cells)).toBe('Over');
    expect(evaluateSheetCell('C1', cells)).toBe(8.57);
    expect(evaluateSheetCell('C2', cells)).toBe('#DIV/0!');
    expect(evaluateSheetCell('D1', cells)).toBe('#CYCLE!');

    const stats = computeRangeStats(['A1', 'A2', 'A3'], cells);
    expect(stats.sum).toBe(60);
    expect(stats.avg).toBe(20);
    expect(stats.min).toBe(10);
    expect(stats.max).toBe(30);
  });

  it('manages sheets, formatting, undo/redo, and CSV export in SpreadsheetComponent', async () => {
    await TestBed.configureTestingModule({
      imports: [SpreadsheetComponent],
    }).compileComponents();

    const fixture: ComponentFixture<SpreadsheetComponent> = TestBed.createComponent(SpreadsheetComponent);
    const component = fixture.componentInstance;
    const initial: SpreadsheetSheet[] = [
      {
        id: 's1',
        name: 'Budget',
        rows: 5,
        cols: 3,
        cells: {
          A1: { raw: 'Item' },
          B1: { raw: 'Cost' },
          A2: { raw: 'Hosting' },
          B2: { raw: '120' },
          A3: { raw: 'Domain' },
          B3: { raw: '20' },
          B4: { raw: '=SUM(B2:B3)' },
        },
      },
    ];
    fixture.componentRef.setInput('sheets', initial);
    fixture.detectChanges();

    expect(component.getDisplayValue(1, 3)).toBe('140');
    expect(sheetToCsv(component.activeSheet())).toContain('Hosting,120');

    component.setCellRaw(1, 1, '200');
    expect(component.getDisplayValue(1, 3)).toBe('220');

    component.undo();
    expect(component.getDisplayValue(1, 3)).toBe('140');

    component.redo();
    expect(component.getDisplayValue(1, 3)).toBe('220');

    component.addSheet();
    expect(component.workSheets().length).toBe(2);
  });

  it('shifts relative formula references while preserving absolute $ refs', () => {
    expect(shiftFormulaRefs('=SUM($A1:B2)+C$3', 1, 2)).toBe('=SUM($A3:C4)+D$3');
    expect(parseTsv('a\tb\n1\t2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
  });

  it('supports copy/paste with relative formula shifting, cut, find/replace, and row/col insert/delete', async () => {
    await TestBed.configureTestingModule({
      imports: [SpreadsheetComponent],
    }).compileComponents();

    const fixture: ComponentFixture<SpreadsheetComponent> = TestBed.createComponent(SpreadsheetComponent);
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('sheets', [
      {
        id: 's1',
        name: 'Sales',
        rows: 6,
        cols: 4,
        cells: {
          A1: { raw: '10' },
          B1: { raw: '20' },
          A2: { raw: '=A1*2' },
        },
      },
    ]);
    fixture.detectChanges();

    // Copy A2 (=A1*2) and paste to B2 -> shifts to =B1*2 = 40
    component.activeCell.set({ col: 0, row: 1 });
    component.rangeEnd.set({ col: 0, row: 1 });
    component.copySelection();
    component.activeCell.set({ col: 1, row: 1 });
    component.rangeEnd.set({ col: 1, row: 1 });
    await component.pasteFromClipboard();
    expect(component.activeSheet().cells['B2']?.raw).toBe('=B1*2');
    expect(component.getDisplayValue(1, 1)).toBe('40');

    // TSV paste
    component.activeCell.set({ col: 0, row: 3 });
    component.applyTsvPaste('Alpha\t100\nBeta\t200');
    expect(component.getDisplayValue(0, 3)).toBe('Alpha');
    expect(component.getDisplayValue(1, 4)).toBe('200');

    // Find & Replace
    component.findQuery.set('Alpha');
    component.replaceText.set('Gamma');
    component.replaceAll();
    expect(component.getDisplayValue(0, 3)).toBe('Gamma');

    // Insert/delete row
    component.insertRowAt(0);
    expect(component.activeSheet().rows).toBe(7);
    expect(component.getDisplayValue(0, 1)).toBe('10');
    component.deleteRowAt(0);
    expect(component.activeSheet().rows).toBe(6);

    // Rename sheet
    component.startSheetRename(component.activeSheet());
    component.renameBuffer.set('Q1 Sales');
    component.commitSheetRename();
    expect(component.activeSheet().name).toBe('Q1 Sales');

    // Pasting beyond current bounds auto-expands sheet rows/cols and totalTableWidth
    const widthBefore = component.totalTableWidth();
    component.activeCell.set({ col: 2, row: 4 });
    component.applyTsvPaste('X1\tX2\tX3\nY1\tY2\tY3\nZ1\tZ2\tZ3');
    expect(component.activeSheet().cols).toBe(5);
    expect(component.activeSheet().rows).toBe(7);
    expect(component.totalTableWidth()).toBeGreaterThan(widthBefore);
    expect(component.getDisplayValue(4, 6)).toBe('Z3');

    // + Row and + Col focus the newly added empty row/column
    component.addColumn();
    expect(component.activeSheet().cols).toBe(6);
    expect(component.activeCell()).toEqual({ col: 5, row: 0 });
    component.addRow();
    expect(component.activeSheet().rows).toBe(8);
    expect(component.activeCell()).toEqual({ col: 0, row: 7 });
  });
});
