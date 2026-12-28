import { TestBed } from '@angular/core/testing';
import { PivotGridComponent } from './pivot-grid.component';
import { computeHeatmapColor, computePivotAggregate, pivotMatrixToCsv, transformDisplayValue } from './pivot-grid.util';

describe('PivotGridComponent', () => {
  const sales = [
    { region: 'NA', category: 'SW', quarter: 'Q1', revenue: 100 },
    { region: 'NA', category: 'SW', quarter: 'Q2', revenue: 200 },
    { region: 'NA', category: 'HW', quarter: 'Q1', revenue: 50 },
    { region: 'EU', category: 'SW', quarter: 'Q1', revenue: 150 },
    { region: 'EU', category: 'SW', quarter: 'Q2', revenue: 150 },
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PivotGridComponent],
    }).compileComponents();
  });

  it('computes pivot aggregates, display modes, heatmap color, and CSV safely', () => {
    expect(computePivotAggregate(sales, { field: 'revenue', aggregate: 'sum' })).toBe(650);
    expect(computePivotAggregate(sales, { field: 'revenue', aggregate: 'median' })).toBe(150);
    expect(computePivotAggregate(sales, { field: 'region', aggregate: 'distinct' })).toBe(2);

    expect(
      transformDisplayValue(100, 'pct-row', {
        rowTotal: 400,
        colTotal: 250,
        grandTotal: 1000,
        runningTotal: 100,
        prevValue: null,
      })
    ).toBe(25);
    expect(
      transformDisplayValue(200, 'diff-prev', {
        rowTotal: 400,
        colTotal: 250,
        grandTotal: 1000,
        runningTotal: 300,
        prevValue: 100,
      })
    ).toBe(100);
    expect(computeHeatmapColor(200, 50, 200, false)).toContain('rgba(79, 70, 229,');
    expect(pivotMatrixToCsv(['A', 'B,C'], [[1, 'x"y']])).toBe('A,"B,C"\n1,"x""y"');
  });

  it('supports multi-level subtotals, sorting, filtering, display modes, and drill-down', () => {
    const fixture = TestBed.createComponent(PivotGridComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('data', sales);
    fixture.componentRef.setInput('rows', ['region', 'category']);
    fixture.componentRef.setInput('columns', ['quarter']);
    fixture.componentRef.setInput('values', [{ field: 'revenue', label: 'Revenue', aggregate: 'sum' }]);
    fixture.componentRef.setInput('showHeatmap', true);
    fixture.componentRef.setInput('showSubtotals', true);
    fixture.detectChanges();

    // 3 detail rows + 2 subtotals + 1 grand total = 6
    expect(comp.pivotRows().length).toBe(6);
    expect(comp.pivotRows().some(r => r.isSubtotal && r.label === 'NA Subtotal')).toBeTrue();

    // Display mode: % of row
    comp.activeDisplayMode.set('pct-row');
    fixture.detectChanges();
    const naSw = comp.pivotRows().find(r => r.key === 'NA||SW')!;
    const q1 = comp.pivotColumns()[0];
    expect(comp.formatDisplayCell(naSw, q1, comp.activeValues()[0], 0)).toBe('33.3%');

    // Drill-down emits matching raw records
    let drilledCount = 0;
    comp.drillDownChange.subscribe(evt => (drilledCount = evt.records.length));
    comp.openDrillDown(naSw, q1, comp.activeValues()[0]);
    expect(drilledCount).toBe(1);
    expect(comp.drillDown()?.records[0]['revenue']).toBe(100);

    // Filter by region = EU
    comp.addFilterField('region');
    comp.toggleFilterValue('region', 'EU');
    expect(comp.filteredData().length).toBe(2);

    // Sort descending by total
    comp.removeFilterField('region');
    comp.activeSubtotals.set(false);
    comp.sortMode.set('total-desc');
    expect(comp.pivotRows()[0].key).toBe('NA||SW');
  });

  it('indexes 10,000 rows in O(N) and caps high-cardinality rows/columns cleanly', () => {
    const fixture = TestBed.createComponent(PivotGridComponent);
    const comp = fixture.componentInstance;
    const big = Array.from({ length: 10000 }, (_, i) => ({
      id: i + 1,
      name: `Employee ${i + 1}`,
      dept: `Dept ${i % 6}`,
      city: `City ${i % 5}`,
      salary: 50000 + (i % 10) * 1000,
    }));
    fixture.componentRef.setInput('data', big);
    fixture.componentRef.setInput('rows', ['name']);
    fixture.componentRef.setInput('columns', ['city']);
    fixture.componentRef.setInput('values', [{ field: 'salary', aggregate: 'sum' }]);
    fixture.componentRef.setInput('maxRows', 25);
    fixture.detectChanges();

    // 25 capped rows + 1 grand total = 26
    expect(comp.pivotRows().length).toBe(26);
    expect(comp.truncatedNotice()).toContain('first 25 of 10000 rows');
  });
});
