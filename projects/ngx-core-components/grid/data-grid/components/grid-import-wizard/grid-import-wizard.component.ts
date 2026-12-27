import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import type { GridColumnDef, GridImportEvent } from '../../models';
import { validateCellValue } from '../../utils/grid-validation.util';

/**
 * Zero-dependency CSV/TSV Import Wizard dialog with automatic column mapping,
 * live preview, and rule validation before appending rows to DataGrid.
 */
@Component({
  selector: 'ngx-grid-import-wizard',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="giw-backdrop" tabindex="-1" (click)="closed.emit()" (keydown.escape)="closed.emit()">
      <div
        class="giw-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Import CSV or TSV"
        (click)="$event.stopPropagation()"
        (keydown)="$event.stopPropagation()"
      >
        <div class="giw-head">
          <h3>⬆ Import CSV / TSV Wizard</h3>
          <button type="button" class="giw-close" aria-label="Close import wizard" (click)="closed.emit()">×</button>
        </div>

        <div class="giw-body">
          <div class="giw-upload-row">
            <label class="giw-file-btn">
              Choose .csv / .tsv File
              <input type="file" accept=".csv,.tsv,.txt" hidden (change)="onFileSelected($event)" />
            </label>
            <span class="giw-hint">or paste CSV/TSV rows below</span>
          </div>

          <textarea
            class="giw-textarea"
            rows="4"
            placeholder="name,department,salary&#10;Jane Doe,Engineering,125000"
            [value]="rawText()"
            (input)="parseText($any($event.target).value)"
          ></textarea>

          @if (sourceHeaders().length > 0) {
            <div class="giw-map-wrap">
              <h4>Column Mapping ({{ parsedRows().length }} rows detected)</h4>
              <div class="giw-map-grid">
                @for (hdr of sourceHeaders(); track hdr) {
                  <label class="giw-map-item">
                    <span>{{ hdr }}</span>
                    <select [value]="mapping()[hdr] || ''" (change)="setMapping(hdr, $any($event.target).value)">
                      <option value="">(Ignore)</option>
                      @for (col of columns(); track col.field) {
                        <option [value]="col.field">{{ col.title }}</option>
                      }
                    </select>
                  </label>
                }
              </div>
            </div>

            <div class="giw-preview">
              <h4>Preview (first 5 rows) · {{ invalidCount() }} validation issue(s)</h4>
              <table>
                <thead>
                  <tr>
                    @for (col of mappedColumns(); track col.field) {
                      <th>{{ col.title }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (row of previewRows(); track $index) {
                    <tr>
                      @for (col of mappedColumns(); track col.field) {
                        <td>{{ $any(row)[col.field] }}</td>
                      }
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <div class="giw-foot">
          <button type="button" class="giw-btn" (click)="closed.emit()">Cancel</button>
          <button type="button" class="giw-btn primary" [disabled]="mappedRows().length === 0" (click)="commitImport()">
            Import {{ mappedRows().length }} Row{{ mappedRows().length === 1 ? '' : 's' }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .giw-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.48);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 3000;
        padding: 16px;
      }
      .giw-modal {
        width: 100%;
        max-width: 680px;
        max-height: 85vh;
        display: flex;
        flex-direction: column;
        background: var(--ngx-grid-bg, #ffffff);
        border: 1px solid var(--ngx-grid-border, #e2e8f0);
        border-radius: 14px;
        box-shadow: 0 24px 50px rgba(15, 23, 42, 0.25);
        overflow: hidden;
      }
      .giw-head,
      .giw-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 18px;
        border-bottom: 1px solid var(--ngx-grid-border, #e2e8f0);
      }
      .giw-foot {
        border-bottom: none;
        border-top: 1px solid var(--ngx-grid-border, #e2e8f0);
        justify-content: flex-end;
        gap: 8px;
      }
      .giw-head h3 {
        margin: 0;
        font-size: 15px;
        color: var(--ngx-grid-text, #0f172a);
      }
      .giw-close {
        border: none;
        background: transparent;
        font-size: 20px;
        cursor: pointer;
        color: #64748b;
      }
      .giw-body {
        padding: 16px 18px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .giw-upload-row {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .giw-file-btn {
        padding: 7px 12px;
        border-radius: 8px;
        border: 1px solid #4f46e5;
        background: rgba(79, 70, 229, 0.08);
        color: #4f46e5;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .giw-hint {
        font-size: 12px;
        color: var(--ngx-grid-text-secondary, #64748b);
      }
      .giw-textarea {
        width: 100%;
        box-sizing: border-box;
        padding: 10px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        border-radius: 8px;
        font-family: monospace;
        font-size: 12px;
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
      }
      .giw-map-wrap h4,
      .giw-preview h4 {
        margin: 0 0 8px;
        font-size: 12px;
        color: var(--ngx-grid-text, #0f172a);
      }
      .giw-map-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
        gap: 8px;
      }
      .giw-map-item {
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 11px;
        font-weight: 700;
        color: var(--ngx-grid-text-secondary, #475569);
      }
      .giw-map-item select {
        padding: 5px 8px;
        border-radius: 6px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        background: var(--ngx-input-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
      }
      .giw-preview table {
        width: 100%;
        border-collapse: collapse;
        font-size: 11.5px;
      }
      .giw-preview th,
      .giw-preview td {
        padding: 6px 8px;
        border: 1px solid var(--ngx-grid-border, #e2e8f0);
        text-align: left;
      }
      .giw-btn {
        padding: 7px 14px;
        border-radius: 8px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        background: var(--ngx-grid-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .giw-btn.primary {
        background: #4f46e5;
        border-color: #4f46e5;
        color: #ffffff;
      }
      .giw-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
    `,
  ],
})
export class GridImportWizardComponent<T extends object = Record<string, unknown>> {
  columns = input<GridColumnDef<T>[]>([]);
  importComplete = output<GridImportEvent<T>>();
  closed = output<void>();

  readonly rawText = signal('');
  readonly sourceHeaders = signal<string[]>([]);
  readonly parsedRows = signal<string[][]>([]);
  readonly mapping = signal<Record<string, string>>({});

  readonly mappedColumns = computed(() => {
    const used = new Set(Object.values(this.mapping()).filter(Boolean));
    return this.columns().filter(c => used.has(c.field));
  });

  readonly mappedRows = computed<T[]>(() => {
    const headers = this.sourceHeaders();
    const map = this.mapping();
    const cols = this.columns();
    return this.parsedRows().map(cells => {
      const rec: Record<string, unknown> = {};
      headers.forEach((h, i) => {
        const target = map[h];
        if (!target) return;
        const raw = (cells[i] ?? '').trim();
        const col = cols.find(c => c.field === target);
        rec[target] = col?.columnType === 'number' && raw !== '' && Number.isFinite(Number(raw)) ? Number(raw) : raw;
      });
      return rec as T;
    });
  });

  readonly previewRows = computed(() => this.mappedRows().slice(0, 5));

  readonly invalidCount = computed(() => {
    let issues = 0;
    const cols = this.mappedColumns();
    this.mappedRows().forEach(row => {
      for (const col of cols) {
        if (col.validators?.length) {
          if (validateCellValue((row as Record<string, unknown>)[col.field], row, col)) {
            issues++;
          }
        }
      }
    });
    return issues;
  });

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => this.parseText(String(reader.result ?? ''));
    reader.readAsText(file);
  }

  parseText(text: string): void {
    this.rawText.set(text);
    const lines = text
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);
    if (!lines.length) {
      this.sourceHeaders.set([]);
      this.parsedRows.set([]);
      this.mapping.set({});
      return;
    }
    const delim = lines[0].includes('\t') ? '\t' : ',';
    const headers = this.splitLine(lines[0], delim);
    const rows = lines.slice(1).map(l => this.splitLine(l, delim));
    this.sourceHeaders.set(headers);
    this.parsedRows.set(rows);

    const autoMap: Record<string, string> = {};
    const cols = this.columns();
    for (const h of headers) {
      const norm = h.toLowerCase().replace(/[^a-z0-9]/g, '');
      const match = cols.find(
        c =>
          c.field.toLowerCase().replace(/[^a-z0-9]/g, '') === norm ||
          c.title.toLowerCase().replace(/[^a-z0-9]/g, '') === norm
      );
      autoMap[h] = match ? match.field : '';
    }
    this.mapping.set(autoMap);
  }

  setMapping(header: string, field: string): void {
    this.mapping.update(m => ({ ...m, [header]: field }));
  }

  commitImport(): void {
    this.importComplete.emit({
      rows: this.mappedRows(),
      mapping: this.mapping(),
      invalidCount: this.invalidCount(),
    });
  }

  private splitLine(line: string, delim: string): string[] {
    if (delim === '\t') return line.split('\t').map(s => s.trim());
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (const ch of line) {
      if (ch === '"') inQuotes = !inQuotes;
      else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }
}
