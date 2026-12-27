import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DataGridComponent } from './data-grid.component';
import { GridRemoteDataController } from './grid-data-source';
import { computeExtendedAggregate, evaluateGridFormula, isFormulaInput } from './utils/grid-formula.util';
import { buildMultiLevelGroups, collectAllGroupKeys, flattenGroupNodes } from './utils/grid-grouping.util';
import { applyRowTransaction } from './utils/grid-transaction.util';
import type { GridColumnDef } from './models';

interface TestItem {
  id: number;
  name: string;
  dept: string;
  city: string;
  salary: number;
  weight?: number;
  trend: number[];
}

describe('DataGrid Paid-Tier Enterprise Features', () => {
  const sampleRows: TestItem[] = [
    { id: 1, name: 'Alice', dept: 'Eng', city: 'NYC', salary: 100, weight: 2, trend: [10, 20, 30] },
    { id: 2, name: 'Bob', dept: 'Eng', city: 'Berlin', salary: 200, weight: 1, trend: [20, 15, 25] },
    { id: 3, name: 'Cara', dept: 'Sales', city: 'NYC', salary: 300, weight: 3, trend: [5, 10, 15] },
    { id: 4, name: 'Dan', dept: 'Eng', city: 'NYC', salary: 400, weight: 2, trend: [12, 18, 22] },
  ];

  const cols: GridColumnDef<TestItem>[] = [
    { field: 'name', title: 'Name', sortable: true, filterable: true },
    { field: 'dept', title: 'Dept', groupable: true },
    { field: 'city', title: 'City', groupable: true },
    { field: 'salary', title: 'Salary', columnType: 'number', aggregation: 'sum' },
    { field: 'trend', title: 'Trend', columnType: 'sparkline', sparklineConfig: { type: 'area' } },
  ];

  it('evaluates safe formulas and extended aggregates without eval()', () => {
    expect(isFormulaInput('=salary * 1.1')).toBeTrue();
    expect(isFormulaInput('hello')).toBeFalse();
    expect(evaluateGridFormula('=salary * 1.1', sampleRows[0], sampleRows)).toBe(110);
    expect(evaluateGridFormula('=SUM(salary) + 50', sampleRows[0], sampleRows)).toBe(1050);
    expect(computeExtendedAggregate(sampleRows, 'salary', 'median')).toBe(250);
    expect(computeExtendedAggregate(sampleRows, 'dept', 'distinct')).toBe(2);
    expect(computeExtendedAggregate(sampleRows, 'salary', 'percentile', { percentileTarget: 50 })).toBe(250);
    expect(computeExtendedAggregate(sampleRows, 'salary', 'weightedAvg', { weightField: 'weight' })).toBeCloseTo(
      (100 * 2 + 200 * 1 + 300 * 3 + 400 * 2) / 8,
      2
    );
  });

  it('builds and flattens multi-level row groups with collapse support', () => {
    const groups = buildMultiLevelGroups(
      sampleRows,
      ['dept', 'city'],
      cols,
      (r, f) => (r as unknown as Record<string, unknown>)[f]
    );
    expect(groups.length).toBe(2);
    const eng = groups.find(g => g.value === 'Eng')!;
    expect(eng.subGroups.length).toBe(2);
    expect(eng.aggregates['salary']).toBe(700);

    const allKeys = collectAllGroupKeys(groups);
    expect(allKeys.length).toBe(5);
    const flatAll = flattenGroupNodes(groups, new Set());
    expect(flatAll.filter(x => x.kind === 'data').length).toBe(4);
    const flatCollapsed = flattenGroupNodes(groups, new Set([eng.key]));
    expect(flatCollapsed.filter(x => x.kind === 'data').length).toBe(1);
  });

  it('applies high-frequency delta transactions and detects flash direction', () => {
    const res = applyRowTransaction(
      sampleRows,
      {
        update: [{ ...sampleRows[0], salary: 150 }],
        add: [{ id: 5, name: 'Eve', dept: 'Sales', city: 'London', salary: 250, trend: [1, 2, 3] }],
        remove: [sampleRows[1]],
      },
      'id'
    );
    expect(res.addedCount).toBe(1);
    expect(res.updatedCount).toBe(1);
    expect(res.removedCount).toBe(1);
    expect(res.rows.length).toBe(4);
    expect(res.flashes.get('1::salary')).toBe('up');
    expect(res.flashes.get('5::name')).toBe('neutral');
  });

  it('caches and evicts SSRM blocks with LRU policy', async () => {
    let calls = 0;
    const ctrl = new GridRemoteDataController<TestItem>({ maxCachedBlocks: 2, cacheTtlMs: 60_000 });
    const source = {
      load: async (req: { page: number }) => {
        calls++;
        return { items: [sampleRows[req.page - 1] ?? sampleRows[0]], total: 4 };
      },
    };
    const baseReq = { page: 1, pageSize: 1, sort: null, filters: [], group: null };
    await ctrl.load(source, baseReq);
    await ctrl.load(source, baseReq);
    expect(calls).toBe(1);
    expect(ctrl.cacheHits()).toBe(1);

    await ctrl.load(source, { ...baseReq, page: 2 });
    await ctrl.load(source, { ...baseReq, page: 3 });
    expect(ctrl.cacheSize()).toBe(2);
    await ctrl.prefetch(source, { ...baseReq, page: 4 });
    expect(ctrl.cacheSize()).toBe(2);
  });

  it('renders sparklines, multi-level grouping, find/replace, and applies live transactions in DataGridComponent', async () => {
    await TestBed.configureTestingModule({
      imports: [DataGridComponent],
    }).compileComponents();

    const fixture: ComponentFixture<DataGridComponent<TestItem>> = TestBed.createComponent(DataGridComponent<TestItem>);
    fixture.componentRef.setInput('data', sampleRows);
    fixture.componentRef.setInput('columns', cols);
    fixture.componentRef.setInput('enableCellChangeFlash', true);
    fixture.componentRef.setInput('showFindReplace', true);
    fixture.componentRef.setInput('showSideBar', true);
    fixture.componentRef.setInput('enableRangeCharts', true);
    fixture.detectChanges();

    const comp = fixture.componentInstance;
    expect(fixture.nativeElement.querySelectorAll('ngx-grid-sparkline').length).toBeGreaterThan(0);
    expect(fixture.nativeElement.querySelector('ngx-grid-side-bar')).not.toBeNull();

    // Live transaction & flash
    comp.applyTransaction({ update: [{ ...sampleRows[0], salary: 999 }] });
    fixture.detectChanges();
    expect(comp.getCellFlashClass(comp.effectiveData()[0], 'salary')).toBe('cell-flash-up');

    // Find matches
    comp.isFindOpen.set(true);
    comp.findQuery.set('Alice');
    fixture.detectChanges();
    expect(comp.findMatches().length).toBe(1);

    // Value counts
    expect(comp.getDistinctValueCounts('dept').get('Eng')).toBe(3);

    // Range chart data
    expect(comp.rangeChartData().length).toBe(4);

    // Internal scroll container & paginated multi-level grouping
    expect(comp.maxHeight()).toBe('600px');
    fixture.componentRef.setInput('groupByFields', ['dept', 'city']);
    fixture.componentRef.setInput('pageSize', 2);
    fixture.detectChanges();
    expect(comp.allMultiGroupRows().length).toBe(9);
    expect(comp.flatMultiGroupRows().length).toBe(2);
    expect(comp.totalItems()).toBe(9);

    // Multi-series range chart
    expect(comp.rangeChartSeries().length).toBeGreaterThanOrEqual(1);
    expect(comp.rangeChartSeries()[0].name).toBe('Salary');
  });

  it('resets transactionDataOverride on parent data change, persists savedViews/notes, and jumps pages on find', async () => {
    const key = 'spec-persist-' + Date.now();
    await TestBed.configureTestingModule({
      imports: [DataGridComponent],
    }).compileComponents();

    const fixture: ComponentFixture<DataGridComponent<TestItem>> = TestBed.createComponent(DataGridComponent<TestItem>);
    fixture.componentRef.setInput('stateKey', key);
    fixture.componentRef.setInput('data', sampleRows);
    fixture.componentRef.setInput('columns', cols);
    fixture.componentRef.setInput('pageSize', 2);
    fixture.componentRef.setInput('showFindReplace', true);
    fixture.componentRef.setInput('enableCellNotes', true);
    fixture.detectChanges();

    const comp = fixture.componentInstance;

    // Transaction override resets when parent passes a new [data] array
    comp.applyTransaction({ update: [{ ...sampleRows[0], salary: 777 }] });
    expect((comp.effectiveData()[0] as TestItem).salary).toBe(777);
    const freshRows = sampleRows.map(r => ({ ...r }));
    fixture.componentRef.setInput('data', freshRows);
    fixture.detectChanges();
    expect((comp.effectiveData()[0] as TestItem).salary).toBe(100);

    // Saved views & cell notes persist to localStorage when stateKey is set
    comp.onSaveViewPreset('My View');
    expect(localStorage.getItem(`ngx-grid-views:${key}`)).toContain('My View');
    comp.activeNotePopover.set({ row: freshRows[0], field: 'name', top: 10, left: 10 });
    comp.saveCellNote('Audit ok');
    expect(localStorage.getItem(`ngx-grid-notes:${key}`)).toContain('Audit ok');

    // Cross-page Find jumps to page 2 when navigating to 'Dan' (row index 3, pageSize 2)
    comp.isFindOpen.set(true);
    comp.findQuery.set('Dan');
    expect(comp.findMatches().length).toBe(1);
    comp.findNext();
    expect(comp.currentPage()).toBe(2);

    // Clean up localStorage keys
    localStorage.removeItem(`ngx-grid-views:${key}`);
    localStorage.removeItem(`ngx-grid-notes:${key}`);
  });
});
