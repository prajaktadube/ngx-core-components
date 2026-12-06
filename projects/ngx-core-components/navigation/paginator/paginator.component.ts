import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, model, output } from '@angular/core';
import { DEFAULT_EN_I18N, NGX_CORE_I18N } from 'ngx-core-components/i18n';

export interface PaginatorChangeEvent {
  page: number;
  pageSize: number;
  total: number;
}

/**
 * Standalone reusable pagination control with page size selector,
 * ellipsis windowing, RTL-aware controls, i18n labels, and >=36px touch targets.
 */
@Component({
  selector: 'ngx-paginator',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="ngx-paginator" [class.compact]="compact()" [attr.aria-label]="ariaLabel()">
      @if (showSummary()) {
        <div class="paginator-summary" aria-live="polite">
          @if (total() > 0) {
            <span>{{ rangeStart() }}–{{ rangeEnd() }} {{ i18n.pagination.of }} {{ total() }}</span>
          } @else {
            <span>0 {{ i18n.pagination.of }} 0</span>
          }
        </div>
      }

      @if (showPageSize()) {
        <label class="paginator-size">
          <span class="size-label">{{ i18n.pagination.itemsPerPage }}</span>
          <select
            class="size-select"
            [value]="pageSize()"
            [disabled]="disabled()"
            [attr.aria-label]="i18n.pagination.itemsPerPage"
            (change)="onPageSizeSelect($event)"
          >
            @for (opt of pageSizeOptions(); track opt) {
              <option [value]="opt" [selected]="opt === pageSize()">{{ opt }}</option>
            }
          </select>
        </label>
      }

      <div class="paginator-controls" role="group" [attr.aria-label]="i18n.pagination.page">
        @if (showFirstLast()) {
          <button
            type="button"
            class="page-btn"
            [disabled]="disabled() || currentPage() <= 1"
            [attr.aria-label]="i18n.pagination.firstPage"
            (click)="goToPage(1)"
          >
            {{ isRtl() ? '»' : '«' }}
          </button>
        }

        <button
          type="button"
          class="page-btn"
          [disabled]="disabled() || currentPage() <= 1"
          [attr.aria-label]="i18n.pagination.previousPage"
          (click)="goToPage(currentPage() - 1)"
        >
          {{ isRtl() ? '›' : '‹' }}
        </button>

        @for (item of visiblePages(); track $index) {
          @if (item === 'ellipsis') {
            <span class="page-ellipsis" aria-hidden="true">…</span>
          } @else {
            <button
              type="button"
              class="page-btn"
              [class.active]="item === currentPage()"
              [disabled]="disabled()"
              [attr.aria-current]="item === currentPage() ? 'page' : null"
              [attr.aria-label]="i18n.pagination.page + ' ' + item"
              (click)="goToPage(item)"
            >
              {{ item }}
            </button>
          }
        }

        <button
          type="button"
          class="page-btn"
          [disabled]="disabled() || currentPage() >= totalPages()"
          [attr.aria-label]="i18n.pagination.nextPage"
          (click)="goToPage(currentPage() + 1)"
        >
          {{ isRtl() ? '‹' : '›' }}
        </button>

        @if (showFirstLast()) {
          <button
            type="button"
            class="page-btn"
            [disabled]="disabled() || currentPage() >= totalPages()"
            [attr.aria-label]="i18n.pagination.lastPage"
            (click)="goToPage(totalPages())"
          >
            {{ isRtl() ? '«' : '»' }}
          </button>
        }
      </div>
    </nav>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
        font-family: var(--ngx-font-family, system-ui, sans-serif);
      }
      .ngx-paginator {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 8px 4px;
        color: var(--ngx-text-primary, #1f2937);
        font-size: 13px;
      }
      .paginator-summary {
        color: var(--ngx-text-muted, #6b7280);
      }
      .paginator-size {
        display: inline-flex;
        align-items: center;
        gap: 8px;
      }
      .size-label {
        color: var(--ngx-text-muted, #6b7280);
      }
      .size-select {
        min-height: 36px;
        padding: 4px 8px;
        border: 1px solid var(--ngx-input-border, #d1d5db);
        border-radius: var(--ngx-input-radius, 6px);
        background: var(--ngx-input-bg, #ffffff);
        color: inherit;
        font: inherit;
      }
      .paginator-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
      }
      .page-btn {
        min-width: 36px;
        min-height: 36px;
        padding: 4px 10px;
        border: 1px solid var(--ngx-border, #d1d5db);
        border-radius: 8px;
        background: var(--ngx-surface, #ffffff);
        color: inherit;
        font: inherit;
        font-weight: 500;
        cursor: pointer;
        transition:
          background-color 0.15s ease,
          border-color 0.15s ease;
      }
      .compact .page-btn {
        min-width: 32px;
        min-height: 32px;
        padding: 2px 8px;
      }
      .page-btn:hover:not(:disabled) {
        background: rgba(79, 70, 229, 0.08);
        border-color: var(--ngx-color-primary, #4f46e5);
      }
      .page-btn.active {
        background: var(--ngx-color-primary, #4f46e5);
        border-color: var(--ngx-color-primary, #4f46e5);
        color: #ffffff;
      }
      .page-btn:disabled {
        opacity: 0.45;
        cursor: not-allowed;
      }
      .page-btn:focus-visible,
      .size-select:focus-visible {
        outline: 2px solid var(--ngx-color-primary, #4f46e5);
        outline-offset: 2px;
      }
      .page-ellipsis {
        padding: 0 4px;
        color: var(--ngx-text-muted, #6b7280);
      }
      :host-context(body.dark),
      :host-context([data-theme='dark']),
      :host-context(.dark) {
        .ngx-paginator {
          color: #f3f4f6;
        }
        .page-btn,
        .size-select {
          background: #1f2937;
          border-color: #374151;
          color: #f9fafb;
        }
      }
    `,
  ],
})
export class PaginatorComponent {
  private readonly hostEl = inject(ElementRef<HTMLElement>);
  readonly i18n = inject(NGX_CORE_I18N, { optional: true }) ?? DEFAULT_EN_I18N;

  readonly total = input<number>(0);
  readonly page = model<number>(1);
  readonly pageSize = model<number>(10);
  readonly pageSizeOptions = input<number[]>([10, 25, 50, 100]);
  readonly maxVisiblePages = input<number>(5);
  readonly showFirstLast = input<boolean>(true);
  readonly showPageSize = input<boolean>(true);
  readonly showSummary = input<boolean>(true);
  readonly disabled = input<boolean>(false);
  readonly compact = input<boolean>(false);
  readonly ariaLabel = input<string>('Pagination');

  readonly pageChange = output<PaginatorChangeEvent>();
  readonly pageSizeChange = output<number>();

  readonly totalPages = computed(() => {
    const size = Math.max(1, this.pageSize());
    return Math.max(1, Math.ceil(this.total() / size));
  });

  readonly currentPage = computed(() => Math.min(Math.max(1, this.page()), this.totalPages()));

  readonly rangeStart = computed(() => {
    if (this.total() <= 0) return 0;
    return (this.currentPage() - 1) * Math.max(1, this.pageSize()) + 1;
  });

  readonly rangeEnd = computed(() => {
    if (this.total() <= 0) return 0;
    return Math.min(this.total(), this.currentPage() * Math.max(1, this.pageSize()));
  });

  readonly visiblePages = computed<(number | 'ellipsis')[]>(() => {
    const total = this.totalPages();
    const maxButtons = Math.max(3, this.maxVisiblePages());
    if (total <= maxButtons) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const current = this.currentPage();
    const pages: (number | 'ellipsis')[] = [1];
    const half = Math.floor((maxButtons - 2) / 2);
    let start = Math.max(2, current - half);
    let end = Math.min(total - 1, current + half);

    if (current - 1 <= half) {
      end = Math.min(total - 1, maxButtons - 2);
    } else if (total - current <= half) {
      start = Math.max(2, total - (maxButtons - 3));
    }

    if (start > 2) pages.push('ellipsis');
    for (let p = start; p <= end; p++) pages.push(p);
    if (end < total - 1) pages.push('ellipsis');
    pages.push(total);
    return pages;
  });

  isRtl(): boolean {
    const el = this.hostEl.nativeElement;
    return el.closest('[dir="rtl"]') !== null || getComputedStyle(el).direction === 'rtl';
  }

  goToPage(nextPage: number): void {
    if (this.disabled()) return;
    const clamped = Math.min(Math.max(1, nextPage), this.totalPages());
    if (clamped === this.currentPage()) return;
    this.page.set(clamped);
    this.pageChange.emit({
      page: clamped,
      pageSize: this.pageSize(),
      total: this.total(),
    });
  }

  onPageSizeSelect(event: Event): void {
    if (this.disabled()) return;
    const nextSize = Math.max(1, Number((event.target as HTMLSelectElement).value) || 10);
    this.pageSize.set(nextSize);
    this.page.set(1);
    this.pageSizeChange.emit(nextSize);
    this.pageChange.emit({
      page: 1,
      pageSize: nextSize,
      total: this.total(),
    });
  }
}
