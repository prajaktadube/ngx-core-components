import { TestBed } from '@angular/core/testing';
import { provideNgxI18n } from 'ngx-core-components/i18n';
import { DataGridComponent, GridColumnDef } from './data-grid.component';

interface SampleRow {
  id: number;
  name: string;
  role: string;
  salary: number;
}

describe('DataGridComponent power features (virtualization, range/paste, undo/redo)', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DataGridComponent],
      providers: [provideNgxI18n({})],
    }).compileComponents();
  });

  it('supports horizontal column virtualization while preserving pinned columns', () => {
    const columns: GridColumnDef<Record<string, unknown>>[] = [
      { field: 'id', title: 'ID', width: 80, pinned: 'left' },
      ...Array.from({ length: 18 }, (_, i) => ({
        field: `col${i}`,
        title: `Column ${i}`,
        width: 150,
      })),
    ];
    const rows = Array.from({ length: 5 }, (_, r) => {
      const row: Record<string, unknown> = { id: r + 1 };
      for (let c = 0; c < 18; c++) row[`col${c}`] = `R${r}C${c}`;
      return row;
    });

    const fixture = TestBed.createComponent(DataGridComponent<Record<string, unknown>>);
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('data', rows);
    fixture.componentRef.setInput('virtualColumnScroll', true);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    comp.viewportWidth.set(450);
    comp.scrollLeft.set(600);
    fixture.detectChanges();

    const win = comp.virtualColumnWindow();
    expect(win.columns[0].field).toBe('id');
    expect(win.columns.length).toBeLessThan(columns.length);
    expect(win.leftSpacerWidth).toBeGreaterThan(0);
    expect(win.rightSpacerWidth).toBeGreaterThan(0);
  });

  it('supports Shift+Click / Shift+Arrow range selection, TSV paste, and undo/redo history', () => {
    const columns: GridColumnDef<SampleRow>[] = [
      { field: 'id', title: 'ID', width: 70 },
      { field: 'name', title: 'Name', editable: true },
      { field: 'role', title: 'Role', editable: true },
      { field: 'salary', title: 'Salary', editable: true },
    ];
    const rows: SampleRow[] = [
      { id: 1, name: 'Alice', role: 'Dev', salary: 100 },
      { id: 2, name: 'Bob', role: 'QA', salary: 90 },
    ];

    const fixture = TestBed.createComponent(DataGridComponent<SampleRow>);
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('data', rows);
    fixture.componentRef.setInput('cellSelection', true);
    fixture.componentRef.setInput('keyboardNavigation', true);
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    const pasteSpy = jasmine.createSpy('cellPaste');
    const historySpy = jasmine.createSpy('editHistoryChange');
    comp.cellPaste.subscribe(pasteSpy);
    comp.editHistoryChange.subscribe(historySpy);

    comp.onCellMouseDown(new MouseEvent('mousedown', { button: 0 }), rows[0], 'name');
    comp.onCellMouseDown(new MouseEvent('mousedown', { button: 0, shiftKey: true }), rows[1], 'role');
    expect(comp.getSelectedCellsText()).toBe('Alice\tDev\nBob\tQA');

    const pastedCount = comp.pasteFromText('Alicia\tStaff\t150\nBobby\tLead\t140');
    expect(pastedCount).toBe(6);
    expect(rows[0].name).toBe('Alicia');
    expect(rows[0].salary).toBe(150);
    expect(rows[1].role).toBe('Lead');
    expect(pasteSpy).toHaveBeenCalled();
    expect(comp.canUndo()).toBeTrue();

    expect(comp.undoEdit()).toBeTrue();
    expect(rows[1].role).toBe('QA');
    expect(comp.canRedo()).toBeTrue();
    expect(historySpy).toHaveBeenCalledWith(jasmine.objectContaining({ action: 'undo', index: 1 }));

    expect(comp.redoEdit()).toBeTrue();
    expect(rows[1].role).toBe('Lead');
    expect(historySpy).toHaveBeenCalledWith(jasmine.objectContaining({ action: 'redo', index: 1 }));
  });
});
