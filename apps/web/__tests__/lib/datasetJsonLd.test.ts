import {
  buildDatasetJsonLd,
  buildMultiProviderDatasetJsonLd,
  buildOriginWork,
  buildProviderWork,
  buildSourceWork,
  licenseUrl,
} from '@/lib/datasetJsonLd';

import { CO2_META } from '../fixtures/co2Emissions';

const fields = {
  name: 'A dataset, 1950–2025',
  description: 'Something measured for every country and the world.',
  keywords: ['one', 'two'],
  temporalCoverage: '1950/2025',
  variableMeasured: [{ '@type': 'PropertyValue', name: 'Thing', unitText: 'u' }],
  isBasedOn: [{ '@type': 'CreativeWork', name: 'Upstream A' }],
};

function build(meta = CO2_META) {
  return buildDatasetJsonLd({
    meta,
    pageUrl: 'https://eco-metrics.earth/thing/',
    dataSourcesUrl: 'https://eco-metrics.earth/data-sources/',
    fields,
  });
}

describe('buildDatasetJsonLd', () => {
  it('should pass the category fields through unchanged', () => {
    const jsonLd = build();

    expect(jsonLd.name).toBe(fields.name);
    expect(jsonLd.description).toBe(fields.description);
    expect(jsonLd.keywords).toEqual(fields.keywords);
    expect(jsonLd.temporalCoverage).toBe('1950/2025');
    expect(jsonLd.variableMeasured).toEqual(fields.variableMeasured);
    expect(jsonLd.isBasedOn).toEqual(fields.isBasedOn);
  });

  it('should derive the shared fields from the meta and the URLs', () => {
    const jsonLd = build();

    expect(jsonLd).toMatchObject({
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      '@id': 'https://eco-metrics.earth/thing/#dataset',
      url: 'https://eco-metrics.earth/thing/',
      inLanguage: 'en',
      isAccessibleForFree: true,
      license: 'https://creativecommons.org/licenses/by/4.0/',
      creator: {
        '@type': 'Organization',
        name: 'Our World in Data',
        url: 'https://ourworldindata.org',
      },
      publisher: {
        '@type': 'Organization',
        '@id': 'https://eco-metrics.earth/#organization',
        name: 'eco-metrics earth',
        url: 'https://eco-metrics.earth/',
      },
      dateModified: CO2_META.source.lastUpdated,
      spatialCoverage: { '@type': 'Place', name: 'World' },
      includedInDataCatalog: {
        '@type': 'DataCatalog',
        '@id': 'https://eco-metrics.earth/data-sources/#catalog',
        url: 'https://eco-metrics.earth/data-sources/',
      },
    });
  });

  it('should add the licenses of the sources, each once', () => {
    const shareAlike = 'https://creativecommons.org/licenses/by-sa/4.0/';
    const jsonLd = buildDatasetJsonLd({
      meta: CO2_META,
      pageUrl: 'https://eco-metrics.earth/thing/',
      dataSourcesUrl: 'https://eco-metrics.earth/data-sources/',
      fields: {
        ...fields,
        isBasedOn: [
          { name: 'A', license: 'https://creativecommons.org/licenses/by/4.0/' },
          { name: 'B', license: shareAlike },
          { name: 'C' },
        ],
      },
    });

    expect(jsonLd.license).toEqual(['https://creativecommons.org/licenses/by/4.0/', shareAlike]);
  });

  it('should leave the license out when no URL is known', () => {
    const jsonLd = build({ ...CO2_META, source: { ...CO2_META.source, license: 'ODbL 1.0' } });

    expect(jsonLd).not.toHaveProperty('license');
  });

  it('should leave out the period and the place of data that has neither', () => {
    const jsonLd = buildDatasetJsonLd({
      meta: CO2_META,
      pageUrl: 'https://eco-metrics.earth/thing/',
      dataSourcesUrl: 'https://eco-metrics.earth/data-sources/',
      fields: { ...fields, temporalCoverage: undefined, worldwide: false },
    });

    expect(jsonLd).not.toHaveProperty('temporalCoverage');
    expect(jsonLd).not.toHaveProperty('spatialCoverage');
  });

  it('should not declare a distribution', () => {
    expect(build()).not.toHaveProperty('distribution');
  });
});

describe('buildSourceWork', () => {
  it('should build a CreativeWork with the name, publisher and URL', () => {
    expect(
      buildSourceWork({
        name: 'Upstream A',
        url: 'https://example.org/a/',
        publisher: { name: 'Producer' },
      }),
    ).toEqual({
      '@type': 'CreativeWork',
      name: 'Upstream A',
      publisher: { '@type': 'Organization', name: 'Producer' },
      url: 'https://example.org/a/',
    });
  });

  it('should leave out an unknown publisher', () => {
    expect(buildSourceWork({ name: 'Upstream A', url: 'https://example.org/a/' })).toEqual({
      '@type': 'CreativeWork',
      name: 'Upstream A',
      url: 'https://example.org/a/',
    });
  });

  it('should add the version, citation and publisher URL only when given', () => {
    expect(
      buildSourceWork({
        name: 'Upstream B',
        url: 'https://example.org/b/',
        publisher: { name: 'Publisher', url: 'https://example.org/' },
        version: '2026-01-01',
        citation: 'Someone (2026).',
      }),
    ).toEqual({
      '@type': 'CreativeWork',
      name: 'Upstream B',
      version: '2026-01-01',
      citation: 'Someone (2026).',
      publisher: { '@type': 'Organization', name: 'Publisher', url: 'https://example.org/' },
      url: 'https://example.org/b/',
    });
  });
});

