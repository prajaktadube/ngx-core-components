import { Component, computed, signal } from '@angular/core';
import { SpreadsheetComponent, type SpreadsheetSheet } from 'ngx-core-components/grid';
import {
  DemoPlaygroundComponent,
  type PlaygroundChangeEvent,
  type PlaygroundControl,
} from '../../shared/demo-playground.component';

@Component({
  selector: 'app-spreadsheet-demo',
  standalone: true,
  imports: [SpreadsheetComponent, DemoPlaygroundComponent],
  template: `
    <div class="demo-page">
      <div class="page-header">
        <div class="page-header-text">
          <h1>Spreadsheet</h1>
          <p>
            Excel-like multi-sheet workbook with a safe zero-<code>eval</code> formula engine (<code>SUM</code>,
            <code>AVG</code>, <code>MIN</code>, <code>MAX</code>, <code>MEDIAN</code>, <code>IF</code>,
            <code>ROUND</code>, <code>CONCAT</code>), Copy/Cut/Paste with relative formula shifting, drag fill handle,
            resizable columns, Find &amp; Replace, right-click menu, undo/redo, and CSV/JSON/Print.
          </p>
        </div>
        <div class="header-badges">
          <span class="badge badge-green">Zero Deps</span>
          <span class="badge badge-blue">Formulas</span>
          <span class="badge badge-purple">Multi-Sheet</span>
        </div>
      </div>

      <div class="tab-nav">
        @for (tab of tabs; track tab) {
          <button type="button" class="tab-btn" [class.active]="activeTab() === tab" (click)="activeTab.set(tab)">
            {{ tab }}
          </button>
        }
      </div>

      @if (activeTab() === 'Demo') {
        <div class="tab-content">
          <app-demo-playground
            title="Spreadsheet Playground — live height & copyable snippet"
            [controls]="playgroundControls()"
            [code]="usageCode()"
            [controlChange]="onPlaygroundChange"
          />
          <ngx-spreadsheet [sheets]="workbook" [height]="sheetHeight()" />
        </div>
      }

      @if (activeTab() === 'How to Use') {
        <div class="tab-content">
          <div class="section-label">Live Generated Usage</div>
          <pre class="code-block">{{ usageCode() }}</pre>
          <div class="section-label">Supported Formulas &amp; Shortcuts</div>
          <pre class="code-block">{{ formulaRef }}</pre>
        </div>
      }

      @if (activeTab() === 'API Reference') {
        <div class="tab-content">
          <div class="api-table-wrap">
            <table class="api-table">
              <thead>
                <tr>
                  <th>Input / Output</th>
                  <th>Type</th>
                  <th>Default</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                @for (row of apiRows; track row.name) {
                  <tr>
                    <td>
                      <code>{{ row.name }}</code>
                    </td>
                    <td>
                      <code>{{ row.type }}</code>
                    </td>
                    <td>
                      <code>{{ row.default }}</code>
                    </td>
                    <td>{{ row.description }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .demo-page {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding-bottom: 24px;
      }
      .page-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        padding: 14px 0 14px;
        border-bottom: 1px solid #e9ecef;
      }
      .page-header-text {
        flex: 1;
        min-width: 280px;
      }
      .page-header-text h1 {
        margin: 0 0 6px;
        font-size: 24px;
        font-weight: 800;
        color: #1a1a2e;
        letter-spacing: -0.3px;
      }
      .page-header-text p {
        margin: 0;
        font-size: 13px;
        color: #6c757d;
        line-height: 1.6;
        max-width: 760px;
      }
      .header-badges {
        display: flex;
        gap: 8px;
        flex-shrink: 0;
        flex-wrap: wrap;
        align-items: center;
      }
      .tab-nav {
        display: flex;
        gap: 4px;
        border-bottom: 2px solid #e9ecef;
      }
      .tab-btn {
        padding: 8px 18px;
        background: none;
        border: none;
        font-size: 13px;
        font-weight: 500;
        color: #6c757d;
        cursor: pointer;
        border-bottom: 2px solid transparent;
        margin-bottom: -2px;
        font-family: inherit;
        transition:
          color 0.12s,
          border-color 0.12s;
      }
      .tab-btn:hover {
        color: #1a1a2e;
      }
      .tab-btn.active {
        color: var(--primary-color, #0d9488);
        border-bottom-color: var(--primary-color, #0d9488);
        font-weight: 600;
      }
      .tab-content {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .section-label {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.8px;
        color: #6c757d;
        border-bottom: 1px solid #f1f3f5;
        padding-bottom: 6px;
      }
      .code-block {
        background: #1e1e1e;
        color: #d4d4d4;
        padding: 18px 20px;
        border-radius: 8px;
        font-size: 12px;
        line-height: 1.55;
        font-family: 'Cascadia Code', Consolas, monospace;
        overflow-x: auto;
        white-space: pre;
        margin: 0;
      }
      .api-table-wrap {
        overflow-x: auto;
        border: 1px solid #e9ecef;
        border-radius: 8px;
        background: #fff;
      }
      .api-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 13px;
      }
      .api-table thead tr {
        background: #f8f9fa;
      }
      .api-table th {
        padding: 10px 14px;
        text-align: left;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.6px;
        color: #6c757d;
        border-bottom: 1px solid #e9ecef;
        white-space: nowrap;
      }
      .api-table td {
        padding: 10px 14px;
        border-bottom: 1px solid #f1f3f5;
        color: #495057;
        vertical-align: top;
      }
      .api-table tbody tr:last-child td {
        border-bottom: none;
      }
      .api-table tbody tr:hover td {
        background: #f8f9fa;
      }
      .api-table td:first-child code {
        color: var(--primary-color, #0d9488);
        font-weight: 600;
      }
      .api-table td:nth-child(2) code {
        color: #7c3aed;
      }
      :host-context(body.dark-theme) {
        .page-header {
          border-bottom-color: #23324a;
        }
        .page-header-text h1 {
          color: #f1f5f9;
        }
        .page-header-text p,
        .tab-btn,
        .section-label {
          color: #94a3b8;
        }
        .tab-nav {
          border-bottom-color: #23324a;
        }
        .tab-btn.active {
          color: #2dd4bf;
          border-bottom-color: #2dd4bf;
        }
        .api-table-wrap,
        .api-table th,
        .api-table td {
          border-color: #23324a;
          color: #e2e8f0;
        }
        .api-table th {
          background: #131f33;
        }
      }
    `,
  ],
})
export class SpreadsheetDemoComponent {
  activeTab = signal('Demo');
  tabs = ['Demo', 'How to Use', 'API Reference'];

