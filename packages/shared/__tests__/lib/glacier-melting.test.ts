import { GLACIER_GT_PER_MM_SEA_LEVEL, ICE_TO_WATER_RATIO, SEA_ICE_HEMISPHERE_IDS } from '../../src';
import type {
  ApiResponse,
  DataSourceOrigin,
  GlacierGlobalMassChangeData,
  GlacierPublication,
  GlacierRegion,
  GlacierRegionsData,
  ReferenceGlaciersData,
  SeaIceData,
  SeaIceDay,
  SeaIceHemisphere,
  SeaIceHemisphereId,
} from '../../src';

const origin: DataSourceOrigin = {
  producer: 'Producer',
  title: 'Title',
  url: 'https://example.org/',
  license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
};

const dataset: GlacierPublication = { title: 'Dataset', citation: 'Citation, doi:10.0/x' };

const day: SeaIceDay = { date: '2026-12-01', extent: 12.1, climatology: 12.4 };

const hemisphere: SeaIceHemisphere = {
  id: 'arctic',
  years: [{ year: 2026, values: [12.1, null] }],
  climatology: [13.778, null],
  latest: day,
  record: day,
  recent: [day],
  annual: { startYear: 1979, endYear: 2025, minimum: [6.9, null], maximum: [16.4, null] },
  september: { startYear: 1979, endYear: 2026, mean: [7.051, null] },
};

describe('glacier melting wire types', () => {
  it('should export the two conversion constants with their values', () => {
    expect(GLACIER_GT_PER_MM_SEA_LEVEL).toBe(362);
    expect(ICE_TO_WATER_RATIO).toBe(0.9);
  });

  it('should list the Arctic before the Antarctic', () => {
    expect(SEA_ICE_HEMISPHERE_IDS).toEqual(['arctic', 'antarctic']);
    const id: SeaIceHemisphereId = SEA_ICE_HEMISPHERE_IDS[1];
    expect(id).toBe('antarctic');
  });

  it('should accept null slots in the sea ice series', () => {
    const data: SeaIceData = {
      unit: 'million km²',
      baseline: { startYear: 1981, endYear: 2010 },
      startYear: 1978,
      endYear: 2026,
      latestDate: '2026-12-01',
      hemispheres: [hemisphere, { ...hemisphere, id: 'antarctic' }],
      origin,
    };

    expect(data.hemispheres.map(({ id }) => id)).toEqual([...SEA_ICE_HEMISPHERE_IDS]);
    expect(data.hemispheres[0].years[0].values[1]).toBeNull();
    expect(data.hemispheres[0].climatology[1]).toBeNull();
  });

  it('should not allow null in the static and reference series', () => {
    const global: GlacierGlobalMassChangeData = {
      startYear: 2000,
      endYear: 2000,
      dataset,
      gt: [-78.04],
      gtError: [111.56],
      mwe: [-0.111],
    };
    const reference: ReferenceGlaciersData = {
      startYear: 1970,
      endYear: 1970,
      referenceYear: 1970,
      count: [35],
      annual: [-287],
      cumulative: [0],
      origin,
    };

    // @ts-expect-error a global mass change value is never null
    global.gt[0] = null;
    // @ts-expect-error a reference glacier value is never null
    reference.annual[0] = null;

    expect(reference.referenceYear).toBe(reference.startYear);
  });

  it('should carry the regions in number order with their names', () => {
    const region: GlacierRegion = {
      id: 'alaska',
      number: 1,
      name: 'Alaska',
      gt: [45.88],
      mwe: [0.512],
    };
    const data: GlacierRegionsData = { startYear: 2000, endYear: 2000, dataset, regions: [region] };

    expect(data.regions[0].number).toBe(1);
  });

  it('should type the envelope of a payload', () => {
    const response: ApiResponse<ReferenceGlaciersData> = {
      success: true,
      status: 200,
      data: {
        startYear: 1970,
        endYear: 1970,
        referenceYear: 1970,
        count: [35],
        annual: [-287],
        cumulative: [0],
        origin,
      },
      meta: {
        source: {
          provider: 'World Glacier Monitoring Service',
          license: 'Open access with citation, CC BY 4.0 per the WGMS data policy',
          sourceUrl: 'https://wgms.ch/',
          lastUpdated: '2026-12-02T00:00:00.000Z',
        },
        fetchedAt: '2026-12-02T00:00:00.000Z',
        stale: true,
      },
    };

    expect(response.success).toBe(true);
  });
});
