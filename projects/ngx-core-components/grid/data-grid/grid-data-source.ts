import { computed, signal } from '@angular/core';
import type { GridDataStateChangeEvent, GridGroupResult } from './models';

export type GridDataSourceRequest = GridDataStateChangeEvent;

export type GridRemoteStatus = 'idle' | 'loading' | 'loaded' | 'empty' | 'initial-error' | 'refresh-error';

export interface GridDataSourceResult<T> {
  items: T[];
  total: number;
  /** Optional server-computed group results. */
  groups?: GridGroupResult[];
  /** Optional server-computed aggregate summary values. */
  aggregates?: Record<string, unknown>;
}

export interface GridDataSource<T> {
  load(request: GridDataSourceRequest, signal: AbortSignal): Promise<GridDataSourceResult<T>>;
}

export interface GridDataSourceState<T> {
  items: T[];
  total: number;
  loading: boolean;
  error: unknown | null;
}

export interface GridRemoteCacheOptions {
  /** Maximum cached query blocks kept in memory (LRU eviction). Default: 25. */
  maxCachedBlocks?: number;
  /** Time-to-live for cached blocks in ms. Default: 60_000 (1 minute). */
  cacheTtlMs?: number;
}

interface CacheEntry<T> {
  result: GridDataSourceResult<T>;
  timestamp: number;
}

export class GridRemoteDataController<T> {
  readonly state = signal<GridDataSourceState<T>>({
    items: [],
    total: 0,
    loading: false,
    error: null,
  });

  readonly cacheHits = signal(0);
  readonly cacheSize = signal(0);
  readonly groups = signal<GridGroupResult[]>([]);
  readonly aggregates = signal<Record<string, unknown> | null>(null);
  readonly lastRequest = signal<GridDataSourceRequest | null>(null);
  private readonly hasLoadedOnce = signal(false);
  private lastSource: GridDataSource<T> | null = null;

  readonly isInitialLoading = computed(() => this.state().loading && !this.hasLoadedOnce());
  readonly isRefreshing = computed(() => this.state().loading && this.hasLoadedOnce());
  readonly isEmpty = computed(
    () =>
      this.hasLoadedOnce() && !this.state().loading && this.state().error === null && this.state().items.length === 0
  );
  readonly initialError = computed(() => (!this.hasLoadedOnce() ? this.state().error : null));
  readonly refreshError = computed(() => (this.hasLoadedOnce() ? this.state().error : null));
  readonly status = computed<GridRemoteStatus>(() => {
    const s = this.state();
    if (s.loading) return 'loading';
    if (s.error !== null) return this.hasLoadedOnce() ? 'refresh-error' : 'initial-error';
    if (!this.hasLoadedOnce()) return 'idle';
    return s.items.length === 0 ? 'empty' : 'loaded';
  });

  private activeRequest: AbortController | null = null;
  private requestId = 0;
  private readonly cache = new Map<string, CacheEntry<T>>();
  private readonly maxCachedBlocks: number;
  private readonly cacheTtlMs: number;

  constructor(options?: GridRemoteCacheOptions) {
    this.maxCachedBlocks = Math.max(1, options?.maxCachedBlocks ?? 25);
    this.cacheTtlMs = Math.max(0, options?.cacheTtlMs ?? 60_000);
  }

  buildCacheKey(request: GridDataSourceRequest): string {
    return JSON.stringify({
      p: request.page,
      ps: request.pageSize,
      s: request.sort,
      ss: request.sorts ?? [],
      f: request.filters,
      fe: request.filterExpression ?? null,
      g: request.group,
    });
  }

