import type { AirQualityPayload } from '@/lib/airQuality';
import {
  buildMultiProviderDatasetJsonLd,
  buildOriginWork,
  buildProviderWork,
  buildSourceWork,
  licenseUrl,
  type SourceWork,
} from '@/lib/datasetJsonLd';
import type {
  AirEmissionsData,
  AirQualityPublication,
  ApiResponseMeta,
  LifeExpectancyData,
  Pm25Data,
  Pm25ExposureData,
  Pm25SourcesData,
} from '@eco-metrics/shared';

/** The sections that have data to show; an unavailable section is simply absent. */
export interface AirQualitySections {
  pm25?: AirQualityPayload<Pm25Data>;
  emissions?: AirQualityPayload<AirEmissionsData>;
  lifeExpectancy?: AirQualityPayload<LifeExpectancyData>;
  exposure?: AirQualityPayload<Pm25ExposureData>;
  sources?: AirQualityPayload<Pm25SourcesData>;
}

interface StructuredDataInput {
  sections: AirQualitySections;
  /** Canonical URL of the page, with trailing slash. */
  pageUrl: string;
  /** Canonical URL of the site's data sources page, with trailing slash. */
  dataSourcesUrl: string;
}

/** What one section adds to the description of the dataset. */
interface SectionFacts {
  meta: ApiResponseMeta;
  startYear: number;
  endYear: number;
  text: string;
  variable: { name: string; unitText: string };
  works: SourceWork[];
}

function publicationWork(
  { title }: AirQualityPublication,
  { source }: ApiResponseMeta,
): SourceWork {
  return buildSourceWork({
    name: title,
    publisher: { name: source.provider },
    url: source.sourceUrl,
    license: licenseUrl(source.license),
  });
}

const yearsOf = ({ startYear, endYear }: { startYear: number; endYear: number }) => ({
  startYear,
  endYear,
});

function sectionFacts(sections: AirQualitySections): SectionFacts[] {
  const { pm25, lifeExpectancy, exposure, emissions, sources } = sections;
  return [
    pm25 && {
      meta: pm25.meta,
      ...yearsOf(pm25.data),
      text: 'annual concentration of fine particles (PM2.5)',
      variable: { name: 'PM2.5 concentration', unitText: pm25.data.unit },
      works: [buildProviderWork(pm25.meta, pm25.data.dataset), buildOriginWork(pm25.data.origin)],
    },
    lifeExpectancy && {
      meta: lifeExpectancy.meta,
      ...yearsOf(lifeExpectancy.data),
      text: 'years of life lost to air pollution',
      variable: { name: 'Life expectancy lost to PM2.5', unitText: 'years' },
      works: [publicationWork(lifeExpectancy.data.dataset, lifeExpectancy.meta)],
    },
    exposure && {
      meta: exposure.meta,
      ...yearsOf(exposure.data),
      text: 'share of people above the WHO guideline',
      variable: { name: 'Population exposed above the WHO guideline', unitText: '%' },
      works: [publicationWork(exposure.data.dataset, exposure.meta)],
    },
    emissions && {
      meta: emissions.meta,
      ...yearsOf(emissions.data),
      text: 'emissions of air pollutants',
      variable: { name: 'Air pollutant emissions', unitText: emissions.data.unit },
      works: [
        buildProviderWork(emissions.meta, emissions.data.dataset),
        buildOriginWork(emissions.data.origin),
      ],
    },
    sources && {
      meta: sources.meta,
      startYear: sources.data.year,
      endYear: sources.data.year,
      text: `sources of PM2.5 in ${sources.data.year}`,
      variable: { name: 'PM2.5 by source', unitText: '%' },
      works: [publicationWork(sources.data.dataset, sources.meta)],
    },
  ].filter((facts) => facts !== undefined);
}

/**
 * schema.org `Dataset` for the air quality page, built from the sections that are present; with
 * none there is nothing to describe. One dataset, not one block per chart.
 */
export function buildAirQualityDatasetJsonLd({
  sections,
  pageUrl,
  dataSourcesUrl,
}: StructuredDataInput): Record<string, unknown> | undefined {
  const facts = sectionFacts(sections);
  if (facts.length === 0) {
    return undefined;
  }

  return buildMultiProviderDatasetJsonLd({
    metas: facts.map(({ meta }) => meta),
    pageUrl,
    dataSourcesUrl,
    fields: {
      name: 'Air pollution by country',
      description: `Air pollution by country and for the world: ${facts
        .map(({ text, startYear, endYear }) =>
          startYear === endYear ? text : `${text}, ${startYear}–${endYear}`,
        )
        .join('; ')}.`,
      keywords: [
        'air quality',
        'air pollution',
        'PM2.5',
        'WHO guideline',
        'life expectancy',
        'emissions',
        'world map',
        'countries',
      ],
      temporalCoverage: `${Math.min(...facts.map(({ startYear }) => startYear))}/${Math.max(...facts.map(({ endYear }) => endYear))}`,
      variableMeasured: facts.map(({ variable }) => ({ '@type': 'PropertyValue', ...variable })),
      isBasedOn: facts.flatMap(({ works }) => works),
    },
  });
}
