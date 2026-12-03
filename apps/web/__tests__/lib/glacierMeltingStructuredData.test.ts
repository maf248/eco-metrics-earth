import {
  buildGlacierMeltingDatasetJsonLd,
  type GlacierMeltingSections,
} from '@/lib/glacierMeltingStructuredData';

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

const PAGE_URL = 'https://eco-metrics.earth/glacier-melting/';
const DATA_SOURCES_URL = 'https://eco-metrics.earth/data-sources/';

const ALL: GlacierMeltingSections = {
  globalMass: { data: GLOBAL_MASS_CHANGE, meta: GLOBAL_MASS_CHANGE_META },
  regions: { data: REGIONS, meta: REGIONS_META },
  referenceGlaciers: { data: REFERENCE_GLACIERS, meta: REFERENCE_GLACIERS_META },
  seaIce: { data: SEA_ICE, meta: SEA_ICE_META },
};

const build = (sections: GlacierMeltingSections = ALL) =>
  buildGlacierMeltingDatasetJsonLd({
    sections,
    pageUrl: PAGE_URL,
    dataSourcesUrl: DATA_SOURCES_URL,
  });

interface Work {
  '@type': string;
  name: string;
  license?: string;
}

const works = (jsonLd: Record<string, unknown> | undefined): Work[] =>
  (jsonLd?.isBasedOn ?? []) as Work[];

describe('buildGlacierMeltingDatasetJsonLd', () => {
  it('should describe one Dataset at the canonical page URL', () => {
    const jsonLd = build();

    expect(jsonLd?.['@context']).toBe('https://schema.org');
    expect(jsonLd?.['@type']).toBe('Dataset');
    expect(jsonLd?.url).toBe(PAGE_URL);
    expect(jsonLd?.includedInDataCatalog).toMatchObject({ url: DATA_SOURCES_URL });
    expect(jsonLd?.isAccessibleForFree).toBe(true);
  });

  it('should type every source as a CreativeWork with a license URL', () => {
    const list = works(build());

    expect(list.length).toBeGreaterThanOrEqual(3);
    for (const work of list) {
      expect(work['@type']).toBe('CreativeWork');
    }
    expect(list.every((work) => work.license)).toBe(true);
    expect(list.filter((work) => work.license === 'https://wgms.ch/data_policy/')).toHaveLength(2);
    expect(list.some((work) => work.license === 'https://wgms.ch/data_policy/')).toBe(true);
    expect(JSON.stringify(list)).toContain('https://nsidc.org/data/data-policies');
  });

  it('should credit WGMS once for the reference glaciers, as the origin, with its license', () => {
    const jsonLd = build({ referenceGlaciers: ALL.referenceGlaciers });
    const list = works(jsonLd);

    expect(list).toHaveLength(1);
    expect(list[0].license).toBe('https://wgms.ch/data_policy/');
  });

  it('should leave out the sources of the sections that are not shown', () => {
    const jsonLd = build({ seaIce: ALL.seaIce });

    expect(JSON.stringify(jsonLd)).not.toContain('GlaMBIE');
    expect(JSON.stringify(jsonLd)).toContain('National Snow and Ice Data Center');
  });

  it('should start the coverage at the first sea ice observation, not at 1 January', () => {
    const [arcticHemisphere, ...others] = SEA_ICE.hemispheres;
    const first = { ...arcticHemisphere.years[0], values: Array(366).fill(null) };
    first.values[299] = 11.5;
    const seaIce = {
      ...SEA_ICE,
      hemispheres: [
        { ...arcticHemisphere, years: [first, ...arcticHemisphere.years.slice(1)] },
        ...others,
      ],
    };
    const jsonLd = build({ seaIce: { data: seaIce, meta: SEA_ICE_META } });

    expect(first.year).toBe(1978);
    expect(jsonLd?.temporalCoverage).toBe('1978-10-26/2026-12-01');
  });

  it('should keep year-based coverage when sea ice is not shown', () => {
    const jsonLd = build({ referenceGlaciers: ALL.referenceGlaciers });

    expect(String(jsonLd?.temporalCoverage)).toMatch(/^\d{4}-01-01\//);
  });

  it('should be undefined when no section has data', () => {
    expect(build({})).toBeUndefined();
  });
});
