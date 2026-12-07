import { FOREST_EXPANSION_PERIOD_IDS } from '../../src';
import type {
  ApiResponse,
  CitedFigure,
  DataSourceOrigin,
  ForestCompositionData,
  ForestExpansionData,
  ForestExpansionEntity,
  ForestExpansionPeriod,
  MangroveEntity,
  MangroveRestoration,
  MangrovesData,
  RestorationData,
  TreeCoverChangeData,
} from '../../src';

const origin: DataSourceOrigin = {
  producer: 'Producer',
  title: 'Title',
  url: 'https://example.org/',
  license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
};

describe('reforestation wire types', () => {
  it('should list the five reporting periods in order', () => {
    expect(FOREST_EXPANSION_PERIOD_IDS).toEqual([
      '1990-2000',
      '2000-2010',
      '2010-2015',
      '2015-2020',
      '2020-2025',
    ]);
  });

  it('should keep a reported zero apart from no value in the expansion arrays', () => {
    const entity: ForestExpansionEntity = {
      code: 'BRA',
      iso2: 'BR',
      name: 'Brazil',
      expansion: [1, 2, 0, null, 5],
      afforestation: [null, null, null, null, null],
      deforestation: [1, 1, 1, 1, 1],
    };
    const period: ForestExpansionPeriod = { id: '1990-2000', startYear: 1990, endYear: 2000 };
    const data: ForestExpansionData = {
      unit: 'hectares per year',
      periods: [period],
      dataset: { name: 'FRA 2025', version: '2026-08-12' },
      origin,
      entities: [entity],
    };

    expect(data.entities[0].expansion[2]).toBe(0);
    expect(data.entities[0].expansion[3]).toBeNull();
  });

  it('should type the composition and mangrove payloads as year-aligned arrays', () => {
    const composition: ForestCompositionData = {
      startYear: 1990,
      endYear: 1991,
      unit: 'hectares',
      dataset: { name: 'FAOSTAT', version: '2026-10-02' },
      origin,
      entities: [
        { code: 'OWID_WRL', iso2: null, name: 'World', planted: [1, null], natural: [2, null] },
      ],
    };
    const world: MangroveEntity = {
      code: 'OWID_WRL',
      iso2: null,
      name: 'World',
      extent: [1.5],
      gain: [0],
      loss: [null],
    };
    const restoration: MangroveRestoration = {
      year: 2020,
      restorableHectares: 1,
      restorablePercent: 5.5,
      potentialScore: 68,
    };
    const mangroves: MangrovesData = {
      startYear: 1985,
      endYear: 1985,
      unit: 'square kilometres',
      dataset: { name: 'Global Mangrove Watch', version: 'v4.1' },
      origin,
      entities: [world],
      restoration,
    };

    expect(composition.entities[0].planted).toHaveLength(2);
    expect(mangroves.restoration?.potentialScore).toBe(68);
  });

  it('should type the envelope data of a payload', () => {
    const response: ApiResponse<MangrovesData> = {
      success: true,
      status: 200,
      data: {
        startYear: 1985,
        endYear: 1985,
        unit: 'square kilometres',
        dataset: { name: 'Global Mangrove Watch', version: 'v4.1' },
        origin,
        entities: [],
        restoration: null,
      },
    };

    expect(response.success && response.data.restoration).toBeNull();
  });

  it('should carry cited figures with their origin and no regional pledges value', () => {
    const cited: CitedFigure = { origin };
    const treeCover: TreeCoverChangeData = {
      dataset: { name: 'Potapov', version: 'v202503' },
      startYear: 2000,
      endYear: 2020,
      unit: 'hectares',
      countries: [],
      globalGain: 1,
      globalLoss: 2,
      globalNet: -1,
      netGainCountries: 0,
      origin,
    };
    const data: RestorationData = {
      fra: { origin, values: [] },
      pledges: {
        origin,
        documentedMillionHectares: 252,
        documentedCountries: 149,
        pledgedMillionHectares: 1000,
        documentedShare: 0.25,
        largestCountry: { name: 'China', code: 'CHN', millionHectares: 127.4 },
        bonnChallenge: { millionHectares: 350, year: 2030 },
        reportDate: '2026-10-29',
      },
      potential: {
        origin,
        millionHectares: 215,
        gigatonnesCarbon: 23.4,
        gigatonnesCarbonRange: [21.1, 25.7],
        years: 30,
        topCountriesShare: 0.52,
        topCountries: [],
      },
      carbon: {
        origin,
        grossRemovals: 15.6,
        grossEmissions: 8.1,
        netSink: 7.6,
        startYear: 2001,
        endYear: 2019,
        removalsUncertainty: 49,
      },
      recovery: { origin, percent: 78, percentRange: [33, 100], years: 20 },
      plantations: {
        origin,
        plantationShare: 0.45,
        naturalForestGigatonnesCarbon: 42,
        pledgedMixGigatonnesCarbon: 16,
        year: 2100,
      },
      trees: { origin, trees: 3.04e12, perPerson: 422, declinePercent: 46 },
      treeCoverChange: treeCover,
    };

    expect(cited.origin).toBe(origin);
    expect(Object.keys(data.pledges)).not.toEqual(
      expect.arrayContaining(['regions', 'marine', 'freshwater']),
    );
  });
});
