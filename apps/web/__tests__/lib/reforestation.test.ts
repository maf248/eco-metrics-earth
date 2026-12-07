import {
  getForestComposition,
  getForestExpansion,
  getMangroves,
  getRestoration,
  isForestCompositionData,
  isForestExpansionData,
  isMangrovesData,
  isRestorationData,
} from '@/lib/reforestation';

import {
  COMPOSITION,
  COMPOSITION_META,
  EXPANSION,
  EXPANSION_META,
  MANGROVES,
  MANGROVES_META,
  RESTORATION,
  RESTORATION_META,
} from '../fixtures/reforestation';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

describe('reforestation loaders', () => {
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
    [getForestComposition, '/reforestation/forest-composition', COMPOSITION, COMPOSITION_META],
    [getForestExpansion, '/reforestation/forest-expansion', EXPANSION, EXPANSION_META],
    [getRestoration, '/reforestation/restoration', RESTORATION, RESTORATION_META],
    [getMangroves, '/reforestation/mangroves', MANGROVES, MANGROVES_META],
  ] as const;

  it.each(LOADERS)('should resolve ok from %p path', async (loader, path, data, meta) => {
    const fetchMock = respondWith(data, meta);

    const result = await loader();

    if (result.kind !== 'ok') throw new Error('expected an ok result');
    expect(result.payload.data).toEqual(data);
    expect(new URL(fetchMock.mock.calls[0][0] as string).pathname).toBe(`/api/v1${path}`);
  });

  it.each(LOADERS)(
    'should throw on a payload of the wrong shape for %p',
    async (loader, _p, _d, meta) => {
      respondWith({ startYear: 'x' }, meta);

      await expect(loader()).rejects.toThrow();
    },
  );
});

describe('reforestation shape guards', () => {
  it('should accept the payloads', () => {
    expect(isForestCompositionData(COMPOSITION)).toBe(true);
    expect(isForestExpansionData(EXPANSION)).toBe(true);
    expect(isMangrovesData(MANGROVES)).toBe(true);
    expect(isRestorationData(RESTORATION)).toBe(true);
  });

  it('should reject a composition without World or with a series of the wrong length', () => {
    const noWorld = clone(COMPOSITION);
    noWorld.entities.shift();
    const short = clone(COMPOSITION);
    short.entities[0].planted.pop();

    expect(isForestCompositionData(noWorld)).toBe(false);
    expect(isForestCompositionData(short)).toBe(false);
  });

  it('should accept null values in the composition and reject a string one', () => {
    const broken = clone(COMPOSITION) as unknown as { entities: { planted: unknown[] }[] };
    broken.entities[0].planted[0] = '9';

    expect(isForestCompositionData(COMPOSITION)).toBe(true);
    expect(isForestCompositionData(broken)).toBe(false);
  });

  it('should reject an expansion with an unknown period or a wrong length', () => {
    const unknown = clone(EXPANSION) as unknown as { periods: { id: string }[] };
    unknown.periods[4].id = '2025-2030';
    const short = clone(EXPANSION);
    short.entities[0].afforestation.pop();
    const empty = clone(EXPANSION);
    empty.entities = [];

    expect(isForestExpansionData(unknown)).toBe(false);
    expect(isForestExpansionData(short)).toBe(false);
    expect(isForestExpansionData(empty)).toBe(false);
  });

  it('should reject an expansion that holds the World entity', () => {
    const withWorld = clone(EXPANSION);
    withWorld.entities[0].code = 'OWID_WRL';

    expect(isForestExpansionData(withWorld)).toBe(false);
  });

  it('should accept a mangrove payload without a restoration and reject a malformed one', () => {
    const none = clone(MANGROVES);
    none.restoration = null;
    const broken = clone(MANGROVES) as unknown as { restoration: Record<string, unknown> };
    broken.restoration.year = 'x';

    expect(isMangrovesData(none)).toBe(true);
    expect(isMangrovesData(broken)).toBe(false);
  });

  it('should reject a restoration payload missing a section or with a bad share', () => {
    const missing = clone(RESTORATION) as unknown as Record<string, unknown>;
    delete missing.trees;
    const share = clone(RESTORATION);
    share.pledges.documentedShare = 25;
    const range = clone(RESTORATION);
    range.potential.gigatonnesCarbonRange = [1] as unknown as [number, number];
    const countries = clone(RESTORATION);
    countries.treeCoverChange.countries = [];

    expect(isRestorationData(missing)).toBe(false);
    expect(isRestorationData(share)).toBe(false);
    expect(isRestorationData(range)).toBe(false);
    expect(isRestorationData(countries)).toBe(false);
  });

  it('should reject a fra value with an unknown measure', () => {
    const fra = clone(RESTORATION) as unknown as { fra: { values: { measure: string }[] } };
    fra.fra.values[0].measure = 'gain';

    expect(isRestorationData(fra)).toBe(false);
  });
});
