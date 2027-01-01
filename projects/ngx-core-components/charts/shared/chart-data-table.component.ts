import { ChangeDetectionStrategy, Component, OnInit, computed, input, signal } from '@angular/core';

export interface ChartDataTableColumn {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
}

@Component({
  selector: 'ngx-chart-data-table',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="cdt-wrap">
      <div class="cdt-head">
        <button type="button" class="cdt-toggle" [attr.aria-expanded]="open()" (click)="open.set(!open())">
          {{ open() ? 'Hide Data Table' : 'View Data Table' }} ({{ rows().length }} rows)
        </button>
        @if (open()) {
          <button type="button" class="cdt-btn" (click)="copyCsv()">
            {{ copied() ? 'Copied CSV' : 'Copy CSV' }}
          </button>
        }
      </div>

      @if (open()) {
        <div class="cdt-scroll" tabindex="0" role="region" [attr.aria-label]="caption() + ' data table'">
          <table class="cdt-table">
            <caption>
              {{
                caption()
              }}
            </caption>
            <thead>
              <tr>
                @for (col of resolvedColumns(); track col.key) {
                  <th scope="col" [style.text-align]="col.align ?? 'left'">{{ col.label }}</th>
                }
              </tr>
            </thead>
            <tbody>
              @if (rows().length === 0) {
                <tr>
                  <td [attr.colspan]="resolvedColumns().length" class="cdt-empty">No data points</td>
                </tr>
              } @else {
                @for (row of rows(); track $index) {
                  <tr>
                    @for (col of resolvedColumns(); track col.key) {
                      <td [style.text-align]="col.align ?? 'left'">{{ row[col.key] ?? '—' }}</td>
                    }
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
      .cdt-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 8px;
      }
      .cdt-toggle,
      .cdt-btn {
        padding: 4px 10px;
        border-radius: 6px;
        border: 1px solid var(--ngx-border, #cbd5e1);
        background: var(--ngx-surface, #ffffff);
        color: inherit;
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .cdt-scroll {
        margin-top: 8px;
        overflow-x: auto;
        border: 1px solid var(--ngx-border, #e2e8f0);
        border-radius: 8px;
      }
      .cdt-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 12.5px;
      }
      .cdt-table caption {
        padding: 8px 10px;
        text-align: left;
        font-weight: 700;
        font-size: 12px;
        border-bottom: 1px solid var(--ngx-border, #e2e8f0);
      }
      .cdt-table th,
      .cdt-table td {
        padding: 7px 10px;
        border-bottom: 1px solid var(--ngx-border, #f1f5f9);
      }
      .cdt-table tr:last-child td {
        border-bottom: none;
      }
      .cdt-empty {
        text-align: center;
        color: #64748b;
        padding: 14px;
      }
    `,
  ],
})
export class ChartDataTableComponent implements OnInit {
  readonly caption = input<string>('Chart data');
  readonly rows = input<Record<string, unknown>[]>([]);
  readonly columns = input<ChartDataTableColumn[]>([]);
  readonly defaultOpen = input<boolean>(false);

  readonly open = signal(false);
  readonly copied = signal(false);

  readonly resolvedColumns = computed<ChartDataTableColumn[]>(() => {
    const explicit = this.columns();
    if (explicit.length > 0) return explicit;
    const first = this.rows()[0];
    if (!first) return [];
    return Object.keys(first).map(key => ({ key, label: key }));
  });

  readonly csvText = computed(() => {
    const cols = this.resolvedColumns();
    const esc = (v: unknown) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const header = cols.map(c => esc(c.label)).join(',');
    const body = this.rows().map(r => cols.map(c => esc(r[c.key])).join(','));
    return [header, ...body].join('\n');
  });

  ngOnInit(): void {
    this.open.set(this.defaultOpen());
  }

  async copyCsv(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(this.csvText());
      this.copied.set(true);
      if (typeof window !== 'undefined') window.setTimeout(() => this.copied.set(false), 1500);
    } catch {
      this.copied.set(false);
    }
  }
}
