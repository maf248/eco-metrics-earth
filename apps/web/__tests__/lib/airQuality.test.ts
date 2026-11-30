import {
  getAirEmissions,
  getLifeExpectancy,
  getPm25,
  getPm25Exposure,
  getPm25Sources,
} from '@/lib/airQuality';

import {
  EMISSIONS_FIXTURE,
  EXPOSURE_FIXTURE,
  LIFE_EXPECTANCY_FIXTURE,
  OWID_META,
  PM25_FIXTURE,
  SOURCES_FIXTURE,
} from '../fixtures/airQuality';

const READS = {
  pm25: { read: getPm25, path: 'pm25', data: PM25_FIXTURE },
  emissions: { read: getAirEmissions, path: 'emissions', data: EMISSIONS_FIXTURE },
  lifeExpectancy: {
    read: getLifeExpectancy,
    path: 'life-expectancy',
    data: LIFE_EXPECTANCY_FIXTURE,
  },
  exposure: { read: getPm25Exposure, path: 'exposure', data: EXPOSURE_FIXTURE },
  sources: { read: getPm25Sources, path: 'sources', data: SOURCES_FIXTURE },
};

describe('air quality reads', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  const respondWith = (data: unknown): jest.Mock => {
    const fetchMock = jest.fn().mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ success: true, status: 200, data, meta: OWID_META }),
    }));
    global.fetch = fetchMock as unknown as typeof global.fetch;
    return fetchMock;
  };

  it.each(Object.values(READS))(
    'should read the $path endpoint and return data with its meta',
    async ({ read, path, data }) => {
      const fetchMock = respondWith(data);

      const result = await read();

      expect(result).toEqual({ kind: 'ok', payload: { data, meta: OWID_META } });
      expect(new URL(fetchMock.mock.calls[0][0] as string).pathname).toBe(
        `/api/v1/air-quality/${path}`,
      );
    },
  );

  const [world] = PM25_FIXTURE.entities;
  const [lifeWorld] = LIFE_EXPECTANCY_FIXTURE.entities;
  const [sourcesWorld] = SOURCES_FIXTURE.entities;

  it.each<[keyof typeof READS, string, unknown]>([
    ['pm25', 'a short array', { ...PM25_FIXTURE, entities: [{ ...world, pm25: [1] }] }],
    ['pm25', 'no World', { ...PM25_FIXTURE, entities: PM25_FIXTURE.entities.slice(1) }],
    ['pm25', 'no origin', { ...PM25_FIXTURE, origin: undefined }],
    ['pm25', 'no unit', { ...PM25_FIXTURE, unit: undefined }],
    [
      'emissions',
      'a pollutant missing',
      { ...EMISSIONS_FIXTURE, pollutants: EMISSIONS_FIXTURE.pollutants.slice(1) },
    ],
    [
      'emissions',
      'pollutants in another order',
      { ...EMISSIONS_FIXTURE, pollutants: [...EMISSIONS_FIXTURE.pollutants].reverse() },
    ],
    [
      'lifeExpectancy',
      'no population',
      { ...LIFE_EXPECTANCY_FIXTURE, entities: [{ ...lifeWorld, population: null }] },
    ],
    ['lifeExpectancy', 'no publication', { ...LIFE_EXPECTANCY_FIXTURE, dataset: {} }],
    ['exposure', 'null', null],
    ['exposure', 'no years', { ...EXPOSURE_FIXTURE, startYear: undefined }],
    ['exposure', 'a null share', { ...EXPOSURE_FIXTURE, aboveExtreme: [1, null, 2] }],
    ['sources', 'null', null],
    ['sources', 'no World', { ...SOURCES_FIXTURE, entities: SOURCES_FIXTURE.entities.slice(1) }],
    [
      'sources',
      'a share missing',
      { ...SOURCES_FIXTURE, entities: [{ ...sourcesWorld, shares: { homes: 1 } }] },
    ],
    [
      'sources',
      'an entity without a name',
      { ...SOURCES_FIXTURE, entities: [sourcesWorld, { code: 'ARG' }] },
    ],
    ['sources', 'a source missing', { ...SOURCES_FIXTURE, sources: [] }],
  ])('should reject a %s payload with %s', async (key, _what, data) => {
    respondWith(data);

    await expect(READS[key].read()).rejects.toThrow();
  });
});