  readonly sheetHeight = signal(460);

  readonly playgroundControls = computed<PlaygroundControl[]>(() => [
    {
      kind: 'range',
      key: 'height',
      label: 'Height',
      value: this.sheetHeight(),
      min: 320,
      max: 680,
      step: 20,
      unit: 'px',
    },
  ]);

  readonly onPlaygroundChange = (ev: PlaygroundChangeEvent): void => {
    if (ev.key === 'height') this.sheetHeight.set(Number(ev.value));
  };

  readonly usageCode = computed(
    () => `import { SpreadsheetComponent, type SpreadsheetSheet } from 'ngx-core-components/grid';

@Component({
  standalone: true,
  imports: [SpreadsheetComponent],
  template: \`<ngx-spreadsheet [sheets]="workbook" [height]="${this.sheetHeight()}" (workbookChange)="onSave($event)" />\`,
})
export class BudgetComponent {
  workbook: SpreadsheetSheet[] = [
    {
      id: 'q4',
      name: 'Q4 Budget',
      rows: 20,
      cols: 10,
      cells: {
        A1: { raw: 'Item', style: { bold: true } },
        B1: { raw: 'Cost', style: { bold: true } },
        A2: { raw: 'Cloud' },
        B2: { raw: '12400', style: { format: 'currency' } },
        B3: { raw: '=SUM(B2:B2)', style: { bold: true, format: 'currency' } },
      },
    },
  ];
}`
  );

  formulaRef = `Formulas:
  =SUM(B2:B5)   =AVG(B2:B5)   =MIN(B2:B5)   =MAX(B2:B5)   =MEDIAN(B2:B5)
  =COUNT(B2:B5) =COUNTA(A2:A5) =ROUND(B7/3, 2) =ABS(D3) =SQRT(16)
  =IF(D2>1500, "Watch", "OK")  =CONCAT(A2, " - ", E2)

Shortcuts:
  Ctrl+C / Ctrl+X / Ctrl+V  Copy / Cut / Paste (shifts relative refs, keeps $)
  Ctrl+Z / Ctrl+Y           Undo / Redo
  Ctrl+F                    Find & Replace
  Ctrl+A                    Select All
  Shift+Arrow               Extend Selection
  Drag bottom-right square  Auto-Fill values, series, and formulas`;

  apiRows = [
    {
      name: 'sheets',
      type: 'SpreadsheetSheet[]',
      default: '1 blank sheet',
      description: 'Initial multi-sheet workbook state.',
    },
    { name: 'height', type: 'number', default: '440', description: 'Grid viewport height in pixels.' },
    {
      name: 'workbookChange',
      type: 'output<SpreadsheetSheet[]>',
      default: '—',
      description: 'Emitted after edits, formatting, paste, or sheet changes.',
    },
    {
      name: 'csvExport',
      type: 'output<string>',
      default: '—',
      description: 'Emitted with evaluated CSV text when exporting.',
    },
  ];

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
