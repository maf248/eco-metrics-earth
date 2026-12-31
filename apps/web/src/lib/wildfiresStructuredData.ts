import {
  buildDatasetJsonLd,
  buildOriginWork,
  buildProviderWork,
  type SourceWork,
} from '@/lib/datasetJsonLd';
import type { WildfiresPayload } from '@/lib/wildfires';
import type {
  ApiResponseMeta,
  BurnedAreaData,
  BurnedAreaToDateData,
  BurnedLandCoverData,
  DataSourceOrigin,
  DatasetIdentity,
  WildfireEmissionsData,
} from '@eco-metrics/shared';

/** The sections that have data to show; an unavailable section is simply absent. */
export interface WildfiresSections {
  burnedArea?: WildfiresPayload<BurnedAreaData>;
  yearToDate?: WildfiresPayload<BurnedAreaToDateData>;
  landCover?: WildfiresPayload<BurnedLandCoverData>;
  emissions?: WildfiresPayload<WildfireEmissionsData>;
}

interface StructuredDataInput {
  sections: WildfiresSections;
  /** Canonical URL of the page, with trailing slash. */
  pageUrl: string;
  /** Canonical URL of the site's data sources page, with trailing slash. */
  dataSourcesUrl: string;
}

/** What one section adds to the dataset of the page. */
interface SectionPart {
  meta: ApiResponseMeta;
  startYear: number;
  endYear: number;
  description: string;
  variables: { name: string; unitText: string }[];
  dataset: DatasetIdentity;
  origins: DataSourceOrigin[];
}

function describeSections({
  burnedArea,
  yearToDate,
  landCover,
  emissions,
}: WildfiresSections): SectionPart[] {
  const parts: SectionPart[] = [];
  if (burnedArea) {
    const { data, meta } = burnedArea;
    parts.push({
      meta,
      startYear: data.startYear,
      endYear: data.endYear,
      description: `area burned per year by country, ${data.startYear}–${data.endYear}, in hectares and as a share of land`,
      variables: [
        { name: 'Area burned by wildfires', unitText: data.units.area },
        { name: 'Share of land burned by wildfires', unitText: data.units.share },
      ],
      dataset: data.dataset,
      origins: [data.origin, data.landAreaOrigin],
    });
  }
  if (yearToDate) {
    const { data, meta } = yearToDate;
    parts.push({
      meta,
      startYear: data.firstYear,
      endYear: data.year,
      description: `area burned week by week in ${data.year}`,
      variables: [{ name: 'Cumulative area burned by week', unitText: data.unit }],
      dataset: data.dataset,
      origins: [data.origin],
    });
  }
  if (landCover) {
    const { data, meta } = landCover;
    parts.push({
      meta,
      startYear: data.startYear,
      endYear: data.endYear,
      description: `area burned in the world by type of land, ${data.startYear}–${data.endYear}`,
      variables: [{ name: 'Area burned by type of land', unitText: data.unit }],
      dataset: data.dataset,
      origins: [data.origin],
    });
  }
  if (emissions) {
    const { data, meta } = emissions;
    parts.push({
      meta,
      startYear: data.startYear,
      endYear: data.endYear,
      description: `CO2 released by wildfires per year by country, ${data.startYear}–${data.endYear}`,
      variables: [{ name: 'CO2 emissions from wildfires', unitText: data.unit }],
      dataset: data.dataset,
      origins: [data.origin],
    });
  }
  return parts;
}

/** The sections share producers and datasets: each work is credited once. */
function distinctWorks(works: SourceWork[]): SourceWork[] {
  return [...new Map(works.map((work) => [JSON.stringify(work), work])).values()];
}

/**
 * schema.org `Dataset` for the wildfires page, built from the sections that are present; with
 * none there is nothing to describe. One dataset, not one block per chart.
 */
export function buildWildfiresDatasetJsonLd({
  sections,
  pageUrl,
  dataSourcesUrl,
}: StructuredDataInput): Record<string, unknown> | undefined {
  const parts = describeSections(sections);
  if (parts.length === 0) {
    return undefined;
  }

  // One provider for every section: the most recent update dates the page.
  const { meta } = parts.reduce((latest, part) =>
    part.meta.source.lastUpdated > latest.meta.source.lastUpdated ? part : latest,
  );
  return buildDatasetJsonLd({
    meta,
    pageUrl,
    dataSourcesUrl,
    fields: {
      name: 'Wildfires: area burned and CO2 emissions by country',
      description:
        `Wildfires by country, detected by satellite: ` +
        `${parts.map(({ description }) => description).join('; ')}. ` +
        `Republished by ${meta.source.provider}.`,
      keywords: [
        'wildfires',
        'burned area',
        'forest fires',
        'wildfire CO2 emissions',
        'world map',
        'country ranking',
      ],
      temporalCoverage: `${Math.min(...parts.map(({ startYear }) => startYear))}/${Math.max(...parts.map(({ endYear }) => endYear))}`,
      variableMeasured: parts.flatMap(({ variables }) =>
        variables.map((variable) => ({ '@type': 'PropertyValue', ...variable })),
      ),
      isBasedOn: distinctWorks(
        parts.flatMap(({ meta: partMeta, dataset, origins }) => [
          buildProviderWork(partMeta, dataset),
          ...origins.map(buildOriginWork),
        ]),
      ),
    },
  });
}
