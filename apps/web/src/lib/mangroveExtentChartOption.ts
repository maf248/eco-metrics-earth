import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption, baseTooltipOption } from '@/components/charts/baseChartOption';
import { formatSquareKm } from '@/lib/mangroves';
import { buildYearAxis } from '@/lib/yearAxis';
import type { MangroveEntity } from '@eco-metrics/shared';

export const MANGROVE_UNIT_LABEL = 'square kilometres';

/**
 * Line chart of the mangrove extent of one entity in square kilometres. Pure and color-free. The
 * value axis follows the data (chart rule 12): the extent moves by a fraction of a percent in 40
 * years, so a zero baseline would draw a flat line; the tooltip and the table carry the exact
 * values. A missing year is a `null` gap, never a zero.
 */
export function buildMangroveExtentOption(
  entity: Pick<MangroveEntity, 'name' | 'extent'>,
  range: { startYear: number; endYear: number },
): EChartsCoreOption {
  const base = baseChartOption();
  const axisFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

  return {
    ...base,
    legend: { show: false },
    // The generated description would print `null` as "NaN".
    aria: {
      enabled: true,
      label: {
        description:
          `${entity.name}: mangrove extent in ${MANGROVE_UNIT_LABEL}, ${range.startYear} to ` +
          `${range.endYear}. The value axis does not start at zero. ` +
          'The data table below lists every year.',
      },
    },
    tooltip: {
      ...baseTooltipOption(),
      valueFormatter: (value: unknown): string =>
        typeof value === 'number' ? `${formatSquareKm(value)}\u00a0km²` : 'No data',
    },
    xAxis: buildYearAxis(range, 5),
    yAxis: {
      type: 'value',
      scale: true,
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number): string => axisFormatter.format(value),
      },
    },
    series: [
      {
        type: 'line',
        name: entity.name,
        data: entity.extent,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 2 },
        emphasis: { focus: 'series' },
      },
    ],
  };
}
