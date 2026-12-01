import { buildWaterFootprintDatasetJsonLd } from '@/lib/waterFootprintStructuredData';

import { WATER_FOOTPRINT_META, WATER_FOOTPRINT_PRODUCT } from '../fixtures/waterFootprint';

const COTTON = {
  ...WATER_FOOTPRINT_PRODUCT,
  product: 'Cotton (seed cotton)',
  waterType: 'green-blue-grey' as const,
  source: 'Mekonnen & Hoekstra (2011), Hydrology and Earth System Sciences 15:1577-1600',
  sourceUrl: 'https://doi.org/10.5194/hess-15-1577-2011',
};
const REPUBLISHED = {
  ...WATER_FOOTPRINT_PRODUCT,
  publisher: {
    provider: 'Our World in Data',
    license: 'CC BY 4.0',
    sourceUrl: 'https://ourworldindata.org',
  },
};

function build(products = [REPUBLISHED, { ...REPUBLISHED, product: 'Pears' }, COTTON]) {
  return buildWaterFootprintDatasetJsonLd({
    products,
    meta: WATER_FOOTPRINT_META,
    pageUrl: 'https://eco-metrics.earth/water-footprint/',
    dataSourcesUrl: 'https://eco-metrics.earth/data-sources/',
  });
}

describe('buildWaterFootprintDatasetJsonLd', () => {
  it('should list each cited publication once, with the publisher only when it is known', () => {
    expect(build().isBasedOn).toEqual([
      {
        '@type': 'CreativeWork',
        name: REPUBLISHED.source,
        url: REPUBLISHED.sourceUrl,
        publisher: {
          '@type': 'Organization',
          name: 'Our World in Data',
          url: 'https://ourworldindata.org',
        },
      },
      { '@type': 'CreativeWork', name: COTTON.source, url: COTTON.sourceUrl },
    ]);
  });

  it('should declare no license, period or place', () => {
    const jsonLd = build();

    expect(jsonLd).not.toHaveProperty('license');
    expect(jsonLd).not.toHaveProperty('temporalCoverage');
    expect(jsonLd).not.toHaveProperty('spatialCoverage');
    expect(JSON.stringify(jsonLd)).not.toContain('license');
  });

  it('should take the creator and the date from the attribution', () => {
    expect(build()).toMatchObject({
      '@id': 'https://eco-metrics.earth/water-footprint/#dataset',
      creator: {
        '@type': 'Organization',
        name: 'eco-metrics earth',
        url: 'https://eco-metrics.earth/',
      },
      dateModified: WATER_FOOTPRINT_META.source.lastUpdated,
    });
  });

  it('should describe the products, with the warning on comparability', () => {
    const description = build().description as string;

    expect(description).toContain('3 products');
    expect(description).toContain('2 cited publications');
    expect(description).toContain('different water types are not directly comparable');
    expect(description.length).toBeGreaterThanOrEqual(50);
    expect(description.length).toBeLessThanOrEqual(5000);
  });

  it('should measure one variable on the water types present', () => {
    expect(build().variableMeasured).toEqual([
      expect.objectContaining({
        '@type': 'PropertyValue',
        measurementTechnique: ['Blue water', 'Green + blue + grey'],
      }),
    ]);
  });
});
