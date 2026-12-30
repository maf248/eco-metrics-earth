import { buildWildfiresDatasetJsonLd, type WildfiresSections } from '@/lib/wildfiresStructuredData';

import {
  BURNED_AREA_FIXTURE,
  EMISSIONS_FIXTURE,
  GWIS_LAND_COVER_ORIGIN,
  GWIS_TRENDS_ORIGIN,
  LAND_COVER_FIXTURE,
  WILDFIRES_META,
  YEAR_TO_DATE_FIXTURE,
} from '../fixtures/wildfires';

const meta = WILDFIRES_META;
const ALL: WildfiresSections = {
  burnedArea: { data: BURNED_AREA_FIXTURE, meta },
  yearToDate: {
    data: YEAR_TO_DATE_FIXTURE,
    meta: { ...meta, source: { ...meta.source, lastUpdated: '2026-12-20T00:00:00.000Z' } },
  },
  landCover: { data: LAND_COVER_FIXTURE, meta },
  emissions: { data: EMISSIONS_FIXTURE, meta },
};

const build = (sections: WildfiresSections) =>
  buildWildfiresDatasetJsonLd({
    sections,
    pageUrl: 'https://eco-metrics.earth/wildfires/',
    dataSourcesUrl: 'https://eco-metrics.earth/data-sources/',
  });

const names = (value: unknown): string[] => (value as { name: string }[]).map(({ name }) => name);

describe('buildWildfiresDatasetJsonLd', () => {
  it('should describe one dataset with every section and each source once', () => {
    const jsonLd = build(ALL);

    expect(jsonLd?.['@type']).toBe('Dataset');
    expect(jsonLd?.temporalCoverage).toBe('2002/2026');
    expect(names(jsonLd?.variableMeasured)).toHaveLength(5);
    const sources = names(jsonLd?.isBasedOn);
    expect(sources).toEqual(
      expect.arrayContaining([GWIS_TRENDS_ORIGIN.title, GWIS_LAND_COVER_ORIGIN.title]),
    );
    // OWID and GWIS give the land cover dataset one title, so works are compared whole.
    const works = (jsonLd?.isBasedOn as unknown[]).map((work) => JSON.stringify(work));
    expect(new Set(works).size).toBe(works.length);
    expect(jsonLd?.creator).toMatchObject({ name: 'Our World in Data' });
  });

  it('should date the page with the most recent section', () => {
    expect(JSON.stringify(build(ALL))).toContain('2026-12-20');
  });

  it('should describe only the sections present', () => {
    const jsonLd = build({ emissions: ALL.emissions });

    expect(jsonLd?.temporalCoverage).toBe('2003/2025');
    expect(names(jsonLd?.variableMeasured)).toEqual(['CO2 emissions from wildfires']);
    expect(jsonLd?.description).not.toContain('week');
  });

  it('should describe nothing without sections', () => {
    expect(build({})).toBeUndefined();
  });
});
