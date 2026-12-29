import { Component } from '@angular/core';
import { SpreadsheetComponent, type SpreadsheetSheet } from 'ngx-core-components/grid';

@Component({
  selector: 'app-spreadsheet-demo',
  standalone: true,
  imports: [SpreadsheetComponent],
  template: `
    <div class="demo-page">
      <div class="page-header">
        <div class="page-header-text">
          <h1>Spreadsheet</h1>
          <p>
            Excel-like multi-sheet workbook with a safe zero-<code>eval</code> formula engine (<code>SUM</code>,
            <code>AVG</code>, <code>MIN</code>, <code>MAX</code>, <code>MEDIAN</code>, <code>IF</code>,
            <code>ROUND</code>, <code>CONCAT</code>), cell ranges, live stats bar, formatting, undo/redo, and CSV/JSON
            export.
          </p>
        </div>
        <div class="header-badges">
          <span class="badge badge-green">Zero Deps</span>
          <span class="badge badge-blue">Formulas</span>
          <span class="badge badge-purple">Multi-Sheet</span>
        </div>
      </div>

      <ngx-spreadsheet [sheets]="workbook" [height]="460" />

      <div class="section-label" style="margin-top: 24px;">Supported Formulas</div>
      <pre class="code-block">
=SUM(B2:B4)  ·  =AVG(B2:B4)  ·  =MIN(B2:B4)  ·  =MAX(B2:B4)  ·  =MEDIAN(B2:B4)
=IF(D2&gt;1500, "Watch", "OK")  ·  =ROUND(B6/3, 2)  ·  =CONCAT(A2, " - ", E2)  ·  =COUNT(B2:B4)</pre>
    </div>
  `,
})
export class SpreadsheetDemoComponent {
  workbook: SpreadsheetSheet[] = [
    {
      id: 'budget',
      name: 'Q4 Budget',
      rows: 18,
      cols: 9,
      cells: {
        A1: { raw: 'Category', style: { bold: true, bg: '#eef2ff' } },
        B1: { raw: 'Q3 Actual', style: { bold: true, bg: '#eef2ff', align: 'right' } },
        C1: { raw: 'Q4 Forecast', style: { bold: true, bg: '#eef2ff', align: 'right' } },
        D1: { raw: 'Variance', style: { bold: true, bg: '#eef2ff', align: 'right' } },
        E1: { raw: 'Status', style: { bold: true, bg: '#eef2ff', align: 'center' } },
        A2: { raw: 'Cloud Infrastructure' },
        B2: { raw: '12400', style: { format: 'currency' } },
        C2: { raw: '14200', style: { format: 'currency' } },
        D2: { raw: '=C2-B2', style: { format: 'currency' } },
        E2: { raw: '=IF(D2>1500,"Watch","OK")', style: { align: 'center' } },
        A3: { raw: 'Design & Tooling' },
        B3: { raw: '3800', style: { format: 'currency' } },
        C3: { raw: '3600', style: { format: 'currency' } },
        D3: { raw: '=C3-B3', style: { format: 'currency' } },
        E3: { raw: '=IF(D3>1500,"Watch","OK")', style: { align: 'center' } },
        A4: { raw: 'Security Audits' },
        B4: { raw: '6500', style: { format: 'currency' } },
        C4: { raw: '7200', style: { format: 'currency' } },
        D4: { raw: '=C4-B4', style: { format: 'currency' } },
        E4: { raw: '=IF(D4>1500,"Watch","OK")', style: { align: 'center' } },
        A5: { raw: 'Developer Experience' },
        B5: { raw: '4100', style: { format: 'currency' } },
        C5: { raw: '4900', style: { format: 'currency' } },
        D5: { raw: '=C5-B5', style: { format: 'currency' } },
        E5: { raw: '=IF(D5>1500,"Watch","OK")', style: { align: 'center' } },
        A7: { raw: 'Total', style: { bold: true, bg: '#f1f5f9' } },
        B7: { raw: '=SUM(B2:B5)', style: { bold: true, bg: '#f1f5f9', format: 'currency' } },
        C7: { raw: '=SUM(C2:C5)', style: { bold: true, bg: '#f1f5f9', format: 'currency' } },
        D7: { raw: '=SUM(D2:D5)', style: { bold: true, bg: '#f1f5f9', format: 'currency' } },
        A8: { raw: 'Average', style: { italic: true } },
        B8: { raw: '=AVG(B2:B5)', style: { italic: true, format: 'currency' } },
        C8: { raw: '=AVG(C2:C5)', style: { italic: true, format: 'currency' } },
      },
    },
    {
      id: 'assumptions',
      name: 'Assumptions',
      rows: 14,
      cols: 6,
      cells: {
        A1: { raw: 'Metric', style: { bold: true, bg: '#f8fafc' } },
        B1: { raw: 'Target', style: { bold: true, bg: '#f8fafc', align: 'right' } },
        A2: { raw: 'Annual Growth' },
        B2: { raw: '0.18', style: { format: 'percent' } },
        A3: { raw: 'Contingency Buffer' },
        B3: { raw: '0.075', style: { format: 'percent' } },
      },
    },
  ];
}
