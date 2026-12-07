import { buildReforestationDatasetJsonLd } from '@/lib/reforestationStructuredData';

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

const PAGE_URL = 'https://example.org/reforestation/';
const DATA_SOURCES_URL = 'https://example.org/data-sources/';

const ALL = {
  composition: { data: COMPOSITION, meta: COMPOSITION_META },
  expansion: { data: EXPANSION, meta: EXPANSION_META },
  restoration: { data: RESTORATION, meta: RESTORATION_META },
  mangroves: { data: MANGROVES, meta: MANGROVES_META },
};

function build(sections: Parameters<typeof buildReforestationDatasetJsonLd>[0]['sections']) {
  return buildReforestationDatasetJsonLd({
    sections,
    pageUrl: PAGE_URL,
    dataSourcesUrl: DATA_SOURCES_URL,
  });
}

const works = (json: Record<string, unknown> | undefined) =>
  (json?.isBasedOn as { name: string; license?: string }[]).map(({ name }) => name);

describe('reforestation structured data', () => {
  it('should build one Dataset from every section', () => {
    const json = build(ALL);

    expect(json).toMatchObject({
      '@type': 'Dataset',
      '@id': `${PAGE_URL}#dataset`,
      url: PAGE_URL,
      temporalCoverage: '1985-01-01/2025-12-31',
    });
    expect((json?.variableMeasured as unknown[]).length).toBe(5);
  });

  it('should list the providers and the open origins, each typed CreativeWork', () => {
    const json = build(ALL);
    const isBasedOn = json?.isBasedOn as { '@type': string; license?: string }[];

    expect(works(json)).toEqual(
      expect.arrayContaining([
        'FAOSTAT Land, Inputs and Sustainability: Land Use',
        'FAO FRA 2025 table 1d',
        'Global Forest Resources Assessment 2025',
        'Net tree cover change from height 2000 to 2020',
        'Global Mangrove Watch v4.1.12',
      ]),
    );
    expect(isBasedOn.every((work) => work['@type'] === 'CreativeWork')).toBe(true);
  });

  it('should only list open license URLs and never a cited work', () => {
    const json = build(ALL);
    const text = JSON.stringify(json);
    const licenses = (json?.isBasedOn as { license?: string }[]).map(({ license }) => license);

    expect(licenses.every((license) => license === undefined || license.includes('/by/4.0/'))).toBe(
      true,
    );
    for (const cited of ['Williams', 'Harris', 'Lewis', 'Poorter', 'Crowther', 'UNEP']) {
      expect(text).not.toContain(cited);
    }
    expect(text).not.toContain('by-nc-nd');
    expect(json?.license).toBe('https://creativecommons.org/licenses/by/4.0/');
  });

  it('should not list the FAO FRA origin of the cited figures when the expansion section is missing', () => {
    const rest = { ...ALL, expansion: undefined };

    expect(works(build(rest))).not.toContain('Global Forest Resources Assessment 2025');
  });

  it('should leave FAOSTAT and the planted variable out without the composition section', () => {
    const rest = { ...ALL, composition: undefined };
    const json = build(rest);
    const text = JSON.stringify(json);

    expect(text).not.toContain('FAOSTAT');
    expect(text).not.toContain('Planted forest');
    expect(works(json)).toContain('Global Mangrove Watch v4.1.12');
  });

  it('should describe only the restoration section as the open tree cover dataset', () => {
    const json = build({ restoration: ALL.restoration });

    expect(works(json)).toEqual(['Net tree cover change from height 2000 to 2020']);
    expect(json?.temporalCoverage).toBe('2000-01-01/2020-12-31');
  });

  it('should return nothing when no section has data', () => {
    expect(build({})).toBeUndefined();
  });
});
