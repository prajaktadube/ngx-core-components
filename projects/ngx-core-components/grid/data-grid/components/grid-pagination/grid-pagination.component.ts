import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { NGX_CORE_I18N } from 'ngx-core-components/i18n';

@Component({
  selector: 'ngx-grid-pagination',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grid-pagination">
      <div class="pagination-left">
        <span class="page-info">
          {{ i18n.pagination.page }}
          <strong class="page-info-highlight">{{ rangeStart() }}–{{ rangeEnd() }}</strong>
          {{ i18n.pagination.of }} <strong class="page-info-highlight">{{ totalItems() }}</strong>
        </span>
        <label class="page-size-selector">
          <span class="page-size-label">{{ i18n.pagination.itemsPerPage }}:</span>
          <select
            [value]="pageSize()"
            (change)="pageSizeChange.emit(+$any($event.target).value)"
            class="page-size-select"
          >
            <option [value]="5">5</option>
            <option [value]="8">8</option>
            <option [value]="10">10</option>
            <option [value]="20">20</option>
            <option [value]="50">50</option>
            <option [value]="100">100</option>
          </select>
        </label>
      </div>
      <div class="page-btns">
        <button
          type="button"
          class="page-btn ctrl"
          [disabled]="currentPage() === 1"
          (click)="pageChange.emit(1)"
          [title]="i18n.pagination.firstPage"
          [attr.aria-label]="i18n.pagination.firstPage"
        >
          «
        </button>
        <button
          type="button"
          class="page-btn ctrl"
          [disabled]="currentPage() === 1"
          (click)="pageChange.emit(currentPage() - 1)"
          [title]="i18n.pagination.previousPage"
          [attr.aria-label]="i18n.pagination.previousPage"
        >
          ‹
        </button>
        <div class="page-numbers">
          @for (p of pageNumbers(); track p) {
            <button
              type="button"
              class="page-btn number"
              [class.active]="p === currentPage()"
              (click)="pageChange.emit(p)"
            >
              {{ p }}
            </button>
          }
        </div>
        <button
          type="button"
          class="page-btn ctrl"
          [disabled]="currentPage() === totalPages()"
          (click)="pageChange.emit(currentPage() + 1)"
          [title]="i18n.pagination.nextPage"
          [attr.aria-label]="i18n.pagination.nextPage"
        >
          ›
        </button>
        <button
          type="button"
          class="page-btn ctrl"
          [disabled]="currentPage() === totalPages()"
          (click)="pageChange.emit(totalPages())"
          [title]="i18n.pagination.lastPage"
          [attr.aria-label]="i18n.pagination.lastPage"
        >
          »
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .grid-pagination {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 20px;
        border-top: 1px solid var(--ngx-grid-border, #e2e8f0);
        background: var(--ngx-grid-header-bg, #f8fafc);
        flex-wrap: wrap;
        gap: 16px;
      }
      .pagination-left {
        display: flex;
        align-items: center;
        gap: 20px;
        flex-wrap: wrap;
      }
      .page-info {
        font-size: 13px;
        color: var(--ngx-grid-text-secondary, #64748b);
        font-weight: 500;
      }
      .page-info-highlight {
        color: var(--ngx-grid-text, #0f172a);
        font-weight: 600;
      }
      .page-size-selector {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .page-size-label {
        font-size: 12px;
        color: var(--ngx-grid-text-secondary, #64748b);
        font-weight: 500;
      }
      .page-size-select {
        padding: 4px 10px;
        border: 1px solid var(--ngx-grid-border, #cbd5e1);
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        background: var(--ngx-grid-bg, #ffffff);
        color: var(--ngx-grid-text, #0f172a);
        cursor: pointer;
      }
      .page-btns,
      .page-numbers {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .page-btn {
        min-width: 32px;
        height: 32px;
        padding: 0 8px;
        font-size: 13px;
        font-weight: 600;
        border: 1px solid var(--ngx-grid-border, #e2e8f0);
        background: var(--ngx-grid-bg, #ffffff);
        border-radius: 8px;
        cursor: pointer;
        font-family: inherit;
        color: var(--ngx-grid-text, #0f172a);
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .page-btn:hover:not(:disabled) {
        background: var(--ngx-grid-hover-bg, #f1f5f9);
        color: var(--ngx-input-focus, #4f46e5);
      }
      .page-btn.active {
        background: var(--ngx-btn-primary-bg, #4f46e5);
        color: #ffffff !important;
        border-color: var(--ngx-btn-primary-bg, #4f46e5);
      }
      .page-btn:disabled {
        opacity: 0.35;
        cursor: not-allowed;
      }
    `,
  ],
})
export class GridPaginationComponent {
  readonly i18n = inject(NGX_CORE_I18N);
  readonly currentPage = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly rangeStart = input.required<number>();
  readonly rangeEnd = input.required<number>();
  readonly totalItems = input.required<number>();
  readonly pageNumbers = input.required<number[]>();

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();
}
