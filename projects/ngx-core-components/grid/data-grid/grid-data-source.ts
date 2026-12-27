import { signal } from '@angular/core';
import type { GridDataStateChangeEvent } from './models';

export type GridDataSourceRequest = GridDataStateChangeEvent;

export interface GridDataSourceResult<T> {
  items: T[];
  total: number;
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

  async load(
    source: GridDataSource<T>,
    request: GridDataSourceRequest,
    options?: { skipCache?: boolean }
  ): Promise<GridDataSourceState<T> | null> {
    const key = this.buildCacheKey(request);
    if (!options?.skipCache) {
      const hit = this.getCached(key);
      if (hit) {
        this.cancel();
        this.cacheHits.update(c => c + 1);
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
