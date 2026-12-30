import { useMemo } from 'react';

import { ChartPanel } from '@/components/charts/ChartPanel';
import { YearDataTable } from '@/components/YearDataTable';
import {
  areaScale,
  formatBurnedShare,
  formatHectares,
  scaleValues,
  type BurnedMeasure,
} from '@/lib/burnedArea';
import { formatWhole } from '@/lib/formatNumber';
import { buildWildfireBarsOption } from '@/lib/wildfireBarsOption';
import type { BurnedAreaData, BurnedAreaEntity } from '@eco-metrics/shared';

interface BurnedAreaBarsProps {
  data: Pick<BurnedAreaData, 'startYear' | 'endYear'>;
  entity: BurnedAreaEntity;
  measure: BurnedMeasure;
}

/** One place over the complete years, in the measure of the map, with both in the table. */
export function BurnedAreaBars({ data, entity, measure }: Readonly<BurnedAreaBarsProps>) {
  const { startYear, endYear } = data;
  const { name, area, share } = entity;
  const scale = areaScale(area);
  const unit = measure === 'share' ? '% of land' : scale.unit;
  const quantity = measure === 'share' ? 'share of land burned' : 'area burned';
  const title = `${name}: ${quantity} each year (${unit})`;

  const option = useMemo(() => {
    const values = measure === 'share' ? share : scaleValues(area, areaScale(area));
    return buildWildfireBarsOption({
      startYear,
      endYear,
      values,
      unit,
      name: `the ${quantity} in ${name}`,
      formatYear: (index) =>
        measure === 'share'
          ? `${formatBurnedShare(share[index] ?? 0, area[index])} of land`
          : formatHectares(area[index] ?? 0),
    });
  }, [startYear, endYear, name, area, share, measure, quantity, unit]);

  return (
    <>
      <ChartPanel
        title={title}
        option={option}
        kind="columns"
        deferred
        chartKey={unit}
        // The map announces a change of measure; this panel, a change of place.
        announcement={`Showing ${name} in the chart by year`}
      />
      <YearDataTable
        caption={`${name}: area burned each year, ${startYear}–${endYear}`}
        entityName={`${name} area burned`}
        srLabel="area burned each year"
        startYear={startYear}
        endYear={endYear}
        columns={[
          { header: 'Hectares', values: area, format: formatWhole },
          {
            header: '% of land',
            values: share,
            format: (value, index) => formatBurnedShare(value, area[index]),
          },
        ]}
      />
    </>
  );
}