describe('buildOriginWork', () => {
  const origin = {
    producer: 'Producer',
    title: 'Upstream',
    url: 'https://example.org/upstream/',
    license: { name: 'CC BY-SA 4.0', url: 'https://example.org/terms/' },
  };

  it('should credit the producer under the Creative Commons deed of its license', () => {
    expect(buildOriginWork({ ...origin, citation: 'Producer (2026).' })).toEqual({
      '@type': 'CreativeWork',
      name: 'Upstream',
      citation: 'Producer (2026).',
      license: 'https://creativecommons.org/licenses/by-sa/4.0/',
      publisher: { '@type': 'Organization', name: 'Producer' },
      url: 'https://example.org/upstream/',
    });
  });

  it('should keep the license page of any other license', () => {
    const license = { name: 'Public domain', url: 'https://example.org/terms/' };

    expect(buildOriginWork({ ...origin, license }).license).toBe('https://example.org/terms/');
  });
});

describe('buildProviderWork', () => {
  const publisher = {
    '@type': 'Organization',
    name: 'Our World in Data',
    url: 'https://ourworldindata.org',
  };

  it('should name the dataset the provider publishes', () => {
    expect(buildProviderWork(CO2_META, { name: 'Data', version: '1' })).toEqual({
      '@type': 'CreativeWork',
      name: 'Data',
      version: '1',
      license: 'https://creativecommons.org/licenses/by/4.0/',
      publisher,
      url: 'https://ourworldindata.org',
    });
  });

  it('should name the provider when no dataset is known', () => {
    expect(buildProviderWork(CO2_META)).toMatchObject({ name: 'Our World in Data', publisher });
  });
});

describe('licenseUrl', () => {
  it.each([
    ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
    ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
    ['CC BY-NC-ND 3.0', 'https://creativecommons.org/licenses/by-nc-nd/3.0/'],
  ])('should map %s to its versioned Creative Commons URL', (license, url) => {
    expect(licenseUrl(license)).toBe(url);
  });

  it.each(['ODbL 1.0', 'CC0 1.0', 'Public domain'])('should know no URL for %s', (license) => {
    expect(licenseUrl(license)).toBeUndefined();
  });
});

describe('buildMultiProviderDatasetJsonLd', () => {
  const other = {
    ...CO2_META,
    source: {
      provider: 'Another Provider',
      license: 'Public domain',
      sourceUrl: 'https://another.example',
      lastUpdated: '2030-01-01T00:00:00.000Z',
    },
  };
  const input = {
    pageUrl: 'https://eco-metrics.earth/thing/',
    dataSourcesUrl: 'https://eco-metrics.earth/data-sources/',
    fields,
  };

  it('should list every distinct provider as a creator and only license URLs', () => {
    const jsonLd = buildMultiProviderDatasetJsonLd({
      ...input,
      metas: [CO2_META, other, CO2_META],
    });

    expect(jsonLd.creator).toEqual([
      { '@type': 'Organization', name: 'Our World in Data', url: 'https://ourworldindata.org' },
      { '@type': 'Organization', name: 'Another Provider', url: 'https://another.example' },
    ]);
    expect(jsonLd.license).toBe('https://creativecommons.org/licenses/by/4.0/');
  });

  it('should use the most recent update of any provider as dateModified', () => {
    const jsonLd = buildMultiProviderDatasetJsonLd({ ...input, metas: [CO2_META, other] });

    expect(jsonLd.dateModified).toBe('2030-01-01T00:00:00.000Z');
  });

  it('should collapse to the single-provider shape with one provider', () => {
    const multi = buildMultiProviderDatasetJsonLd({ ...input, metas: [CO2_META] });

    expect(multi).toEqual(buildDatasetJsonLd({ ...input, meta: CO2_META }));
  });

  it('should keep the shared fields of every dataset page', () => {
    const jsonLd = buildMultiProviderDatasetJsonLd({ ...input, metas: [CO2_META, other] });

    expect(jsonLd).toMatchObject({
      '@type': 'Dataset',
      name: fields.name,
      url: input.pageUrl,
      isBasedOn: fields.isBasedOn,
      includedInDataCatalog: { url: input.dataSourcesUrl },
    });
    expect(jsonLd).not.toHaveProperty('distribution');
  });
});
