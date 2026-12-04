import {
  PLASTIC_FATE_IDS,
  PLASTIC_REGION_IDS,
  PLASTIC_SCENARIO_IDS,
  PLASTIC_WORLD_REGION_ID,
} from '../../src';
import type {
  ApiResponse,
  DataSourceOrigin,
  PlasticApplication,
  PlasticCountriesData,
  PlasticCountryEntity,
  PlasticFloatingEstimate,
  PlasticGarbagePatch,
  PlasticLeakageData,
  PlasticOutlookData,
  PlasticPublication,
  PlasticScenario,
  PlasticWasteData,
  PlasticsUseData,
} from '../../src';

const origin: DataSourceOrigin = {
  producer: 'Producer',
  title: 'Title',
  url: 'https://example.org/',
  license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
};

const dataset: PlasticPublication = { title: 'Dataset', citation: 'Citation, doi:10.0/x' };

const scenario: PlasticScenario = {
  id: 'baseline',
  name: 'Baseline',
  waste: [353.3],
  leakage: [22.1],
  leakageMacro: [19.4],
  leakageMicro: [2.7],
  oceanStock: [30.4],
  use: [459.7],
};

describe('plastic pollution wire types', () => {
  it('should export the world region id', () => {
    expect(PLASTIC_WORLD_REGION_ID).toBe('world');
  });

  it('should list the 15 OECD regions in payload order', () => {
    expect(PLASTIC_REGION_IDS).toHaveLength(15);
    expect(PLASTIC_REGION_IDS[0]).toBe('CAN');
    expect(PLASTIC_REGION_IDS[14]).toBe('S_O');
    expect(new Set(PLASTIC_REGION_IDS).size).toBe(15);
  });

  it('should list the fates in stacking order', () => {
    expect(PLASTIC_FATE_IDS).toEqual(['recycled', 'incinerated', 'landfilled', 'mismanaged']);
  });

  it('should list the scenarios with the baseline first', () => {
    expect(PLASTIC_SCENARIO_IDS).toEqual(['baseline', 'regional-action', 'global-ambition']);
  });

  it('should accept null in every value of a countries entity', () => {
    const entity: PlasticCountryEntity = {
      code: 'XXX',
      iso2: null,
      name: 'Nowhere',
      total: null,
      perCapita: null,
      wastePerCapita: null,
    };

    expect(entity.total).toBeNull();
  });

  it('should keep the bundled series non-nullable', () => {
    const waste: PlasticWasteData = {
      startYear: 2000,
      endYear: 2000,
      unit: 'Mt',
      dataset,
      regions: [
        {
          id: 'world',
          name: 'World',
          recycled: [1],
          incinerated: [1],
          landfilled: [1],
          mismanaged: [1],
        },
      ],
      origin,
    };
    // @ts-expect-error null is not a value of a bundled series
    const bad: PlasticScenario = { ...scenario, leakage: [null] };
    // @ts-expect-error null is not a value of a bundled series
    waste.regions[0].recycled = [null];

    expect(bad).toBeDefined();
  });

  it('should type the five payloads and their envelope', () => {
    const application: PlasticApplication = { id: 'packaging', name: 'Packaging', values: [1] };
    const use: PlasticsUseData = {
      startYear: 1990,
      endYear: 1990,
      unit: 'Mt',
      dataset,
      world: { use: [1], primary: [1], secondary: [0] },
      applications: [application],
      origin,
    };
    const garbagePatch: PlasticGarbagePatch = {
      massTonnes: 79000,
      rangeTonnes: [45000, 129000],
      areaKm2: 1600000,
      fishingNetShare: 0.46,
      microplasticPieceShare: 0.94,
      microplasticMassShare: 0.08,
      years: [2015, 2016],
      origin,
    };
    const floatingPlastic: PlasticFloatingEstimate = { massTonnes: 3200000, year: 2020, origin };
    const leakage: PlasticLeakageData = {
      startYear: 2000,
      endYear: 2000,
      unit: 'Mt',
      dataset,
      regions: [
        {
          id: 'world',
          name: 'World',
          toWater: [1],
          toOcean: [1],
          riversStock: [1],
          oceanStock: [1],
        },
      ],
      environment: { year: 2019, regions: [{ id: 'world', macro: 19.4, micro: 2.7 }] },
      garbagePatch,
      floatingPlastic,
      origin,
    };
    const outlook: PlasticOutlookData = {
      startYear: 2019,
      endYear: 2019,
      unit: 'Mt',
      dataset,
      scenarios: [scenario],
      origin,
    };
    const countries: PlasticCountriesData = {
      year: 2020,
      unit: 't',
      perCapitaUnit: 'kg',
      dataset: { name: 'Dataset', version: '2026-01-14' },
      origin,
      openBurningShare: 0.57,
      entities: [],
    };
    const response: ApiResponse<PlasticCountriesData> = {
      success: true,
      data: countries,
      status: 200,
      meta: {
        source: { provider: 'p', license: 'l', sourceUrl: 'u', lastUpdated: '2026-01-14' },
        fetchedAt: '2026-12-04T00:00:00.000Z',
      },
    };

    expect([use, leakage, outlook, response]).toHaveLength(4);
  });
});
