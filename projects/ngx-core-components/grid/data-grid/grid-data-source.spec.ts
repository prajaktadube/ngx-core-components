import { GridRemoteDataController, type GridDataSource } from './grid-data-source';

interface Row {
  id: number;
}

describe('GridRemoteDataController', () => {
  const request = {
    page: 1,
    pageSize: 10,
    sort: null,
    filters: [],
    group: null,
  };

  it('stores successful remote results', async () => {
    const controller = new GridRemoteDataController<Row>();
    const source: GridDataSource<Row> = {
      load: async () => ({ items: [{ id: 1 }], total: 1 }),
    };

    await controller.load(source, request);

    expect(controller.state()).toEqual({
      items: [{ id: 1 }],
      total: 1,
      loading: false,
      error: null,
    });
  });

  it('preserves and reports source errors', async () => {
    const controller = new GridRemoteDataController<Row>();
    const error = new Error('Request failed');
    const source: GridDataSource<Row> = {
      load: async () => {
        throw error;
      },
    };

    await expectAsync(controller.load(source, request)).toBeRejectedWith(error);
    expect(controller.state().loading).toBeFalse();
    expect(controller.state().error).toBe(error);
  });

  it('ignores results from a cancelled stale request', async () => {
    const controller = new GridRemoteDataController<Row>();
    let resolveRequest!: (result: { items: Row[]; total: number }) => void;
    const source: GridDataSource<Row> = {
      load: () =>
        new Promise(resolve => {
          resolveRequest = resolve;
        }),
    };

    const pending = controller.load(source, request);
    controller.cancel();
    resolveRequest({ items: [{ id: 1 }], total: 1 });

    expect(await pending).toBeNull();
    expect(controller.state().items).toEqual([]);
  });

  it('tracks initial-error vs refresh-error, preserves rows on failed refresh, and supports retry', async () => {
    const controller = new GridRemoteDataController<Row>();
    let fail = true;
    const source: GridDataSource<Row> = {
      load: async () => {
        if (fail) throw new Error('Network down');
        return { items: [{ id: 1 }, { id: 2 }], total: 2, aggregates: { sum: 3 } };
      },
    };

    await expectAsync(controller.load(source, request)).toBeRejectedWithError('Network down');
    expect(controller.status()).toBe('initial-error');
    expect(controller.initialError()).toBeTruthy();
    expect(controller.refreshError()).toBeNull();

    fail = false;
    await controller.retry();
    expect(controller.status()).toBe('loaded');
    expect(controller.state().items.length).toBe(2);
    expect(controller.aggregates()).toEqual({ sum: 3 });

    fail = true;
    await expectAsync(controller.refresh()).toBeRejectedWithError('Network down');
    expect(controller.status()).toBe('refresh-error');
    expect(controller.refreshError()).toBeTruthy();
    expect(controller.state().items.length).toBe(2);
  });

  it('aborts superseded requests, rejects malformed payloads, and invalidates LRU cache cleanly', async () => {
    const controller = new GridRemoteDataController<Row>({ maxCachedBlocks: 2, cacheTtlMs: 60_000 });
    const aborts: boolean[] = [];
    let calls = 0;

    const slowSource: GridDataSource<Row> = {
      load: (req, signal) => {
        const idx = calls++;
        signal.addEventListener('abort', () => aborts.push(true));
        return new Promise(resolve => {
          setTimeout(() => resolve({ items: [{ id: req.page * 10 + idx }], total: 1 }), idx === 0 ? 40 : 5);
        });
      },
    };

    const p1 = controller.load(slowSource, { ...request, page: 1 });
    const p2 = controller.load(slowSource, { ...request, page: 2 });
    const [r1, r2] = await Promise.all([p1, p2]);
    expect(r1).toBeNull();
    expect(r2?.items[0].id).toBe(21);
    expect(aborts.length).toBe(1);

    // Cache hit for page 2
    await controller.load(slowSource, { ...request, page: 2 });
    expect(controller.cacheHits()).toBe(1);

    // Selective invalidation
    expect(controller.invalidateCache(k => k.includes('"p":2'))).toBe(1);
    expect(controller.cacheSize()).toBe(0);

    // Malformed payload rejected
    const badSource: GridDataSource<Row> = {
      load: async () => ({ items: 'oops' as unknown as Row[], total: -1 }),
    };
    await expectAsync(controller.load(badSource, { ...request, page: 3 })).toBeRejectedWithError(TypeError);

    // Empty result reports empty status
    const emptyController = new GridRemoteDataController<Row>();
    await emptyController.load({ load: async () => ({ items: [], total: 0 }) }, request);
    expect(emptyController.status()).toBe('empty');
    expect(emptyController.isEmpty()).toBeTrue();
  });
});
