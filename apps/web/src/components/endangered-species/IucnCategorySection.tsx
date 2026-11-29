'use client';

import { useMemo } from 'react';
import type { ReactNode } from 'react';

import { LazyPieEChart } from '@/components/charts/LazyPieEChart';
import { CARD_CLASS_NAME } from '@/lib/cardClassNames';
import { formatWhole } from '@/lib/formatNumber';
import { buildIucnCategoryDonutOption } from '@/lib/iucnCategoryDonutOption';
import { assessedOf, buildLegendRows } from '@/lib/redListFigures';
import type { RedListData } from '@eco-metrics/shared';

interface IucnCategorySectionProps {
  data: RedListData;
  /** The "Data:" attribution with the IUCN credit, from the server. */
  attribution: ReactNode;
}

const IUCN_CATEGORY_HEADING_ID = 'iucn-categories-heading';

/**
 * The donut of the eight Red List categories and its always-visible legend table, which is the
 * donut's text equivalent: color swatch, name, code, count and share of the assessed species. The
 * donut is the first chart of the page, so it is not deferred.
 */
export function IucnCategorySection({ data, attribution }: IucnCategorySectionProps) {
  const option = useMemo(() => buildIucnCategoryDonutOption(data.counts), [data.counts]);
  const rows = buildLegendRows(data);
  const assessed = formatWhole(assessedOf(data.counts));

  return (
    <section
      aria-labelledby={IUCN_CATEGORY_HEADING_ID}
      data-testid="iucn-category-section"
      className={`mt-8 ${CARD_CLASS_NAME}`}
    >
      <h2 id={IUCN_CATEGORY_HEADING_ID} className="mb-4 text-xl font-semibold text-fg">
        IUCN Red List categories
      </h2>
      <h3 className="text-base font-semibold leading-snug text-fg sm:text-lg">
        {`Species assessed by Red List category (${assessed} species)`}
      </h3>
      <div className="mt-2 grid gap-4 md:grid-cols-2 md:items-center">
        <LazyPieEChart option={option} palette="iucnCategory" />
        <div className="overflow-x-auto" data-testid="iucn-legend-table">
          <table className="w-full border-collapse text-sm tabular-nums">
            <caption className="sr-only">Species assessed by IUCN Red List category</caption>
            <thead>
              <tr className="border-b border-line-strong text-fg">
                <th scope="col" className="px-2 py-2 text-left font-semibold">
                  Category
                </th>
                <th scope="col" className="px-2 py-2 text-left font-semibold">
                  Code
                </th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">
                  Species
                </th>
                <th scope="col" className="px-2 py-2 text-right font-semibold">
                  Share
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ code, name, count, share, token }) => (
                <tr
                  key={code}
                  data-testid={`iucn-legend-row-${code}`}
                  className="border-b border-line-subtle last:border-b-0"
                >
                  <th scope="row" className="px-2 py-2 text-left font-medium text-fg">
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        data-token={token}
                        className="block size-3 shrink-0 rounded-sm ring-1 ring-line-strong"
                        style={{ background: `var(--${token})` }}
                      />
                      {name}
                    </span>
                  </th>
                  <td className="px-2 py-2 text-left text-fg-secondary">{code}</td>
                  <td className="px-2 py-2 text-right text-fg-body">{formatWhole(count)}</td>
                  <td className="px-2 py-2 text-right text-fg-body">{share}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {attribution}
    </section>
  );
}
