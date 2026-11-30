import {
  buildPublisherReference,
  DATA_CATALOG_NAME,
  dataCatalogId,
} from '@/lib/siteStructuredData';
import type {
  ApiResponseMeta,
  DataSourceLicense,
  DataSourceOrigin,
  DatasetIdentity,
} from '@eco-metrics/shared';

/** Creative Commons license names as the API spells them, e.g. "CC BY-SA 4.0". */
const CREATIVE_COMMONS_LICENSE = /^CC (BY(?:-(?:SA|NC|ND))*) (\d\.\d)$/;

/**
 * Versioned license URL for a Creative Commons license name, or `undefined` when it is not one:
 * Google takes a license as a URL, never as a name.
 */
export function licenseUrl(license: string): string | undefined {
  const match = CREATIVE_COMMONS_LICENSE.exec(license);
  if (!match) {
    return undefined;
  }
  const [, terms, version] = match;
  return `https://creativecommons.org/licenses/${terms.toLowerCase()}/${version}/`;
}

/** schema.org `GeoShape` box ("south west north east") covering the whole Earth. */
const WHOLE_EARTH_BOX = '-90 -180 90 180';

const WORLD = {
  '@type': 'Place',
  name: 'World',
  geo: { '@type': 'GeoShape', box: WHOLE_EARTH_BOX },
};

/** A source the page's data is derived from, published elsewhere. */
export interface SourceWorkInput {
  name: string;
  url: string;
  /** Who publishes the source at `url`, when known. */
  publisher?: { name: string; url?: string };
  version?: string;
  citation?: string;
  /** URL of the license of the source. */
  license?: string;
}

/** A source as `buildSourceWork` returns it, for `isBasedOn`. */
export type SourceWork = Record<string, unknown> & { license?: string };

/**
 * A source of the page's data, for `isBasedOn`. Typed `CreativeWork`, not `Dataset`: a nested
 * `Dataset` is validated by Google as a Dataset item of the page and needs its own description,
 * and the sources are other sites' datasets, which this page does not publish.
 */
export function buildSourceWork({
  name,
  url,
  publisher,
  version,
  citation,
  license,
}: SourceWorkInput): SourceWork {
  return {
    '@type': 'CreativeWork',
    name,
    ...(version === undefined ? {} : { version }),
    ...(citation === undefined ? {} : { citation }),
    ...(license === undefined ? {} : { license }),
    ...(publisher === undefined ? {} : { publisher: { '@type': 'Organization', ...publisher } }),
    url,
  };
}

/** One URL per license: the Creative Commons deed when it is one, else the page the API names. */
function originLicenseUrl({ name, url }: DataSourceLicense): string {
  return licenseUrl(name) ?? url;
}

/** The producer of the data a provider republishes, as a source. */
export function buildOriginWork({
  title,
  producer,
  url,
  citation,
  license,
}: DataSourceOrigin): SourceWork {
  return buildSourceWork({
    name: title,
    publisher: { name: producer },
    url,
    citation,
    license: originLicenseUrl(license),
  });
}

/** The provider that serves the data, as a source: the dataset it publishes, or itself. */
export function buildProviderWork(
  { source }: ApiResponseMeta,
  dataset: Partial<DatasetIdentity> = {},
): SourceWork {
  return buildSourceWork({
    name: dataset.name ?? source.provider,
    version: dataset.version,
    publisher: { name: source.provider, url: source.sourceUrl },
    url: source.sourceUrl,
    license: licenseUrl(source.license),
  });
}

/** The parts of a `Dataset` that differ per category; passed through unchanged. */
export interface DatasetJsonLdFields {
  name: string;
  description: string;
  keywords: string[];
  /** `startYear/endYear`; omitted when the data has no period of its own. */
  temporalCoverage?: string;
  /** Whether the data covers the world, which is the default. */
  worldwide?: boolean;
  variableMeasured: Record<string, unknown>[];
  /** The source(s) this dataset is derived from, built with `buildSourceWork`. */
  isBasedOn: SourceWork | SourceWork[];
}

