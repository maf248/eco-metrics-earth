'use client';

import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';

import { LazyBarEChart } from '@/components/charts/LazyBarEChart';
import { RenderWhenVisible } from '@/components/charts/RenderWhenVisible';
import { DataAttribution } from '@/components/DataAttribution';
import { DataTableDisclosure } from '@/components/DataTableDisclosure';
import { GlambieCredit } from '@/components/glacier-melting/GlambieCredit';
import { MeasureToggle } from '@/components/MeasureToggle';
import { ScrollRegion } from '@/components/ScrollRegion';
import { SortHeader } from '@/components/SortHeader';
import { yearRange } from '@/lib/glacierMeltingKeyFigures';
import {
  buildRegionRows,
  defaultRegionSort,
  formatRegionTotal,
  REGION_MEASURE_LABELS,
  sortRegionRows,
  type RegionMeasure,
  type RegionSort,
} from '@/lib/glacierRegions';
import {
  buildGlacierRegionsOption,
  glacierRegionsBarsHeight,
} from '@/lib/glacierRegionsChartOption';
import type { ApiResponseMeta, GlacierRegionsData } from '@eco-metrics/shared';

interface GlacierRegionsSectionProps {
  data: { data: GlacierRegionsData; meta: ApiResponseMeta };
}

const MEASURE_OPTIONS: { value: RegionMeasure; label: string }[] = [
  { value: 'mwe', label: 'Thickness (m w.e.)' },
  { value: 'gt', label: 'Mass (Gt)' },
];

/**
 * The 19 glacier regions ranked by the ice they lost, as sorted bars with a measure toggle and a
 * sortable ranking table. Component state only. The chart sits below the fold, so it mounts when
 * it scrolls into view; the bars draw the loss as a length (ice lost) and the table and tooltip
 * print the signed totals.
 */
export function GlacierRegionsSection({ data: { data, meta } }: GlacierRegionsSectionProps) {
  const { startYear, endYear, dataset } = data;
  const [measure, setMeasure] = useState<RegionMeasure>('mwe');
  const [sort, setSort] = useState<RegionSort>(defaultRegionSort('mwe'));
  const rows = useMemo(() => buildRegionRows(data), [data]);
  const period = yearRange(startYear, endYear);
  const option = useMemo(
    () => buildGlacierRegionsOption(rows, measure, { startYear, endYear }),
    [rows, measure, startYear, endYear],
  );
  const sorted = useMemo(() => sortRegionRows(rows, sort), [rows, sort]);
  const height = `${glacierRegionsBarsHeight(rows.length)}px`;
  const { name, unit } = REGION_MEASURE_LABELS[measure];
  const chartTitle = `Ice lost by glacier region, ${period} (${measure === 'mwe' ? 'metres of water equivalent' : 'gigatonnes'})`;

  const changeMeasure = (next: RegionMeasure): void => {
    setMeasure(next);
    // The table starts from the measure the chart shows; the user can still sort it any way.
    setSort(defaultRegionSort(next));
  };

  return (
    <>
      <p className="text-sm text-fg-secondary">
        How much ice each of the world&rsquo;s {rows.length} glacier regions lost from {startYear}{' '}
        to {endYear}. Thickness is how thick a layer of water the lost ice would make over the
        glaciers of the region (metres of water equivalent, m&nbsp;w.e.); mass is the total weight
        lost.
      </p>
      <p className="mt-2 text-sm text-fg-secondary" data-testid="glacier-regions-notes">
        &ldquo;Greenland periphery&rdquo; and &ldquo;Antarctic and subantarctic&rdquo; are the
        glaciers around the ice sheets, not the ice sheets themselves. Thickness is per unit of
        glacier area, so a small region can lead one measure and a large one the other.
      </p>

      <div className="mt-4">
        <MeasureToggle
          legend="Measure"
          options={MEASURE_OPTIONS}
          value={measure}
          onChange={changeMeasure}
        />
      </div>

      <h3 className="mb-2 mt-6 text-base font-semibold leading-snug text-fg sm:text-lg">
        {chartTitle}
      </h3>
      <div style={{ '--bars-h': height, '--bars-h-sm': height } as CSSProperties}>
        <RenderWhenVisible variant="bars" rows={rows.length}>
          <LazyBarEChart option={option} rows={rows.length} />
        </RenderWhenVisible>
      </div>
      <p role="status" className="sr-only">
        {`Showing the ice lost by each region as ${name.toLowerCase()} in ${unit}, largest loss first`}
      </p>

      <DataAttribution testId="glacier-regions-attribution" meta={meta} />
      <GlambieCredit citation={dataset.citation} testId="glacier-regions-credit" />

      <DataTableDisclosure srLabel="glacier regions ranked by ice lost">
        <ScrollRegion
          label={`Glacier regions ranked by ice lost, ${period}`}
          className="mt-2 max-h-96"
          testId="glacier-regions-region"
        >
          {/* Borders on the cells: a collapsed border scrolls away from the sticky header. */}
          <table className="w-full min-w-72 border-separate border-spacing-0 text-sm tabular-nums">
            <caption className="px-3 py-2 text-left font-medium text-fg">
              {`Glacier regions ranked by ice lost, ${period}. The rank follows the measure the table is sorted by.`}
            </caption>
            <thead className="sticky top-0 z-10 bg-surface-card">
              <tr className="text-fg *:border-b *:border-line-strong">
                <th scope="col" className="w-10 px-3 py-2 text-right font-semibold">
                  <span aria-hidden="true" className="sm:hidden">
                    #
                  </span>
                  <span className="sr-only sm:not-sr-only">Rank</span>
                </th>
                <th scope="col" className="px-3 py-2 text-left font-semibold">
                  Region
                </th>
                {(['mwe', 'gt'] as const).map((key) => (
                  <SortHeader
                    key={key}
                    active={sort.key === key}
                    order={sort.order}
                    firstOrder="ascending"
                    onSort={(order) => setSort({ key, order })}
                    className="px-3 py-1 text-right font-semibold"
                  >
                    <span className="flex flex-col items-end">
                      <span>{REGION_MEASURE_LABELS[key].name}</span>
                      <span className="text-xs font-normal">{REGION_MEASURE_LABELS[key].unit}</span>
                    </span>
                  </SortHeader>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
                <tr key={row.id} className="*:border-b *:border-line-subtle last:*:border-b-0">
                  <td className="px-3 py-2 text-right text-fg-muted">{row.rank}</td>
                  <th scope="row" className="px-3 py-2 text-left font-medium text-fg">
                    {row.name}
                  </th>
                  <td className="px-3 py-2 text-right text-fg-body">
                    {formatRegionTotal(row.mwe, 'mwe')}
                  </td>
                  <td className="px-3 py-2 text-right text-fg-body">
                    {formatRegionTotal(row.gt, 'gt')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      </DataTableDisclosure>
    </>
  );
}
