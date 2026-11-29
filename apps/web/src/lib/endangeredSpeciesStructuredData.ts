import {
  buildMultiProviderDatasetJsonLd,
  buildSourceWork,
  type SourceWork,
} from '@/lib/datasetJsonLd';
import type {
  ApiResponseMeta,
  DataSourceOrigin,
  LivingPlanetIndexData,
  RedListData,
  ThreatenedByCountryData,
} from '@eco-metrics/shared';

interface Payload<T> {
  data: T;
  meta: ApiResponseMeta;
}

/** The sections that have data to show; an unavailable section is simply absent. */
export interface EndangeredSpeciesSections {
  redList?: Payload<RedListData>;
  livingPlanetIndex?: Payload<LivingPlanetIndexData>;
  threatenedByCountry?: Payload<ThreatenedByCountryData>;
}

interface StructuredDataInput {
  sections: EndangeredSpeciesSections;
  /** Canonical URL of the page, with trailing slash. */
  pageUrl: string;
  /** Canonical URL of the site's data sources page, with trailing slash. */
  dataSourcesUrl: string;
}

function originWork({ title, producer, url, citation }: DataSourceOrigin): SourceWork {
  return buildSourceWork({ name: title, publisher: { name: producer }, url, citation });
}

/**
 * schema.org `Dataset` for the endangered species page, built from the sections that are present
 * (an unavailable section contributes nothing, and with none present there is nothing to
 * describe). One dataset, not one block per chart; `isBasedOn` credits the upstream producer of
 * each present section.
 */
export function buildEndangeredSpeciesDatasetJsonLd({
  sections,
  pageUrl,
  dataSourcesUrl,
}: StructuredDataInput): Record<string, unknown> | undefined {
  const { redList, livingPlanetIndex, threatenedByCountry } = sections;
  const metas: ApiResponseMeta[] = [];
  const variableMeasured: Record<string, unknown>[] = [];
  const isBasedOn: SourceWork[] = [];
  const parts: string[] = [];
  const years: number[] = [];
  const credited = new Set<string>();
  const addOrigin = (origin: DataSourceOrigin): void => {
    if (!credited.has(origin.title + origin.producer)) {
      credited.add(origin.title + origin.producer);
      isBasedOn.push(originWork(origin));
    }
  };

  if (redList) {
    const { data, meta } = redList;
    metas.push(meta);
    years.push(Number(data.dataset.publishedAt.slice(0, 4)));
    variableMeasured.push({
      '@type': 'PropertyValue',
      name: 'Assessed species by IUCN Red List category and taxonomic group',
      unitText: 'species',
    });
    parts.push(
      `the number of species assessed in each IUCN Red List category, overall and for ${data.groups.length} taxonomic groups`,
    );
    addOrigin(data.origin);
  }

  if (livingPlanetIndex) {
    const { data, meta } = livingPlanetIndex;
    metas.push(meta);
    years.push(data.startYear, data.endYear);
    variableMeasured.push({
      '@type': 'PropertyValue',
      name: 'Living Planet Index',
      unitText: data.unit,
    });
    parts.push(
      `the Living Planet Index, ${data.startYear}–${data.endYear}, for the world and ${data.regions.length - 1} regions`,
    );
    addOrigin(data.origin);
  }

  if (threatenedByCountry) {
    const { data, meta } = threatenedByCountry;
    metas.push(meta);
    years.push(data.year);
    variableMeasured.push({
      '@type': 'PropertyValue',
      name: 'Threatened species by country: mammals, birds, fish and higher plants',
      unitText: 'species',
    });
    parts.push(
      `the number of threatened mammal, bird, fish and higher plant species in ${data.countries.length} countries in ${data.year}`,
    );
    for (const origin of data.origins) {
      addOrigin(origin);
    }
  }

  if (metas.length === 0) {
    return undefined;
  }

  return buildMultiProviderDatasetJsonLd({
    metas,
    pageUrl,
    dataSourcesUrl,
    fields: {
      name: 'Endangered species: IUCN Red List by group and country',
      description:
        `Threatened and extinct species: ${parts.join('; ')}. Counts cover assessed species ` +
        'only. Each source is credited with its own license and notice.',
      keywords: [
        'endangered species',
        'IUCN Red List',
        'threatened species',
        'extinct species',
        'Living Planet Index',
        'biodiversity',
        'countries',
      ],
      temporalCoverage: `${Math.min(...years)}/${Math.max(...years)}`,
      variableMeasured,
      isBasedOn,
    },
  });
}
