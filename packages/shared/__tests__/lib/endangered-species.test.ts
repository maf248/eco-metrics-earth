import {
  IUCN_CATEGORY_CODES,
  SPECIES_GROUP_IDS,
  THREATENED_GROUP_IDS,
  type ApiResponse,
  type DataSourceOrigin,
  type IucnCategoryCounts,
  type LivingPlanetIndexData,
  type LivingPlanetIndexRegion,
  type RedListData,
  type ThreatenedByCountryData,
  type ThreatenedCountry,
} from '../../src';

const origin: DataSourceOrigin = {
  producer: 'Producer',
  title: 'Title',
  url: 'https://example.org/',
  license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
};

const counts: IucnCategoryCounts = {
  LC: 10,
  NT: 2,
  VU: 3,
  EN: 4,
  CR: 5,
  EW: 0,
  EX: 1,
  DD: 6,
};

describe('endangered species wire types', () => {
  it('should keep the eight Red List codes in their fixed order', () => {
    expect(IUCN_CATEGORY_CODES).toEqual(['LC', 'NT', 'VU', 'EN', 'CR', 'EW', 'EX', 'DD']);
  });

  it('should keep the eight taxonomic groups in their fixed order', () => {
    expect(SPECIES_GROUP_IDS).toEqual([
      'mammals',
      'birds',
      'amphibians',
      'reptiles',
      'fishes',
      'insects',
      'plants',
      'fungi',
    ]);
  });

  it('should keep the four threatened groups in their fixed order', () => {
    expect(THREATENED_GROUP_IDS).toEqual(['mammals', 'birds', 'fish', 'plants']);
  });

  it('should represent a country with a group not reported as null', () => {
    const country: ThreatenedCountry = {
      code: 'ARG',
      name: 'Argentina',
      mammals: 39,
      birds: 54,
      fish: 83,
      plants: null,
    };

    expect(country.plants).toBeNull();
  });

  it('should represent years with no value in a Living Planet Index region as null', () => {
    const region: LivingPlanetIndexRegion = {
      code: 'world',
      name: 'World',
      central: [1, null],
      lower: [1, null],
      upper: [1, null],
    };

    expect(region.central[1]).toBeNull();
  });

  it('should never allow a null count in a Red List category', () => {
    const invalid: IucnCategoryCounts = {
      ...counts,
      // @ts-expect-error a category count is always a number, never null
      LC: null,
    };

    expect(invalid.LC).toBeNull();
  });

  it('should accept the Red List payload inside the response envelope', () => {
    const data: RedListData = {
      dataset: {
        title: 'The IUCN Red List of Threatened Species',
        doi: '10.15468/0qnb58',
        url: 'https://www.gbif.org/dataset/19491596-35ae-4a91-9a98-85cf505f1bd3',
        publishedAt: '2026-07-28',
      },
      counts,
      groups: SPECIES_GROUP_IDS.map((id) => ({ id, name: id, counts })),
      origin,
    };
    const response: ApiResponse<RedListData> = {
      success: true,
      data,
      status: 200,
      meta: {
        source: {
          provider: 'GBIF',
          license: 'CC BY 4.0',
          sourceUrl: 'https://www.gbif.org',
          lastUpdated: '2026-07-30T00:00:00.000Z',
        },
        fetchedAt: '2026-11-28T00:00:00.000Z',
        stale: false,
      },
    };

    expect(response.success && response.data.groups).toHaveLength(8);
  });

  it('should accept the Living Planet Index and threatened by country payloads', () => {
    const index: LivingPlanetIndexData = {
      startYear: 1970,
      endYear: 1971,
      baseYear: 1970,
      unit: 'Index (1970 = 1)',
      regions: [
        { code: 'world', name: 'World', central: [1, 0.98], lower: [1, 0.9], upper: [1, 1] },
      ],
      origin,
    };
    const byCountry: ThreatenedByCountryData = {
      year: 2022,
      countries: [
        { code: 'BRA', name: 'Brazil', mammals: 97, birds: 155, fish: 360, plants: 1346 },
      ],
      origins: [origin],
    };

    expect(index.regions[0].central).toEqual([1, 0.98]);
    expect(byCountry.countries[0].plants).toBe(1346);
  });
});