  private getCached(key: string): GridDataSourceResult<T> | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (this.cacheTtlMs > 0 && Date.now() - entry.timestamp > this.cacheTtlMs) {
      this.cache.delete(key);
      this.cacheSize.set(this.cache.size);
      return null;
    }
    // Refresh LRU order
    this.cache.delete(key);
    this.cache.set(key, entry);
    return entry.result;
  }

  private setCached(key: string, result: GridDataSourceResult<T>): void {
    if (this.cache.has(key)) this.cache.delete(key);
    this.cache.set(key, { result, timestamp: Date.now() });
    while (this.cache.size > this.maxCachedBlocks) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey !== undefined) this.cache.delete(oldestKey);
    }
    this.cacheSize.set(this.cache.size);
  }

  clearCache(): void {
    this.cache.clear();
    this.cacheSize.set(0);
    this.cacheHits.set(0);
  }

  /** Invalidates all cached blocks or only those matching a predicate on the cache key. */
  invalidateCache(predicate?: (cacheKey: string) => boolean): number {
    if (!predicate) {
      const removed = this.cache.size;
      this.clearCache();
      return removed;
    }
    let removed = 0;
    for (const key of Array.from(this.cache.keys())) {
      if (predicate(key)) {
        this.cache.delete(key);
        removed++;
      }
    }
    this.cacheSize.set(this.cache.size);
    return removed;
  }

  /** Forces a fresh reload of the most recent request, bypassing cache. */
  async refresh(): Promise<GridDataSourceState<T> | null> {
    if (!this.lastSource || !this.lastRequest()) return null;
    return this.load(this.lastSource, this.lastRequest()!, { skipCache: true });
  }

  /** Retries the most recent failed request without consulting cache. */
  async retry(): Promise<GridDataSourceState<T> | null> {
    return this.refresh();
  }

  async load(
    source: GridDataSource<T>,
    request: GridDataSourceRequest,
    options?: { skipCache?: boolean }
  ): Promise<GridDataSourceState<T> | null> {
    this.lastSource = source;
    this.lastRequest.set(request);
    const key = this.buildCacheKey(request);
    if (!options?.skipCache) {
      const hit = this.getCached(key);
      if (hit) {
        this.cancel();
        this.cacheHits.update(c => c + 1);
        this.groups.set(hit.groups ?? []);
        this.aggregates.set(hit.aggregates ?? null);
        this.hasLoadedOnce.set(true);
        const nextState = { items: hit.items, total: hit.total, loading: false, error: null };
        this.state.set(nextState);
        return nextState;
      }
    }

    this.cancel();
    const requestId = ++this.requestId;
    const controller = new AbortController();
    this.activeRequest = controller;
    this.state.update(state => ({ ...state, loading: true, error: null }));

    try {
      const result = await source.load(request, controller.signal);
      if (controller.signal.aborted || requestId !== this.requestId) {
        return null;
      }
      if (!Array.isArray(result.items) || !Number.isInteger(result.total) || result.total < 0) {
        throw new TypeError('Grid data source must return an items array and a non-negative integer total.');
      }

      this.setCached(key, result);
      this.groups.set(result.groups ?? []);
      this.aggregates.set(result.aggregates ?? null);
      this.hasLoadedOnce.set(true);
      const nextState = { items: result.items, total: result.total, loading: false, error: null };
      this.state.set(nextState);
      this.activeRequest = null;
      return nextState;
    } catch (error) {
      if (controller.signal.aborted || requestId !== this.requestId) {
        return null;
      }

      this.state.update(state => ({ ...state, loading: false, error }));
      this.activeRequest = null;
      throw error;
    }
  }

  /** Prefetch a future page/block into the LRU cache without disturbing active state. */
  async prefetch(source: GridDataSource<T>, request: GridDataSourceRequest): Promise<void> {
    const key = this.buildCacheKey(request);
    if (this.getCached(key)) return;
    const controller = new AbortController();
    try {
      const result = await source.load(request, controller.signal);
      if (Array.isArray(result.items) && Number.isInteger(result.total) && result.total >= 0) {
        this.setCached(key, result);
      }
    } catch {
      // Prefetch failures are non-fatal
    }
  }

  cancel(): void {
    this.requestId++;
    this.activeRequest?.abort();
    this.activeRequest = null;
    this.state.update(state => ({ ...state, loading: false }));
  }
}
