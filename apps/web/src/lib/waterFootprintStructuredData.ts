import { buildDatasetJsonLd, buildSourceWork, type SourceWork } from '@/lib/datasetJsonLd';
import { waterFootprintWaterTypeLabels } from '@eco-metrics/shared';
import type { ApiResponseMeta, WaterFootprintProduct } from '@eco-metrics/shared';

interface StructuredDataInput {
  products: WaterFootprintProduct[];
  meta: ApiResponseMeta;
  /** Canonical URL of the page, with trailing slash. */
  pageUrl: string;
  /** Canonical URL of the site's data sources page, with trailing slash. */
  dataSourcesUrl: string;
}

/**
 * One source per cited publication. None states a license: those of most publications are not
 * recorded, and the few known ones would read as the license of the whole dataset.
 */
function publicationWorks(products: WaterFootprintProduct[]): SourceWork[] {
  const works = new Map<string, SourceWork>();
  for (const { source, sourceUrl, publisher } of products) {
    const key = JSON.stringify([source, sourceUrl]);
    if (!works.has(key)) {
      works.set(
        key,
        buildSourceWork({
          name: source,
          url: sourceUrl,
          publisher: publisher && { name: publisher.provider, url: publisher.sourceUrl },
        }),
      );
    }
  }
  return [...works.values()];
}

/**
 * schema.org `Dataset` of the products behind the water footprint page. It declares no time
 * range or place: each study has its own, and the products carry neither.
 */
export function buildWaterFootprintDatasetJsonLd({
  products,
  meta,
  pageUrl,
  dataSourcesUrl,
}: StructuredDataInput): Record<string, unknown> {
  const waterTypes = new Set(products.map(({ waterType }) => waterType));
  const works = publicationWorks(products);

  return buildDatasetJsonLd({
    meta,
    pageUrl,
    dataSourcesUrl,
    fields: {
      name: 'Water footprint of food and products',
      description:
        `Liters of water needed to produce ${products.length} products, from food and ` +
        `textiles to technology, vehicles and computing, compiled from ${works.length} cited ` +
        `publications. Each value declares its unit and the type of water it counts; values of ` +
        `different water types are not directly comparable.`,
      keywords: [
        'water footprint',
        'virtual water',
        'blue water',
        'green water',
        'grey water',
        'life cycle assessment',
        'food',
        'consumer products',
      ],
      worldwide: false,
      variableMeasured: [
        {
          '@type': 'PropertyValue',
          name: 'Water footprint of the product',
          unitText: 'liters per unit of product',
          measurementTechnique: [...waterTypes].map((type) => waterFootprintWaterTypeLabels[type]),
        },
      ],
      isBasedOn: works,
    },
  });
}