interface DatasetJsonLdInput {
  meta: ApiResponseMeta;
  /** Canonical URL of the page, with trailing slash. */
  pageUrl: string;
  /** Canonical URL of the site's data sources page, with trailing slash. */
  dataSourcesUrl: string;
  fields: DatasetJsonLdFields;
}

interface DatasetBody {
  creator: Record<string, unknown> | Record<string, unknown>[];
  /** License names of the providers. */
  licenses: string[];
  dateModified: string;
}

/**
 * Every distinct license of the data: the providers' and those of the sources they republish,
 * which may be stricter (share-alike). One value, a list, or none when no URL is known.
 */
function datasetLicense(
  names: string[],
  isBasedOn: SourceWork | SourceWork[],
): string | string[] | undefined {
  const urls = [...names.map(licenseUrl), ...[isBasedOn].flat().map(({ license }) => license)];
  const distinct = [...new Set(urls.filter((url) => url !== undefined))];
  return distinct.length > 1 ? distinct : distinct[0];
}

/** What every dataset page shares, around the parts that come from its sources. */
function assembleDataset(
  { creator, licenses, dateModified }: DatasetBody,
  { pageUrl, dataSourcesUrl, fields }: Omit<DatasetJsonLdInput, 'meta'>,
): Record<string, unknown> {
  const license = datasetLicense(licenses, fields.isBasedOn);

  return {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    '@id': `${pageUrl}#dataset`,
    name: fields.name,
    description: fields.description,
    url: pageUrl,
    keywords: fields.keywords,
    inLanguage: 'en',
    isAccessibleForFree: true,
    ...(license === undefined ? {} : { license }),
    creator,
    publisher: buildPublisherReference(new URL(pageUrl).origin),
    isBasedOn: fields.isBasedOn,
    dateModified,
    ...(fields.temporalCoverage === undefined ? {} : { temporalCoverage: fields.temporalCoverage }),
    ...(fields.worldwide === false ? {} : { spatialCoverage: WORLD }),
    variableMeasured: fields.variableMeasured,
    includedInDataCatalog: {
      '@type': 'DataCatalog',
      '@id': dataCatalogId(dataSourcesUrl),
      name: DATA_CATALOG_NAME,
      url: dataSourcesUrl,
    },
  };
}

function organization({ provider, sourceUrl }: ApiResponseMeta['source']): Record<string, unknown> {
  return { '@type': 'Organization', name: provider, url: sourceUrl };
}

/**
 * schema.org `Dataset` for a data page, for search engines (Google Dataset
 * Search). Builds what every dataset page shares from the API's attribution
 * (`meta`) and the canonical URLs, and takes the category-specific parts as
 * input. No `distribution` is declared: the data is not offered as a download.
 */
export function buildDatasetJsonLd({
  meta,
  pageUrl,
  dataSourcesUrl,
  fields,
}: DatasetJsonLdInput): Record<string, unknown> {
  const { license, lastUpdated } = meta.source;

  return assembleDataset(
    { creator: organization(meta.source), licenses: [license], dateModified: lastUpdated },
    { pageUrl, dataSourcesUrl, fields },
  );
}

interface MultiProviderDatasetJsonLdInput extends Omit<DatasetJsonLdInput, 'meta'> {
  /** The attribution of every provider the page's data comes from (at least one). */
  metas: readonly ApiResponseMeta[];
}

/**
 * Like {@link buildDatasetJsonLd} for a page whose data comes from several providers, each with
 * its own license: every distinct provider is a `creator`, and `dateModified` is the most recent
 * update of any of them.
 */
export function buildMultiProviderDatasetJsonLd({
  metas,
  pageUrl,
  dataSourcesUrl,
  fields,
}: MultiProviderDatasetJsonLdInput): Record<string, unknown> {
  const sources = metas.map(({ source }) => source);
  const creators = sources
    .filter(({ provider }, index) => sources.findIndex((s) => s.provider === provider) === index)
    .map(organization);
  const dateModified = sources
    .map(({ lastUpdated }) => lastUpdated)
    .reduce((latest, current) => (current > latest ? current : latest));

  return assembleDataset(
    {
      creator: creators.length === 1 ? creators[0] : creators,
      licenses: sources.map(({ license }) => license),
      dateModified,
    },
    { pageUrl, dataSourcesUrl, fields },
  );
}
