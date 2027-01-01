import { TestBed } from '@angular/core/testing';
import { ChartDataTableComponent } from './chart-data-table.component';

describe('ChartDataTableComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChartDataTableComponent],
    }).compileComponents();
  });

  it('toggles an accessible caption/header data table and generates escaped CSV', () => {
    const fixture = TestBed.createComponent(ChartDataTableComponent);
    const comp = fixture.componentInstance;
    fixture.componentRef.setInput('caption', 'Quarterly Revenue');
    fixture.componentRef.setInput('rows', [
      { Quarter: 'Q1, 2026', Revenue: 120 },
      { Quarter: 'Q2 "Est"', Revenue: 180 },
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    comp.open.set(true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('caption')?.textContent?.trim()).toBe('Quarterly Revenue');
    expect(fixture.nativeElement.querySelectorAll('th[scope="col"]').length).toBe(2);
    expect(comp.csvText()).toBe('Quarter,Revenue\n"Q1, 2026",120\n"Q2 ""Est""",180');
  });
});
