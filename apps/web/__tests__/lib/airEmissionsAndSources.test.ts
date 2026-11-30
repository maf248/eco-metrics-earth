import {
  buildAirEmissionsOption,
  emissionsSentence,
  emissionsUnit,
  formatEmissions,
  inUnit,
  sulfurSentence,
} from '@/lib/airEmissions';
import { buildAirQualityDatasetJsonLd } from '@/lib/airQualityStructuredData';
import { buildPm25SourcesOption, sortedSources, sourcesBarsHeight } from '@/lib/pm25Sources';

import {
  AQLI_META,
  EMISSIONS_FIXTURE,
  EXPOSURE_FIXTURE,
  LIFE_EXPECTANCY_FIXTURE,
  OWID_META,
  PM25_FIXTURE,
  SATPM_META,
  SOURCES_FIXTURE,
  SOURCES_META,
} from '../fixtures/airQuality';

const [world, , nauru] = EMISSIONS_FIXTURE.entities;

describe('emissions units', () => {
  it('should use million tonnes only for a series that reaches one million', () => {
    expect(emissionsUnit([1000, 5])).toBe('million tonnes');
    expect(emissionsUnit([999.9, null])).toBe('thousand tonnes');
    expect(inUnit([1500, null], 'million tonnes')).toEqual([1.5, null]);
    expect(inUnit([15, null], 'thousand tonnes')).toEqual([15, null]);
  });

  it('should keep three significant digits', () => {
    expect([141, 73.5, 0.21].map(formatEmissions)).toEqual(['141', '73.5', '0.21']);
  });
});

describe('emissionsSentence', () => {
  it('should compare the latest year with the peak', () => {
    expect(emissionsSentence(world, 'so2', EMISSIONS_FIXTURE)).toBe(
      'World, 2022: 73.5 million tonnes, 48% below its peak of 141 million tonnes in 2020.',
    );
  });

  it('should say when the latest year is the highest', () => {
    expect(emissionsSentence(world, 'nh3', EMISSIONS_FIXTURE)).toBe(
      'World, 2022: 64 million tonnes, the highest since 2020.',
    );
  });

  it('should not print a fall of 0%', () => {
    expect(emissionsSentence(world, 'nox', EMISSIONS_FIXTURE)).toContain('just below its peak');
  });

  it('should say no data without a latest value or any emissions', () => {
    expect(emissionsSentence(nauru, 'nox', EMISSIONS_FIXTURE)).toBe('Nauru: no data for 2022.');
    expect(emissionsSentence(nauru, 'so2', EMISSIONS_FIXTURE)).toBe('Nauru: no data for 2022.');
  });
});

describe('sulfurSentence', () => {
  it('should give both falls with their peak years', () => {
    expect(sulfurSentence(EMISSIONS_FIXTURE)).toContain(
      'fallen 94% in the United States since 2020 and 94% in the European Union since 2020',
    );
  });

  it('should be absent when one of the places is missing', () => {
    expect(
      sulfurSentence({ ...EMISSIONS_FIXTURE, entities: EMISSIONS_FIXTURE.entities.slice(0, 3) }),
    ).toBeUndefined();
  });
});

describe('buildAirEmissionsOption', () => {
  it('should draw one line from zero in the chosen unit', () => {
    const option = buildAirEmissionsOption(world, 'so2', EMISSIONS_FIXTURE) as {
      tooltip: { valueFormatter: (value: unknown) => string };
      yAxis: { min: number };
      series: { data: (number | null)[] }[];
    };

    expect(option.series[0].data).toEqual([141, 80, 73.5]);
    expect(option.yAxis.min).toBe(0);
    expect(option.tooltip.valueFormatter(73.5)).toBe('73.5 million tonnes');
    expect(option.tooltip.valueFormatter(null)).toBe('No data');
  });
});

