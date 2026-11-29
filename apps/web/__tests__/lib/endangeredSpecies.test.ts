import {
  getLivingPlanetIndex,
  getRedList,
  getThreatenedByCountry,
  isLivingPlanetIndexData,
  isRedListData,
  isThreatenedByCountryData,
} from '@/lib/endangeredSpecies';

import {
  GBIF_META,
  LIVING_PLANET_INDEX_FIXTURE,
  OWID_META,
  RED_LIST_FIXTURE,
  THREATENED_BY_COUNTRY_FIXTURE,
  WORLD_BANK_META,
} from '../fixtures/endangeredSpecies';

describe('endangered species payload guards', () => {
  it('should accept the captured payloads', () => {
    expect(isRedListData(RED_LIST_FIXTURE)).toBe(true);
    expect(isLivingPlanetIndexData(LIVING_PLANET_INDEX_FIXTURE)).toBe(true);
    expect(isThreatenedByCountryData(THREATENED_BY_COUNTRY_FIXTURE)).toBe(true);
  });

  it.each([
    ['not an object', null],
    ['seven groups', { ...RED_LIST_FIXTURE, groups: RED_LIST_FIXTURE.groups.slice(0, 7) }],
    [
      'groups out of order',
      { ...RED_LIST_FIXTURE, groups: [...RED_LIST_FIXTURE.groups].reverse() },
    ],
    ['a negative count', { ...RED_LIST_FIXTURE, counts: { ...RED_LIST_FIXTURE.counts, EX: -1 } }],
    [
      'a fractional count',
      { ...RED_LIST_FIXTURE, counts: { ...RED_LIST_FIXTURE.counts, LC: 1.5 } },
    ],
    [
      'a missing category',
      { ...RED_LIST_FIXTURE, counts: { ...RED_LIST_FIXTURE.counts, DD: null } },
    ],
    ['a missing dataset', { ...RED_LIST_FIXTURE, dataset: { title: 'x' } }],
    [
      'an origin without a notice',
      { ...RED_LIST_FIXTURE, origin: { ...RED_LIST_FIXTURE.origin, notice: undefined } },
    ],
  ])('should reject a red list payload with %s', (_label, data) => {
    expect(isRedListData(data)).toBe(false);
  });

  it.each([
    ['not an object', 'x'],
    ['an inverted year range', { ...LIVING_PLANET_INDEX_FIXTURE, endYear: 1960 }],
    ['no regions', { ...LIVING_PLANET_INDEX_FIXTURE, regions: [] }],
    [
      'a region array of the wrong length',
      {
        ...LIVING_PLANET_INDEX_FIXTURE,
        regions: [{ ...LIVING_PLANET_INDEX_FIXTURE.regions[0], central: [1] }],
      },
    ],
    [
      'the World not first',
      {
        ...LIVING_PLANET_INDEX_FIXTURE,
        regions: [...LIVING_PLANET_INDEX_FIXTURE.regions].reverse(),
      },
    ],
    ['a missing unit', { ...LIVING_PLANET_INDEX_FIXTURE, unit: undefined }],
    ['a missing origin', { ...LIVING_PLANET_INDEX_FIXTURE, origin: undefined }],
  ])('should reject a Living Planet Index payload with %s', (_label, data) => {
    expect(isLivingPlanetIndexData(data)).toBe(false);
  });

  it.each([
    ['not an object', undefined],
    ['another year', { ...THREATENED_BY_COUNTRY_FIXTURE, year: 2018 }],
    ['no countries', { ...THREATENED_BY_COUNTRY_FIXTURE, countries: [] }],
    [
      'a negative count',
      {
        ...THREATENED_BY_COUNTRY_FIXTURE,
        countries: [{ ...THREATENED_BY_COUNTRY_FIXTURE.countries[0], birds: -2 }],
      },
    ],
    [
      'a missing group',
      {
        ...THREATENED_BY_COUNTRY_FIXTURE,
        countries: [{ ...THREATENED_BY_COUNTRY_FIXTURE.countries[0], fish: undefined }],
      },
    ],
    ['no origins', { ...THREATENED_BY_COUNTRY_FIXTURE, origins: [] }],
  ])('should reject a threatened by country payload with %s', (_label, data) => {
    expect(isThreatenedByCountryData(data)).toBe(false);
  });

  it('should accept a country with a group the source does not report', () => {
    const [first] = THREATENED_BY_COUNTRY_FIXTURE.countries;

    expect(
      isThreatenedByCountryData({
        ...THREATENED_BY_COUNTRY_FIXTURE,
        countries: [{ ...first, plants: null }],
      }),
    ).toBe(true);
  });
});

describe('endangered species reads', () => {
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
  const pathOf = (fetchMock: jest.Mock): string =>
    new URL(fetchMock.mock.calls[0][0] as string).pathname;

  it('should read the red list endpoint', async () => {
    const fetchMock = respondWith(RED_LIST_FIXTURE, GBIF_META);

    const result = await getRedList();

    if (result.kind !== 'ok') throw new Error('expected an ok result');
    expect(result.payload.data).toEqual(RED_LIST_FIXTURE);
    expect(pathOf(fetchMock)).toBe('/api/v1/endangered-species/red-list');
  });

  it('should read the Living Planet Index endpoint', async () => {
    const fetchMock = respondWith(LIVING_PLANET_INDEX_FIXTURE, OWID_META);

    const result = await getLivingPlanetIndex();

    if (result.kind !== 'ok') throw new Error('expected an ok result');
    expect(result.payload.data.regions).toHaveLength(6);
    expect(pathOf(fetchMock)).toBe('/api/v1/endangered-species/living-planet-index');
  });

  it('should read the threatened by country endpoint', async () => {
    const fetchMock = respondWith(THREATENED_BY_COUNTRY_FIXTURE, WORLD_BANK_META);

    const result = await getThreatenedByCountry();

    if (result.kind !== 'ok') throw new Error('expected an ok result');
    expect(result.payload.data.year).toBe(2022);
    expect(pathOf(fetchMock)).toBe('/api/v1/endangered-species/threatened-by-country');
  });

  it('should treat a malformed payload as a failed read', async () => {
    respondWith({ ...RED_LIST_FIXTURE, groups: [] }, GBIF_META);

    await expect(getRedList()).rejects.toThrow('Red List data could not be fetched');
  });
});
