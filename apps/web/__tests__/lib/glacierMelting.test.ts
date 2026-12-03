import {
  getGlacierGlobalMassChange,
  getGlacierRegions,
  getReferenceGlaciers,
  getSeaIce,
} from '@/lib/glacierMelting';

import {
  GLOBAL_MASS_CHANGE,
  GLOBAL_MASS_CHANGE_META,
  REFERENCE_GLACIERS,
  REFERENCE_GLACIERS_META,
  REGIONS,
  REGIONS_META,
  SEA_ICE,
  SEA_ICE_META,
} from '../fixtures/glacierMelting';

describe('glacier melting loaders', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  const respondWith = (data: unknown, meta: unknown): jest.Mock => {
    const fetchMock = jest.fn().mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ success: true, status: 200, data, meta }),
    }));
    global.fetch = fetchMock as unknown as typeof global.fetch;
    return fetchMock;
  };

  const LOADERS = [
    [
      'getGlacierGlobalMassChange',
      getGlacierGlobalMassChange,
      '/glacier-melting/global-mass-change',
      GLOBAL_MASS_CHANGE,
      GLOBAL_MASS_CHANGE_META,
    ],
    ['getGlacierRegions', getGlacierRegions, '/glacier-melting/regions', REGIONS, REGIONS_META],
    [
      'getReferenceGlaciers',
      getReferenceGlaciers,
      '/glacier-melting/reference-glaciers',
      REFERENCE_GLACIERS,
      REFERENCE_GLACIERS_META,
    ],
    ['getSeaIce', getSeaIce, '/glacier-melting/sea-ice', SEA_ICE, SEA_ICE_META],
  ] as const;

  it.each(LOADERS)(
    '%s should resolve ok from its own path',
    async (_n, loader, path, data, meta) => {
      const fetchMock = respondWith(data, meta);

      const result = await loader();

      if (result.kind !== 'ok') throw new Error('expected an ok result');
      expect(result.payload.data).toEqual(data);
      expect(new URL(fetchMock.mock.calls[0][0] as string).pathname).toBe(`/api/v1${path}`);
    },
  );

  it.each(LOADERS)('%s should resolve provider-unavailable on a 502', async (_n, loader) => {
    global.fetch = jest.fn().mockImplementation(async () => ({
      ok: false,
      status: 502,
      json: async () => ({ success: false, error: 'Data provider unavailable', status: 502 }),
    })) as unknown as typeof global.fetch;

    await expect(loader()).resolves.toEqual({ kind: 'provider-unavailable' });
  });

  it.each(LOADERS)(
    '%s should reject a payload with the wrong shape',
    async (_n, loader, _p, _d, meta) => {
      respondWith({ unexpected: true }, meta);

      await expect(loader()).rejects.toThrow();
    },
  );

  it.each(LOADERS)('%s should not throw when the network fails', async (_n, loader) => {
    global.fetch = jest.fn().mockRejectedValue(new Error('down')) as unknown as typeof global.fetch;

    await expect(loader()).rejects.toThrow();
  });
});
