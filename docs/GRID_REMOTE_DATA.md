# Data Grid Remote Data Integration Guide

`ngx-core-components/grid` exports **`GridRemoteDataController<T>`** and **`GridDataSource<T>`** from `grid-data-source.ts`. `DataGridComponent` stays transport-agnostic and emits `(dataStateChange)` whenever paging, sorting, filtering, or grouping changes — the host binds `GridRemoteDataController<T>` for loading, error handling, cancellation, refresh, and LRU/TTL caching.

## Exported Contract

| Symbol | Purpose |
| --- | --- |
| `GridDataSource<T>` | `{ load(request, signal: AbortSignal): Promise<GridDataSourceResult<T>> }` |
| `GridDataSourceResult<T>` | `{ items: T[]; total: number }` (validated: `items` array, non-negative integer `total`) |
| `GridDataSourceState<T>` | Signal state `{ items, total, loading, error }` |
| `GridRemoteCacheOptions` | `{ maxCachedBlocks?: number; cacheTtlMs?: number }` (defaults: `25`, `60_000` ms) |
| `GridRemoteDataController<T>` | Signal-backed controller with `load()`, `prefetch()`, `cancel()`, `clearCache()`, `cacheHits`, `cacheSize` |

## Supported Integration Pattern

```ts
import { Component, OnDestroy, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import {
  DataGridComponent,
  GridRemoteDataController,
  type GridDataSource,
  type GridDataSourceRequest,
} from 'ngx-core-components/grid';

interface OrderRow {
  id: string;
  customer: string;
  amount: number;
}

@Component({
  selector: 'app-orders-grid',
  standalone: true,
  imports: [DataGridComponent],
  template: `
    @if (remote.state().error) {
      <div role="alert" class="error-banner">
        Failed to load orders.
        <button type="button" (click)="refresh()">Retry</button>
      </div>
    }

    <ngx-data-grid
      [data]="remote.state().items"
      [totalItems]="remote.state().total"
      [loading]="remote.state().loading"
      [columns]="columns"
      (dataStateChange)="onStateChange($event)"
    />
  `,
})
export class OrdersGridComponent implements OnDestroy {
  private readonly http = inject(HttpClient);
  private lastRequest: GridDataSourceRequest | null = null;

  readonly remote = new GridRemoteDataController<OrderRow>({
    maxCachedBlocks: 30,
    cacheTtlMs: 60_000,
  });

  private readonly source: GridDataSource<OrderRow> = {
    load: (request, signal) =>
      firstValueFrom(
        this.http.post<{ items: OrderRow[]; total: number }>('/api/orders/query', request, {
          headers: signal.aborted ? undefined : undefined,
        })
      ),
  };

  columns = [
    { field: 'id', header: 'ID', sortable: true },
    { field: 'customer', header: 'Customer', sortable: true, filterable: true },
    { field: 'amount', header: 'Amount', sortable: true },
  ];

  async onStateChange(request: GridDataSourceRequest): Promise<void> {
    this.lastRequest = request;
    try {
      await this.remote.load(this.source, request);
    } catch {
      // Error is captured in remote.state().error; UI renders retry banner above.
    }
  }

  refresh(): void {
    if (this.lastRequest) {
      void this.remote.load(this.source, this.lastRequest, { skipCache: true });
    }
  }

  ngOnDestroy(): void {
    this.remote.cancel();
  }
}
```

## Behavior Guarantees

- **Cancellation & race safety:** Calling `load()` cancels any prior in-flight `AbortController` and ignores stale responses whose `requestId` no longer matches.
- **LRU + TTL caching:** Identical `(page, pageSize, sort, sorts, filters, filterExpression, group)` requests hit memory cache until `cacheTtlMs` expires or `maxCachedBlocks` evicts the least-recently-used block.
- **Refresh:** Pass `{ skipCache: true }` to bypass cache without clearing other pages, or call `clearCache()` after mutations.
- **Prefetch:** Call `remote.prefetch(source, nextRequest)` to warm adjacent pages without changing `loading` or `items`.
- **Validation:** Invalid payloads (non-array `items`, negative or non-integer `total`) throw a `TypeError` and populate `remote.state().error`.
- **SSR safety:** `GridRemoteDataController` creates no browser globals and cancels safely during teardown. Trigger network loads only in browser lifecycle hooks or via `TransferState`.
