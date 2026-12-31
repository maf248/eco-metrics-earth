import {
  getBurnedArea,
  getBurnedAreaToDate,
  getBurnedLandCover,
  getWildfireEmissions,
} from '@/lib/wildfires';

import {
  BURNED_AREA_FIXTURE,
  EMISSIONS_FIXTURE,
  LAND_COVER_FIXTURE,
  WILDFIRES_META,
  YEAR_TO_DATE_FIXTURE,
} from '../fixtures/wildfires';

const [world, ...others] = YEAR_TO_DATE_FIXTURE.entities;

describe('wildfires reads', () => {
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
      json: async () => ({ success: true, status: 200, data, meta: WILDFIRES_META }),
    }));
    global.fetch = fetchMock as unknown as typeof global.fetch;
    return fetchMock;
  };

  it.each([
    ['burned-area', getBurnedArea, BURNED_AREA_FIXTURE],
    ['year-to-date', getBurnedAreaToDate, YEAR_TO_DATE_FIXTURE],
    ['land-cover', getBurnedLandCover, LAND_COVER_FIXTURE],
    ['emissions', getWildfireEmissions, EMISSIONS_FIXTURE],
  ])('should read the %s endpoint and return data with its meta', async (path, read, data) => {
    const fetchMock = respondWith(data);

    await expect(read()).resolves.toEqual({ kind: 'ok', payload: { data, meta: WILDFIRES_META } });
    expect(new URL(fetchMock.mock.calls[0][0] as string).pathname).toBe(
      `/api/v1/wildfires/${path}`,
    );
  });

  it.each<[string, () => Promise<unknown>, unknown]>([
    ['burned area without units', getBurnedArea, { ...BURNED_AREA_FIXTURE, units: {} }],
    [
      'burned area without the credit of the land area',
      getBurnedArea,
      { ...BURNED_AREA_FIXTURE, landAreaOrigin: undefined },
    ],
    [
      'burned area with a short series',
      getBurnedArea,
      { ...BURNED_AREA_FIXTURE, entities: [{ ...BURNED_AREA_FIXTURE.entities[0], area: [1] }] },
    ],
    ['a missing payload', getBurnedAreaToDate, null],
    [
      'year to date without its last week',
      getBurnedAreaToDate,
      { ...YEAR_TO_DATE_FIXTURE, lastWeek: undefined },
    ],
    [
      'year to date with 51 weeks',
      getBurnedAreaToDate,
      { ...YEAR_TO_DATE_FIXTURE, entities: [{ ...world, low: world.low.slice(1) }] },
    ],
    [
      'year to date without World',
      getBurnedAreaToDate,
      { ...YEAR_TO_DATE_FIXTURE, entities: others },
    ],
    [
      'land cover without forests',
      getBurnedLandCover,
      { ...LAND_COVER_FIXTURE, world: { ...LAND_COVER_FIXTURE.world, forests: undefined } },
    ],
    ['land cover that is not an object', getBurnedLandCover, []],
    ['land cover without years', getBurnedLandCover, { ...LAND_COVER_FIXTURE, endYear: undefined }],
    ['emissions without a unit', getWildfireEmissions, { ...EMISSIONS_FIXTURE, unit: undefined }],
    ['emissions without a source', getWildfireEmissions, { ...EMISSIONS_FIXTURE, origin: {} }],
  ])('should reject %s', async (_label, read, data) => {
    respondWith(data);

    await expect(read()).rejects.toThrow('could not be fetched');
  });
});
