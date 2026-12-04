import {
  buildPlasticPollutionDatasetJsonLd,
  type PlasticPollutionSections,
} from '@/lib/plasticPollutionStructuredData';

import {
  COUNTRIES,
  COUNTRIES_META,
  LEAKAGE,
  LEAKAGE_META,
  OUTLOOK,
  OUTLOOK_META,
  PLASTICS_USE,
  PLASTICS_USE_META,
  WASTE,
  WASTE_META,
} from '../fixtures/plasticPollution';

const ALL: PlasticPollutionSections = {
  plasticsUse: { data: PLASTICS_USE, meta: PLASTICS_USE_META },
  waste: { data: WASTE, meta: WASTE_META },
  leakage: { data: LEAKAGE, meta: LEAKAGE_META },
  countries: { data: COUNTRIES, meta: COUNTRIES_META },
  outlook: { data: OUTLOOK, meta: OUTLOOK_META },
};

const build = (sections: PlasticPollutionSections = ALL) =>
  buildPlasticPollutionDatasetJsonLd({
    sections,
    pageUrl: 'https://eco-metrics.earth/plastic-pollution/',
    dataSourcesUrl: 'https://eco-metrics.earth/data-sources/',
  });

interface Work {
  '@type': string;
  name: string;
  license?: string;
}

const works = (jsonLd: Record<string, unknown> | undefined): Work[] =>
  (jsonLd?.isBasedOn ?? []) as Work[];

describe('buildPlasticPollutionDatasetJsonLd', () => {
  it('should describe all five sections with the summed CC BY 4.0 license', () => {
    const jsonLd = build();

    expect(jsonLd).toMatchObject({
      '@type': 'Dataset',
      url: 'https://eco-metrics.earth/plastic-pollution/',
      temporalCoverage: '1990-01-01/2060-12-31',
      license: 'https://creativecommons.org/licenses/by/4.0/',
    });
    expect(jsonLd?.variableMeasured).toHaveLength(8);
    expect(jsonLd?.variableMeasured).toContainEqual(
      expect.objectContaining({ name: 'Plastic waste generated per person', unitText: 'kg' }),
    );
  });

  it('should credit the OECD, Our World in Data, Cottom et al. and Lebreton et al.', () => {
    const names = works(build()).map(({ name }) => name);

    expect(names.join(' | ')).toContain('OECD');
    expect(names.join(' | ')).toContain('Our World in Data');
    expect(names.join(' | ')).toContain(
      'A local-to-global emissions inventory of macroplastic pollution',
    );
    expect(names.join(' | ')).toMatch(/Lebreton|plastic|Pacific/i);
  });

  it('should type every isBasedOn a CreativeWork with a license URL', () => {
    for (const work of works(build())) {
      expect(work['@type']).toBe('CreativeWork');
      expect(work.license).toMatch(/^https:\/\//);
    }
  });

  it('should leave out Cottom et al. and Our World in Data without the countries section', () => {
    const rest: PlasticPollutionSections = { ...ALL, countries: undefined };
    const jsonLd = build(rest);
    const text = JSON.stringify(jsonLd);

    expect(text).not.toContain('Our World in Data');
    expect(text).not.toContain('Cottom');
    expect(text).not.toContain('plastic pollution of');
  });

  it('should describe only the shown section', () => {
    const jsonLd = build({ outlook: ALL.outlook });

    expect(jsonLd?.temporalCoverage).toBe('2019-01-01/2060-12-31');
    expect(jsonLd?.variableMeasured).toHaveLength(1);
  });

  it('should render nothing without a section', () => {
    expect(build({})).toBeUndefined();
  });
});
