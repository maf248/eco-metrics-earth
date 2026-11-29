'use client';

import { useMemo } from 'react';
import type { ReactNode } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { RowDataTable, type RowDataColumn } from '@/components/RowDataTable';
import { buildLivingPlanetIndexOption, formatIndexValue } from '@/lib/livingPlanetIndexChartOption';
import { changeSinceBase } from '@/lib/livingPlanetIndexFigures';
import type { LivingPlanetIndexData } from '@eco-metrics/shared';

interface LivingPlanetIndexSectionProps {
  data: LivingPlanetIndexData;
  /** The "Data:" attribution with the WWF and ZSL credit, from the server. */
  attribution: ReactNode;
}

interface YearRow {
  year: number;
  index: number;
}

const format = (value: number | null | undefined): string | null =>
  value === null || value === undefined ? null : formatIndexValue(value);

/**
 * The Living Planet Index chart: the World with its confidence band, five regions switched on
 * from the legend (off by default), a sentence that says what the index is and the World's
 * change, and the table by year (newest first). Component state only.
 */
export function LivingPlanetIndexSection({ data, attribution }: LivingPlanetIndexSectionProps) {
  const option = useMemo(() => buildLivingPlanetIndexOption(data), [data]);
  const [world] = data.regions;
  const change = changeSinceBase(world, data);
  const years: YearRow[] = Array.from(
    { length: data.endYear - data.startYear + 1 },
    (_, index) => ({
      year: data.endYear - index,
      index: data.endYear - data.startYear - index,
    }),
  );
  const columns: RowDataColumn<YearRow>[] = [
    { header: world.name, format: ({ index }) => format(world.central[index]) },
    { header: `${world.name} lower`, format: ({ index }) => format(world.lower[index]) },
    { header: `${world.name} upper`, format: ({ index }) => format(world.upper[index]) },
    ...data.regions.slice(1).map(({ name, central }) => ({
      header: name,
      format: ({ index }: YearRow) => format(central[index]),
    })),
  ];

  return (
    <>
      <p className="text-sm text-fg-secondary" data-testid="lpi-description">
        {`The Living Planet Index is the average change in the relative abundance of monitored vertebrate populations since ${data.baseYear}, set to 1. It is not a count of species or individuals.`}
        {change ? (
          <>
            {` By ${change.year} the ${world.name} index was about `}
            <strong className="font-semibold text-fg">{`${change.magnitudeText} ${change.direction}`}</strong>
            {` than in ${data.baseYear} (${change.signedText}).`}
          </>
        ) : null}
      </p>
      <ChartPanel
        title={`Living Planet Index, ${data.startYear} to ${data.endYear} (${data.baseYear} = 1)`}
        description="The World is shown; use the legend to add a region. The shaded band is the confidence interval of the World."
        option={option}
        deferred
        announcement={`Showing the Living Planet Index from ${data.startYear} to ${data.endYear}`}
      />
      {attribution}
      <RowDataTable
        caption={`Living Planet Index by year, ${data.startYear}–${data.endYear} (${data.baseYear} = 1)`}
        entityName="the Living Planet Index"
        srLabel="Living Planet Index"
        rowHeaderLabel="Year"
        rowHeader={({ year }) => String(year)}
        rowKey={({ year }) => String(year)}
        rows={years}
        columns={columns}
      />
    </>
  );
}
