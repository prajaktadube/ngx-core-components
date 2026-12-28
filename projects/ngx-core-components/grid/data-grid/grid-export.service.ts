import { Injectable } from '@angular/core';
import { GridColumnDef, GridGroupState } from './models';

/**
 * Standalone injectable service for exporting grid data to JSON, CSV, and Excel formats.
 * Extracted from DataGridComponent to enable reuse and reduce component size.
 */
@Injectable({ providedIn: 'root' })
export class GridExportService {
  /**
   * Export data as a JSON file download.
   */
  exportToJson<T>(data: T[], filename = 'grid-data.json'): void {
    if (data.length === 0 || typeof window === 'undefined' || typeof document === 'undefined') return;
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2));
    this.triggerDownload(dataStr, filename);
  }

  /**
   * Export data as a CSV file download.
   */
  exportToCsv<T extends object>(
    data: T[],
    columns: GridColumnDef<T>[],
    filename = 'grid-data.csv',
    groupBy?: GridGroupState | null
  ): void {
    if (data.length === 0 || typeof window === 'undefined' || typeof document === 'undefined') return;
    const headers = columns.map(c => this.csvValue(c.title));
    const fields = columns.map(c => c.field);
    const lines: string[] = [headers.join(',')];

    if (groupBy) {
      const field = groupBy.field;
      const groupsMap = new Map<string, T[]>();
      data.forEach(row => {
        const val = (row as Record<string, unknown>)[field] ?? '';
        const key = String(val === '' || val == null ? '(Blank)' : val);
        const groupItems = groupsMap.get(key) || [];
        groupItems.push(row);
        groupsMap.set(key, groupItems);
      });

      groupsMap.forEach((items, key) => {
        lines.push(
          [
            this.csvValue(`${groupBy.field.toUpperCase()}: ${key} (${items.length} items)`),
            ...Array(Math.max(0, columns.length - 1)).fill(''),
          ].join(',')
        );
        items.forEach(row => {
          const r = row as Record<string, unknown>;
          const rowVals = fields.map(f => {
            const val = r[f] ?? '';
            return this.csvValue(val);
          });
          lines.push(rowVals.join(','));
        });
      });
    } else {
      const rows = data.map(row => {
        const r = row as Record<string, unknown>;
        return fields.map(field => {
          const val = r[field] ?? '';
          return this.csvValue(val);
        });
      });
      lines.push(...rows.map(e => e.join(',')));
    }

    const csvContent = lines.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    this.triggerDownload(url, filename);
  }

  /**
   * Export data as an Excel (.xls) file download using an HTML table template.
   */
  exportToExcel<T extends object>(
    data: T[],
    columns: GridColumnDef<T>[],
    filename = 'grid-data.xls',
    groupBy?: GridGroupState | null
  ): void {
    if (data.length === 0 || typeof window === 'undefined' || typeof document === 'undefined') return;

    let tableHtml = '<table><thead><tr>';
    columns.forEach(c => {
      tableHtml += `<th>${this.escapeHtml(c.title)}</th>`;
    });
    tableHtml += '</tr></thead><tbody>';

    if (groupBy) {
      const field = groupBy.field;
      const groupsMap = new Map<string, T[]>();
      data.forEach(row => {
        const val = (row as Record<string, unknown>)[field] ?? '';
        const key = String(val === '' || val == null ? '(Blank)' : val);
        const groupItems = groupsMap.get(key) || [];
        groupItems.push(row);
        groupsMap.set(key, groupItems);
      });

      groupsMap.forEach((items, key) => {
        tableHtml += `
          <tr class="group-header">
            <td colspan="${columns.length}" style="background-color: #e2e8f0; font-weight: 700; color: #1e293b; border: 1px solid #cbd5e1; padding: 6px;">
              ${this.escapeHtml(`${groupBy.field.toUpperCase()}: ${key} (${items.length} items)`)}
            </td>
          </tr>
        `;
        items.forEach(row => {
          const r = row as Record<string, unknown>;
          tableHtml += '<tr>';
          columns.forEach(c => {
            const val = r[c.field] ?? '';
            const valStr = this.escapeHtml(this.valueToString(val));
            const alignClass = c.align ? ` class="text-${c.align}"` : '';
            const indentStyle = c === columns[0] ? ' style="padding-left: 20px;"' : '';
            tableHtml += `<td${alignClass}${indentStyle}>${valStr}</td>`;
          });
          tableHtml += '</tr>';
        });
      });
    } else {
      data.forEach(row => {
        const r = row as Record<string, unknown>;
        tableHtml += '<tr>';
        columns.forEach(c => {
          const val = r[c.field] ?? '';
          const valStr = this.escapeHtml(this.valueToString(val));
          const alignClass = c.align ? ` class="text-${c.align}"` : '';
          tableHtml += `<td${alignClass}>${valStr}</td>`;
        });
        tableHtml += '</tr>';
      });
    }
    tableHtml += '</tbody></table>';

    const worksheetName = 'Grid Export';
    const template = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
      <head>
      <!--[if gte mso 9]>
      <xml>
       <x:ExcelWorkbook>
        <x:ExcelWorksheets>
         <x:ExcelWorksheet>
          <x:Name>${worksheetName}</x:Name>
          <x:WorksheetOptions>
           <x:DisplayGridlines/>
          </x:WorksheetOptions>
         </x:ExcelWorksheet>
        </x:ExcelWorksheets>
       </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        table { border-collapse: collapse; font-family: sans-serif; font-size: 11pt; }
        th { background-color: #f1f5f9; color: #1e293b; font-weight: bold; border: 1px solid #cbd5e1; padding: 6px; }
        td { border: 1px solid #cbd5e1; padding: 6px; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
      </style>
      </head>
      <body>
      ${tableHtml}
      </body>
      </html>
    `;

    const blob = new Blob([template], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    this.triggerDownload(url, filename);
  }

  exportToPdf<T extends object>(
    data: T[],
    columns: GridColumnDef<T>[],
    title = 'Data Grid Export',
    groupBy?: GridGroupState | null
  ): void {
    if (data.length === 0 || typeof window === 'undefined' || typeof document === 'undefined') return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up blocker prevented printing. Please allow pop-ups for this site.');
      return;
    }

    let tableHtml = '<table><thead><tr>';
    columns.forEach(c => {
      tableHtml += `<th>${this.escapeHtml(c.title)}</th>`;
    });
    tableHtml += '</tr></thead><tbody>';

    if (groupBy) {
      const field = groupBy.field;
      const groupsMap = new Map<string, T[]>();
      data.forEach(row => {
        const val = (row as Record<string, unknown>)[field] ?? '';
        const key = String(val === '' || val == null ? '(Blank)' : val);
        const groupItems = groupsMap.get(key) || [];
        groupItems.push(row);
        groupsMap.set(key, groupItems);
      });

      groupsMap.forEach((items, key) => {
        tableHtml += `
          <tr class="group-header">
            <td colspan="${columns.length}" style="background-color: #f1f5f9; font-weight: bold; color: #1e293b; border: 1px solid #cbd5e1; padding: 10px 8px;">
              ${this.escapeHtml(`${groupBy.field.toUpperCase()}: ${key} (${items.length} items)`)}
            </td>
          </tr>
        `;
        items.forEach(row => {
          const r = row as Record<string, unknown>;
          tableHtml += '<tr>';
          columns.forEach(c => {
            const val = r[c.field] ?? '';
            const valStr = this.escapeHtml(this.valueToString(val));
            const alignClass = c.align ? ` class="text-${c.align}"` : '';
            const indentStyle = c === columns[0] ? ' style="padding-left: 24px;"' : '';
            tableHtml += `<td${alignClass}${indentStyle}>${valStr}</td>`;
          });
          tableHtml += '</tr>';
        });
      });
    } else {
      data.forEach(row => {
        const r = row as Record<string, unknown>;
        tableHtml += '<tr>';
        columns.forEach(c => {
          const val = r[c.field] ?? '';
          const valStr = this.escapeHtml(this.valueToString(val));
          const alignClass = c.align ? ` class="text-${c.align}"` : '';
          tableHtml += `<td${alignClass}>${valStr}</td>`;
        });
        tableHtml += '</tr>';
      });
    }
    tableHtml += '</tbody></table>';

    const printTemplate = `
      <html>
      <head>
        <title>${this.escapeHtml(title)}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 24px; color: #0f172a; }
          .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 24px; }
          .title { font-size: 20px; font-weight: bold; }
          .date { font-size: 12px; color: #64748b; }
          table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 10pt; }
          th { background-color: #f8fafc; color: #1e293b; font-weight: bold; border: 1px solid #cbd5e1; padding: 10px 8px; text-align: left; }
          td { border: 1px solid #cbd5e1; padding: 8px; color: #334155; }
          .text-right { text-align: right; }
          .text-center { text-align: center; }
          .text-left { text-align: left; }
          @media print {
            body { padding: 0; }
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">${this.escapeHtml(title)}</div>
          <div class="date">${new Date().toLocaleString()}</div>
        </div>
        ${tableHtml}
        <script>
          window.onload = function() {
            window.print();
            setTimeout(function() { window.close(); }, 500);
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(printTemplate);
    printWindow.document.close();
  }

  /**
   * Print ONLY the grid table using an isolated hidden iframe so the outer
   * application shell (sidebar, headers, tabs, controls) is never printed.
   */
  printTable<T extends object>(
    data: T[],
    columns: GridColumnDef<T>[],
    title = 'Data Grid',
    groupBy?: GridGroupState | null
  ): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const printableCols = columns.filter(c => c.columnType !== 'sparkline');
    if (!printableCols.length) return;

    let tableHtml = '<table><thead><tr>';
    printableCols.forEach(c => {
      const alignClass = c.align ? ` class="text-${c.align}"` : '';
      tableHtml += `<th${alignClass}>${this.escapeHtml(c.title)}</th>`;
    });
    tableHtml += '</tr></thead><tbody>';

    const appendRow = (row: T, indentFirst = false) => {
      const r = row as Record<string, unknown>;
      tableHtml += '<tr>';
      printableCols.forEach((c, idx) => {
        const val = c.valueGetter ? c.valueGetter(row) : (r[c.field] ?? '');
        const valStr = this.escapeHtml(this.valueToString(val));
        const alignClass = c.align ? ` class="text-${c.align}"` : '';
        const indentStyle = indentFirst && idx === 0 ? ' style="padding-left:20px"' : '';
        tableHtml += `<td${alignClass}${indentStyle}>${valStr}</td>`;
      });
      tableHtml += '</tr>';
    };

    if (groupBy) {
      const groupsMap = new Map<string, T[]>();
      data.forEach(row => {
        const val = (row as Record<string, unknown>)[groupBy.field] ?? '';
        const key = String(val === '' || val == null ? '(Blank)' : val);
        const list = groupsMap.get(key) ?? [];
        list.push(row);
        groupsMap.set(key, list);
      });
      groupsMap.forEach((items, key) => {
        tableHtml += `<tr class="group-header"><td colspan="${printableCols.length}">${this.escapeHtml(
          `${groupBy.field.toUpperCase()}: ${key} (${items.length})`
        )}</td></tr>`;
        items.forEach(row => appendRow(row, true));
      });
    } else {
      data.forEach(row => appendRow(row));
    }
    tableHtml += '</tbody></table>';

    const docHtml = `<!doctype html><html><head><meta charset="utf-8"><title>${this.escapeHtml(title)}</title>
      <style>
        @page { size: landscape; margin: 12mm; }
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 0; }
        .hdr { display: flex; justify-content: space-between; align-items: baseline; border-bottom: 2px solid #cbd5e1; padding-bottom: 8px; margin-bottom: 12px; }
        .hdr h1 { font-size: 16px; margin: 0; }
        .hdr span { font-size: 11px; color: #64748b; }
        table { width: 100%; border-collapse: collapse; font-size: 9pt; }
        thead { display: table-header-group; }
        tr { page-break-inside: avoid; }
        th { background: #f1f5f9; color: #1e293b; font-weight: 700; border: 1px solid #cbd5e1; padding: 6px; text-align: left; }
        td { border: 1px solid #cbd5e1; padding: 5px 6px; color: #334155; }
        .group-header td { background: #e2e8f0; font-weight: 700; color: #0f172a; }
        .text-right { text-align: right; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
      </style></head><body>
      <div class="hdr"><h1>${this.escapeHtml(title)}</h1><span>${data.length} row(s) · ${new Date().toLocaleString()}</span></div>
      ${tableHtml}
      </body></html>`;

    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentDocument ?? iframe.contentWindow?.document;
    const frameWin = iframe.contentWindow;
    if (!frameDoc || !frameWin) {
      iframe.remove();
      return;
    }

    frameDoc.open();
    frameDoc.write(docHtml);
    frameDoc.close();

    window.setTimeout(() => {
      try {
        frameWin.focus();
        frameWin.print();
      } finally {
        window.setTimeout(() => iframe.remove(), 1000);
      }
    }, 100);
  }

  /**
   * Create a temporary anchor element, trigger a download, and clean up.
   */
  private triggerDownload(href: string, filename: string): void {
    if (typeof document === 'undefined') return;
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', href);
    downloadAnchor.setAttribute('download', filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    if (href.startsWith('blob:')) {
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    }
  }

  private valueToString(value: unknown): string {
    if (value === null || value === undefined) return '';
    return typeof value === 'object' ? JSON.stringify(value) : String(value);
  }

  private csvValue(value: unknown): string {
    const text = this.valueToString(value);
    const safeText = typeof value === 'string' && /^[\s]*[=+\-@]/.test(text) ? `'${text}` : text;
    return `"${safeText.replace(/"/g, '""')}"`;
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
