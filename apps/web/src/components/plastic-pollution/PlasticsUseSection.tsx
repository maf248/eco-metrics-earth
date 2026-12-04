'use client';

import { useMemo } from 'react';
import type { CSSProperties } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { LazyBarEChart } from '@/components/charts/LazyBarEChart';
import { RenderWhenVisible } from '@/components/charts/RenderWhenVisible';
import { DataAttribution } from '@/components/DataAttribution';
import { DataTableDisclosure } from '@/components/DataTableDisclosure';
import { PlasticCredit } from '@/components/plastic-pollution/PlasticCredit';
import { ScrollRegion } from '@/components/ScrollRegion';
import { YearDataTable } from '@/components/YearDataTable';
import { formatOneDecimal } from '@/lib/formatNumber';
import {
  buildApplicationRows,
  buildApplicationsOption,
  plasticApplicationsBarsHeight,
} from '@/lib/plasticApplicationsChartOption';
import type { PlasticPollutionPayload } from '@/lib/plasticPollution';
import { deriveSecondaryUse } from '@/lib/plasticPollutionKeyFigures';
import { buildPlasticUseOption } from '@/lib/plasticUseChartOption';
import type { PlasticsUseData } from '@eco-metrics/shared';

interface PlasticsUseSectionProps {
  data: PlasticPollutionPayload<PlasticsUseData>;
}

/**
 * Plastics use: the world line (the first chart of the page, not deferred) and the applications
 * of the last year as sorted bars (deferred), with the secondary share sentence and a table for
 * each. The OECD publishes the application breakdown for the world only, so there is no region
 * selector.
 */
export function PlasticsUseSection({ data: { data, meta } }: Readonly<PlasticsUseSectionProps>) {
  const { startYear, endYear, unit, world } = data;
  const useOption = useMemo(() => buildPlasticUseOption(data), [data]);
  const rows = useMemo(() => buildApplicationRows(data), [data]);
  const applicationsOption = useMemo(
    () => buildApplicationsOption(rows, { endYear, unit }),
    [rows, endYear, unit],
  );
  const secondary = deriveSecondaryUse(data);
  const height = `${plasticApplicationsBarsHeight(rows.length)}px`;

  return (
    <>
      <p className="text-sm text-fg-secondary">
        How much plastic the world uses each year, in millions of tonnes (Mt), and what it is used
        for. The OECD publishes the breakdown by application for the world only.
      </p>

      <ChartPanel title={`World plastics use, ${startYear}–${endYear} (Mt)`} option={useOption} />

      <YearDataTable
        caption={`World plastics use by year, ${startYear}–${endYear}, in millions of tonnes`}
        entityName="the world plastics use"
        srLabel="world plastics use by year"
        startYear={startYear}
        endYear={endYear}
        columns={[
          { header: 'Total use (Mt)', values: world.use, format: formatOneDecimal },
          { header: 'New plastic (Mt)', values: world.primary, format: formatOneDecimal },
          { header: 'Recycled plastic (Mt)', values: world.secondary, format: formatOneDecimal },
        ]}
        wide
      />

      {secondary ? (
        <p className="mt-3 text-sm text-fg-body" data-testid="plastic-secondary-sentence">
          In {secondary.year}, {secondary.secondary}&nbsp;Mt of the {secondary.total}&nbsp;Mt was
          made from recycled plastic, {secondary.share}. The other {secondary.primary}&nbsp;Mt was
          new plastic.
        </p>
      ) : null}

      <h3 className="mb-2 mt-6 text-base font-semibold leading-snug text-fg sm:text-lg">
        {`What the world uses plastic for, ${endYear} (Mt)`}
      </h3>
      <div style={{ '--bars-h': height, '--bars-h-sm': height } as CSSProperties}>
        <RenderWhenVisible variant="bars" rows={rows.length}>
          <LazyBarEChart option={applicationsOption} rows={rows.length} />
        </RenderWhenVisible>
      </div>

      <DataTableDisclosure srLabel="plastics use by application">
        <ScrollRegion
          label={`World plastics use by application, ${endYear}`}
          className="mt-2 max-h-96"
        >
          <table className="w-full min-w-72 border-separate border-spacing-0 text-sm tabular-nums">
            <caption className="px-3 py-2 text-left font-medium text-fg">
              {`World plastics use by application in ${endYear}, in millions of tonnes, largest first`}
            </caption>
            <thead className="sticky top-0 bg-surface-card">
              <tr className="text-fg *:border-b *:border-line-strong">
                <th scope="col" className="px-3 py-2 text-left font-semibold">
                  Application
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  Use (Mt)
                </th>
                <th scope="col" className="px-3 py-2 text-right font-semibold">
                  Share
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="*:border-b *:border-line-subtle last:*:border-b-0">
                  <th scope="row" className="px-3 py-2 text-left font-medium text-fg">
                    {row.name}
                  </th>
                  <td className="px-3 py-2 text-right text-fg-body">
                    {formatOneDecimal(row.value)}
                  </td>
                  <td className="px-3 py-2 text-right text-fg-body">
                    {formatOneDecimal(row.share)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      </DataTableDisclosure>

      <DataAttribution testId="plastic-use-attribution" meta={meta} />
      <PlasticCredit
        origin={data.origin}
        dataset={data.dataset}
        meta={meta}
        testId="plastic-use-credit"
      />
    </>
  );
}