describe('sources of PM2.5', () => {
  it('should sort by share with the unexplained part last', () => {
    const rows = sortedSources(SOURCES_FIXTURE.entities[0], SOURCES_FIXTURE);

    expect(rows.slice(0, 2).map(({ id }) => id)).toEqual(['homes', 'agriculture']);
    expect(rows.at(-1)).toMatchObject({ id: 'other', share: 60 });
  });

  it('should draw the bars in order from zero with an escaped tooltip', () => {
    const rows = sortedSources(SOURCES_FIXTURE.entities[1], SOURCES_FIXTURE);
    const option = buildPm25SourcesOption([{ ...rows[0], name: 'A & B' }], 'Argentina', 2017) as {
      tooltip: { formatter: (params: { dataIndex: number }[]) => string };
      xAxis: { min: number; axisLabel: { formatter: (value: number) => string } };
      series: { data: number[] }[];
    };

    expect(option.series[0].data).toEqual([70]);
    expect(option.xAxis.min).toBe(0);
    expect(option.xAxis.axisLabel.formatter(10)).toBe('10%');
    expect(option.tooltip.formatter([{ dataIndex: 0 }])).toBe(
      '<strong>A &amp; B</strong><br/>70.0%',
    );
    expect(option.tooltip.formatter([])).toBe('');
  });

  it('should reserve a row per source', () => {
    expect(sourcesBarsHeight(10) - sourcesBarsHeight(9)).toBe(36);
  });
});

describe('buildAirQualityDatasetJsonLd', () => {
  const sourceCredits = (jsonLd: Record<string, unknown> | undefined): string[][] =>
    (jsonLd?.isBasedOn as { name: string; publisher: { name: string } }[]).map(
      ({ name, publisher }) => [name, publisher.name],
    );
  const urls = {
    pageUrl: 'https://example.org/air-quality/',
    dataSourcesUrl: 'https://example.org/data-sources/',
  };

  it('should describe every section with its producer', () => {
    const jsonLd = buildAirQualityDatasetJsonLd({
      ...urls,
      sections: {
        pm25: { data: PM25_FIXTURE, meta: OWID_META },
        emissions: { data: EMISSIONS_FIXTURE, meta: OWID_META },
        lifeExpectancy: { data: LIFE_EXPECTANCY_FIXTURE, meta: AQLI_META },
        exposure: { data: EXPOSURE_FIXTURE, meta: SATPM_META },
        sources: { data: SOURCES_FIXTURE, meta: SOURCES_META },
      },
    });

    expect(jsonLd).toMatchObject({
      '@type': 'Dataset',
      url: urls.pageUrl,
      temporalCoverage: '2017/2024',
      license: 'https://creativecommons.org/licenses/by/4.0/',
      dateModified: SATPM_META.source.lastUpdated,
    });
    expect(jsonLd?.creator).toHaveLength(4);
    expect(jsonLd?.variableMeasured).toHaveLength(5);
    expect(sourceCredits(jsonLd)).toEqual([
      ['SatPM', 'Our World in Data'],
      [PM25_FIXTURE.origin.title, PM25_FIXTURE.origin.producer],
      [LIFE_EXPECTANCY_FIXTURE.dataset.title, AQLI_META.source.provider],
      [EXPOSURE_FIXTURE.dataset.title, SATPM_META.source.provider],
      ['CEDS', 'Our World in Data'],
      [EMISSIONS_FIXTURE.origin.title, EMISSIONS_FIXTURE.origin.producer],
      [SOURCES_FIXTURE.dataset.title, SOURCES_META.source.provider],
    ]);
    expect(jsonLd?.description).toContain('sources of PM2.5 in 2017.');
  });

  it('should credit the provider and the producer of the emissions on their own', () => {
    const jsonLd = buildAirQualityDatasetJsonLd({
      ...urls,
      sections: { emissions: { data: EMISSIONS_FIXTURE, meta: OWID_META } },
    });

    expect(sourceCredits(jsonLd)).toEqual([
      ['CEDS', 'Our World in Data'],
      [EMISSIONS_FIXTURE.origin.title, EMISSIONS_FIXTURE.origin.producer],
    ]);
  });

  it('should describe only the sections present, and nothing without any', () => {
    const jsonLd = buildAirQualityDatasetJsonLd({
      ...urls,
      sections: { sources: { data: SOURCES_FIXTURE, meta: SOURCES_META } },
    });

    expect(jsonLd).toMatchObject({ temporalCoverage: '2017/2017' });
    expect(sourceCredits(jsonLd)).toEqual([
      [SOURCES_FIXTURE.dataset.title, SOURCES_META.source.provider],
    ]);
    expect(buildAirQualityDatasetJsonLd({ ...urls, sections: {} })).toBeUndefined();
  });
});
