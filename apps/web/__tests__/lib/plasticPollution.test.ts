import {
  getPlasticCountries,
  getPlasticLeakage,
  getPlasticOutlook,
  getPlasticsUse,
  getPlasticWaste,
  isCountriesData,
  isLeakageData,
  isOutlookData,
  isPlasticsUseData,
  isWasteData,
} from '@/lib/plasticPollution';

import {
  COUNTRIES,
  COUNTRIES_META,
  LEAKAGE,
  LEAKAGE_META,
  OUTLOOK,
  OUTLOOK_META,
  PLASTICS_USE,
  PLASTICS_USE_META,
  WASTE,
  WASTE_META,
} from '../fixtures/plasticPollution';

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

describe('plastic pollution loaders', () => {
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
    [getPlasticsUse, '/plastic-pollution/plastics-use', PLASTICS_USE, PLASTICS_USE_META],
    [getPlasticWaste, '/plastic-pollution/waste', WASTE, WASTE_META],
    [getPlasticLeakage, '/plastic-pollution/leakage', LEAKAGE, LEAKAGE_META],
    [getPlasticCountries, '/plastic-pollution/countries', COUNTRIES, COUNTRIES_META],
    [getPlasticOutlook, '/plastic-pollution/outlook', OUTLOOK, OUTLOOK_META],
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

describe('plastic pollution shape guards', () => {
  it('should accept the real payloads', () => {
    expect(isPlasticsUseData(PLASTICS_USE)).toBe(true);
    expect(isWasteData(WASTE)).toBe(true);
    expect(isLeakageData(LEAKAGE)).toBe(true);
    expect(isCountriesData(COUNTRIES)).toBe(true);
    expect(isOutlookData(OUTLOOK)).toBe(true);
  });

  it('should reject a series of the wrong length', () => {
    const use = clone(PLASTICS_USE);
    use.world.use.pop();
    const waste = clone(WASTE);
    waste.regions[2].recycled.pop();
    const outlook = clone(OUTLOOK);
    outlook.scenarios[1].use.pop();

    expect(isPlasticsUseData(use)).toBe(false);
    expect(isWasteData(waste)).toBe(false);
    expect(isOutlookData(outlook)).toBe(false);
  });

  it('should reject a payload whose World is not first', () => {
    const waste = clone(WASTE);
    waste.regions.reverse();

    expect(isWasteData(waste)).toBe(false);
  });

  it('should reject a leakage payload whose environment has no World', () => {
    const leakage = clone(LEAKAGE);
    leakage.environment.regions = leakage.environment.regions.filter(({ id }) => id !== 'world');

    expect(isLeakageData(leakage)).toBe(false);
  });

  it('should reject scenarios out of order or missing', () => {
    const outlook = clone(OUTLOOK);
    outlook.scenarios.reverse();
    const missing = clone(OUTLOOK);
    missing.scenarios.pop();

    expect(isOutlookData(outlook)).toBe(false);
    expect(isOutlookData(missing)).toBe(false);
  });

  it('should reject a leakage payload without its cited figures', () => {
    const leakage = clone(LEAKAGE) as unknown as Record<string, unknown>;
    delete leakage.garbagePatch;

    expect(isLeakageData(leakage)).toBe(false);
  });

  it('should accept null values in the countries and reject a string one', () => {
    const countries = clone(COUNTRIES);
    countries.entities[1].perCapita = null;
    const broken = clone(COUNTRIES) as unknown as { entities: { total: unknown }[] };
    broken.entities[1].total = '9';

    expect(isCountriesData(countries)).toBe(true);
    expect(isCountriesData(broken)).toBe(false);
  });

  it('should reject countries without World', () => {
    const countries = clone(COUNTRIES);
    countries.entities = countries.entities.filter(({ code }) => code !== 'OWID_WRL');

    expect(isCountriesData(countries)).toBe(false);
  });
});
