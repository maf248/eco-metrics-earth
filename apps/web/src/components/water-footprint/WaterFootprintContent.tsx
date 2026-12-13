import Link from 'next/link';

import { JsonLd } from '@/components/JsonLd';
import { SourceAttribution } from '@/components/SourceAttribution';
import { WaterFootprintTable } from '@/components/water-footprint/WaterFootprintTable';
import { formatUtcDate } from '@/lib/formatUtcDate';
import { LINK_CLASS_NAME } from '@/lib/linkClassName';
import { siteUrl } from '@/lib/siteUrl';
import type { WaterFootprintPayload } from '@/lib/waterFootprint';
import { BATHTUB_LITERS, SHOWER_LITERS } from '@/lib/waterFootprintEquivalents';
import { WATER_FOOTPRINT_HEADINGS } from '@/lib/waterFootprintHeadings';
import { buildWaterFootprintDatasetJsonLd } from '@/lib/waterFootprintStructuredData';
import { ECO_CATEGORIES } from '@eco-metrics/shared';
import type { DataSourcePublisher, WaterFootprintProduct } from '@eco-metrics/shared';

interface WaterFootprintContentProps {
  data: WaterFootprintPayload;
}

function distinctPublishers(products: WaterFootprintProduct[]): DataSourcePublisher[] {
  const byName = new Map<string, DataSourcePublisher>();
  for (const { publisher } of products) {
    if (publisher && !byName.has(publisher.provider)) {
      byName.set(publisher.provider, publisher);
    }
  }
  return [...byName.values()];
}

export function WaterFootprintContent({ data: { products, meta } }: WaterFootprintContentProps) {
  const publishers = distinctPublishers(products);
  const hasProducts = products.length > 0;

  return (
    <div className="w-full max-w-6xl sm:px-4">
      {meta && hasProducts && (
        <JsonLd
          data={buildWaterFootprintDatasetJsonLd({
            products,
            meta,
            pageUrl: `${siteUrl()}/${ECO_CATEGORIES.WATER_FOOTPRINT}/`,
            dataSourcesUrl: `${siteUrl()}/data-sources/`,
          })}
        />
      )}
      <p className="mb-3 text-center text-fg-secondary">
        Compare the water footprint of everyday products — from food and textiles to technology,
        manufactured goods and computing.
      </p>
      {hasProducts && (
        <h2 className="mb-2 mt-6 text-center text-xl font-semibold text-fg">
          {WATER_FOOTPRINT_HEADINGS.comparability}
        </h2>
      )}
      <p className="mb-6 text-center text-sm text-fg-muted">
        Entries are measured on different bases — see the &ldquo;Water type&rdquo; column.
        Blue-water values count only fresh surface and groundwater (for most foods, the water
        withdrawn), green + blue values also count rainwater, green + blue + grey values add the
        water needed to dilute pollution, and life-cycle values differ by whether they include the
        water embodied in electricity. Values of different water types are not directly comparable.
      </p>

      {!hasProducts && (
        <p className="text-fg-body">No water footprint data is currently available.</p>
      )}

      {hasProducts && (
        <>
          <h2 className="mb-4 text-xl font-semibold text-fg">
            {WATER_FOOTPRINT_HEADINGS.products}
          </h2>
          <WaterFootprintTable products={products} />
          <p className="mt-6 text-sm text-fg-muted">
            Equivalents are illustrative references: one average shower ≈ {SHOWER_LITERS} L, one
            full bathtub ≈ {BATHTUB_LITERS} L. They are not part of the cited dataset.
          </p>
          <p className="mb-8 mt-2 text-sm text-fg-muted">
            {meta && (
              <>
                Compiled by {meta.source.provider}, updated{' '}
                <time dateTime={meta.source.lastUpdated}>
                  {formatUtcDate(meta.source.lastUpdated)}
                </time>
                .{' '}
              </>
            )}
            {publishers.length > 0 && (
              <>
                Some values are republished by{' '}
                {publishers.map((publisher, index) => (
                  <span key={publisher.provider}>
                    {index > 0 && ', '}
                    <SourceAttribution source={publisher} />
                  </span>
                ))}
                .{' '}
              </>
            )}
            <Link href="/data-sources/" className={LINK_CLASS_NAME}>
              All data sources
            </Link>
          </p>
        </>
      )}
    </div>
  );
}

WaterFootprintContent.displayName = 'WaterFootprintContent';
