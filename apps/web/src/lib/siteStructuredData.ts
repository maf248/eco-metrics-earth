import { SITE_DESCRIPTION, SITE_NAME } from './socialMetadata';

/** Raster logo for search engines, which do not take an SVG: the 180×180 touch icon. */
const LOGO_PATH = '/icons/apple-touch-icon.png';

/** Public profile of the project. */
const REPOSITORY_URL = 'https://github.com/maf248/eco-metrics-earth';

/** Name of the catalog every page dataset belongs to: the data sources page. */
export const DATA_CATALOG_NAME = 'eco-metrics earth data sources';

/** `@id` of the catalog, shared by the data sources page and every `Dataset`. */
export function dataCatalogId(dataSourcesUrl: string): string {
  return `${dataSourcesUrl}#catalog`;
}

/**
 * The site as the publisher of a page's data. Named in full, not only by `@id`: a search engine
 * reads each page on its own, and the complete `Organization` is only on the home.
 *
 * @param baseUrl Canonical site URL with no trailing slash (`siteUrl()`).
 */
export function buildPublisherReference(baseUrl: string): Record<string, unknown> {
  const homeUrl = `${baseUrl}/`;

  return {
    '@type': 'Organization',
    '@id': `${homeUrl}#organization`,
    name: SITE_NAME,
    url: homeUrl,
  };
}

/**
 * schema.org `Organization` and `WebSite` for the home page, as one graph: the site names
 * its publisher by `@id`, so both nodes describe the same entity once.
 *
 * @param baseUrl Canonical site URL with no trailing slash (`siteUrl()`).
 */
export function buildSiteJsonLd(baseUrl: string): Record<string, unknown> {
  const homeUrl = `${baseUrl}/`;
  const organization = buildPublisherReference(baseUrl);

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        ...organization,
        logo: `${baseUrl}${LOGO_PATH}`,
        sameAs: [REPOSITORY_URL],
      },
      {
        '@type': 'WebSite',
        '@id': `${homeUrl}#website`,
        name: SITE_NAME,
        url: homeUrl,
        description: SITE_DESCRIPTION,
        inLanguage: 'en',
        publisher: { '@id': organization['@id'] },
      },
    ],
  };
}

/**
 * schema.org `BreadcrumbList` of a page one level below the home.
 *
 * @param baseUrl Canonical site URL with no trailing slash (`siteUrl()`).
 * @param page The page: its short name and canonical URL, with trailing slash.
 */
export function buildBreadcrumbJsonLd(
  baseUrl: string,
  page: { name: string; url: string },
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${baseUrl}/` },
      { '@type': 'ListItem', position: 2, name: page.name, item: page.url },
    ],
  };
}

/**
 * schema.org `DataCatalog` of the data sources page, the catalog every page `Dataset` names.
 * It nests no `Dataset`: each one is declared once, on its own page.
 */
export function buildDataCatalogJsonLd(
  baseUrl: string,
  catalog: { url: string; description: string },
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'DataCatalog',
    '@id': dataCatalogId(catalog.url),
    name: DATA_CATALOG_NAME,
    description: catalog.description,
    url: catalog.url,
    inLanguage: 'en',
    isAccessibleForFree: true,
    publisher: buildPublisherReference(baseUrl),
  };
}
