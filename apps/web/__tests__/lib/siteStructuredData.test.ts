import {
  buildBreadcrumbJsonLd,
  buildDataCatalogJsonLd,
  buildSiteJsonLd,
} from '@/lib/siteStructuredData';
import { SITE_DESCRIPTION } from '@/lib/socialMetadata';

type Node = Record<string, unknown>;

function nodes(): Node[] {
  return buildSiteJsonLd('https://example.org')['@graph'] as Node[];
}

function nodeOfType(type: string): Node {
  const node = nodes().find((candidate) => candidate['@type'] === type);
  if (!node) throw new Error(`missing ${type}`);
  return node;
}

describe('buildSiteJsonLd', () => {
  it('should declare the schema.org context', () => {
    expect(buildSiteJsonLd('https://example.org')['@context']).toBe('https://schema.org');
  });

  it('should describe the website with the canonical home URL', () => {
    expect(nodeOfType('WebSite')).toMatchObject({
      name: 'eco-metrics earth',
      url: 'https://example.org/',
      description: SITE_DESCRIPTION,
      inLanguage: 'en',
    });
  });

  it('should describe the organization with an absolute raster logo', () => {
    expect(nodeOfType('Organization')).toMatchObject({
      name: 'eco-metrics earth',
      url: 'https://example.org/',
      logo: 'https://example.org/icons/apple-touch-icon.png',
      sameAs: ['https://github.com/maf248/eco-metrics-earth'],
    });
  });

  it('should reference the organization as the publisher of the website', () => {
    expect(nodeOfType('WebSite').publisher).toEqual({ '@id': nodeOfType('Organization')['@id'] });
  });
});

describe('buildBreadcrumbJsonLd', () => {
  it('should list the home and the page, in order, with absolute URLs', () => {
    expect(
      buildBreadcrumbJsonLd('https://example.org', {
        name: 'Privacy',
        url: 'https://example.org/privacy/',
      }),
    ).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://example.org/' },
        { '@type': 'ListItem', position: 2, name: 'Privacy', item: 'https://example.org/privacy/' },
      ],
    });
  });
});

describe('buildDataCatalogJsonLd', () => {
  it('should describe the catalog published by the site, with no nested Dataset', () => {
    const catalog = buildDataCatalogJsonLd('https://example.org', {
      url: 'https://example.org/data-sources/',
      description: 'Every source.',
    });

    expect(catalog).toMatchObject({
      '@type': 'DataCatalog',
      '@id': 'https://example.org/data-sources/#catalog',
      url: 'https://example.org/data-sources/',
      description: 'Every source.',
      publisher: { '@id': nodeOfType('Organization')['@id'] },
    });
    expect(catalog).not.toHaveProperty('dataset');
  });
});
