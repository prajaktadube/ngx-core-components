import { TestBed } from '@angular/core/testing';
import { provideNgxI18n } from 'ngx-core-components/i18n';
import { DataGridComponent, GridColumnDef } from './data-grid.component';
import { GridClipboardService } from './services/grid-clipboard.service';
import { applyFilterExpression } from './utils/grid-filter.util';
import { computeAggregate, computeStatusBarAggregates } from './utils/grid-aggregate.util';
import { computeVirtualColumnSlice } from './utils/grid-view.util';
import { GridVirtualizationService } from './services/grid-virtualization.service';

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

  it('applies filter expressions and treats an empty checklist selection as no matches', () => {
    const fixture = TestBed.createComponent(DataGridComponent<SampleRow>);
    fixture.componentRef.setInput('columns', [
      { field: 'name', title: 'Name' },
      { field: 'salary', title: 'Salary' },
    ]);
    fixture.componentRef.setInput('data', [
      { id: 1, name: 'Alice', role: 'Dev', salary: 100 },
      { id: 2, name: 'Bob', role: 'QA', salary: 90 },
    ]);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('filterExpression', {
      operator: 'AND',
      conditions: [{ field: 'salary', type: 'gte', value: 100 }],
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.flatRenderedRows().map(row => row.name)).toEqual(['Alice']);

    fixture.componentInstance.filterStates.set(
      new Map([['name', { field: 'name', value: '', operator: 'in', selectedValues: [] }]])
    );
    fixture.detectChanges();
    expect(fixture.componentInstance.flatRenderedRows()).toEqual([]);
  });

  it('keeps client sorting active when filtering is configured for the server', () => {
    const fixture = TestBed.createComponent(DataGridComponent<SampleRow>);
    fixture.componentRef.setInput('columns', [{ field: 'name', title: 'Name', sortable: true }]);
    fixture.componentRef.setInput('data', [
      { id: 1, name: 'Zoe', role: 'Dev', salary: 100 },
      { id: 2, name: 'Amy', role: 'QA', salary: 90 },
    ]);
    fixture.componentRef.setInput('filterMode', 'server');
    fixture.componentRef.setInput('sortMode', 'client');
    fixture.detectChanges();
    fixture.componentInstance.sortStates.set([{ field: 'name', dir: 'asc' }]);
    fixture.detectChanges();

    expect(fixture.componentInstance.flatRenderedRows().map(row => row.name)).toEqual(['Amy', 'Zoe']);
  });

  it('renders pinned rows and expands nested tree data', () => {
    interface TreeRow {
      id: string;
      name: string;
      children?: TreeRow[];
    }

    const root: TreeRow = {
      id: 'root',
      name: 'Root',
      children: [{ id: 'child', name: 'Child' }],
    };
    const fixture = TestBed.createComponent(DataGridComponent<TreeRow>);
    fixture.componentRef.setInput('columns', [{ field: 'name', title: 'Name' }]);
    fixture.componentRef.setInput('data', [root]);
    fixture.componentRef.setInput('pinnedTopRows', [{ id: 'top', name: 'Pinned top' }]);
    fixture.componentRef.setInput('pinnedBottomRows', [{ id: 'bottom', name: 'Pinned bottom' }]);
    fixture.componentRef.setInput('treeData', { childrenField: 'children' });
    fixture.componentRef.setInput('pageSize', 10);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    expect(fixture.nativeElement.textContent).toContain('Pinned top');
    expect(fixture.nativeElement.textContent).toContain('Pinned bottom');
    expect(component.flatRenderedRows().map(row => row.name)).toEqual(['Root']);

    component.toggleTreeRow(root);
    fixture.detectChanges();
    expect(component.flatRenderedRows().map(row => row.name)).toEqual(['Root', 'Child']);
    expect(component.getTreeLevel(root.children![0])).toBe(1);
  });

  it('requests unloaded tree children when a declared parent is expanded', () => {
    interface TreeRow {
      id: string;
      name: string;
      hasChildren: boolean;
      children?: TreeRow[];
    }

    const root: TreeRow = { id: 'lazy-root', name: 'Lazy root', hasChildren: true };
    const fixture = TestBed.createComponent(DataGridComponent<TreeRow>);
    fixture.componentRef.setInput('columns', [{ field: 'name', title: 'Name' }]);
    fixture.componentRef.setInput('data', [root]);
    fixture.componentRef.setInput('treeData', {
      childrenField: 'children',
      hasChildrenField: 'hasChildren',
    });
    fixture.detectChanges();

    const component = fixture.componentInstance;
    const requestSpy = jasmine.createSpy('treeChildrenRequested');
    component.treeChildrenRequested.subscribe(requestSpy);

    component.toggleTreeRow(root);
    expect(component.isTreeExpanded(root)).toBeTrue();
    expect(requestSpy).toHaveBeenCalledWith(root);

    const child: TreeRow = { id: 'lazy-child', name: 'Loaded child', hasChildren: false };
    fixture.componentRef.setInput('data', [{ ...root, children: [child] }]);
    fixture.detectChanges();
    expect(component.flatRenderedRows().map(row => row.name)).toEqual(['Lazy root', 'Loaded child']);
  });

  it('requests infinite-scroll blocks once per data length', () => {
    const fixture = TestBed.createComponent(DataGridComponent<SampleRow>);
    fixture.componentRef.setInput('columns', [{ field: 'name', title: 'Name' }]);
    fixture.componentRef.setInput('data', [{ id: 1, name: 'Alice', role: 'Dev', salary: 100 }]);
    fixture.componentRef.setInput('infiniteScroll', true);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const loadSpy = jasmine.createSpy('infiniteScrollLoad');
    component.infiniteScrollLoad.subscribe(loadSpy);
    const event = {
      target: { scrollTop: 0, scrollLeft: 0, clientHeight: 100, clientWidth: 200, scrollHeight: 100 },
    } as unknown as Event;

    component.onViewportScroll(event);
    component.onViewportScroll(event);
    expect(loadSpy).toHaveBeenCalledTimes(1);
    expect(loadSpy).toHaveBeenCalledWith(
      jasmine.objectContaining({ startRow: 1, endRow: 11, sortModel: [], filterModel: [], groupModel: [] })
    );

    fixture.componentRef.setInput('data', [
      { id: 1, name: 'Alice', role: 'Dev', salary: 100 },
      { id: 2, name: 'Bob', role: 'QA', salary: 90 },
    ]);
    fixture.detectChanges();
    component.onViewportScroll(event);
    expect(loadSpy).toHaveBeenCalledTimes(2);
  });

  it('preserves comma-containing clipboard values and excludes blanks and booleans from numeric aggregates', () => {
    const clipboard = new GridClipboardService();
    expect(clipboard.parseClipboardText('Acme, Inc.')).toEqual([['Acme, Inc.']]);
    expect(computeAggregate([{ value: null }, { value: '' }, { value: false }, { value: 2 }], 'value', 'sum')).toBe(2);
    expect(computeStatusBarAggregates([null, '', false, 2])).toEqual({
      count: 4,
      sum: 2,
      average: 2,
      min: 2,
      max: 2,
    });
  });

  it('matches date ranges and virtualizes columns after pinned columns', () => {
    const rows = [
      { created: '2024-01-15', score: 1 },
      { created: '2024-03-15', score: 2 },
    ];
    expect(
      applyFilterExpression(rows, {
        operator: 'AND',
        conditions: [{ field: 'created', type: 'between', value: '2024-02-01', valueTo: '2024-04-01' }],
      })
    ).toEqual([rows[1]]);

    const columns = [
      { field: 'left', title: 'Left', width: 80, pinned: 'left' as const },
      ...Array.from({ length: 10 }, (_, index) => ({
        field: `column-${index}`,
        title: `Column ${index}`,
        width: 100,
      })),
      { field: 'right', title: 'Right', width: 80, pinned: 'right' as const },
    ];
    const slice = computeVirtualColumnSlice(columns, {}, 550, 300);
    expect(slice.columns[0].field).toBe('left');
    expect(slice.columns[slice.columns.length - 1].field).toBe('right');
    expect(slice.leftSpacerWidth).toBeGreaterThan(0);
  });

  it('uses reactive variable row heights with a virtual row buffer', () => {
    const virtualization = new GridVirtualizationService();
    virtualization.totalRows.set(10);
    virtualization.rowHeight.set(10);
    virtualization.rowBuffer.set(1);
    virtualization.useVariableHeight.set(true);
    virtualization.setRowHeight(0, 20);
    virtualization.scrollTop.set(50);

    expect(virtualization.startRowIndex()).toBe(3);
    virtualization.setRowHeight(1, 25);
    expect(virtualization.startRowIndex()).toBe(1);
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
