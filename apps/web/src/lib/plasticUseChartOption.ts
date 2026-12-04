import type { EChartsCoreOption } from 'echarts/core';

import {
  baseChartOption,
  baseTooltipOption,
  UNIT_NAME_GRID_TOP,
  yAxisUnitName,
} from '@/components/charts/baseChartOption';
import { escapeHtml } from '@/lib/escapeHtml';
import { formatCompact, formatOneDecimal } from '@/lib/formatNumber';
import { buildYearAxis } from '@/lib/yearAxis';
import type { PlasticsUseData } from '@eco-metrics/shared';

interface AxisTooltipParam {
  axisValueLabel: string;
  marker: string;
  seriesName: string;
  value: unknown;
}

/**
 * Line of the world plastics use per year, one series on a value axis that starts at zero
 * (a magnitude). Pure and color-free; the generated `aria` description is replaced by our own.
 */
export function buildPlasticUseOption(
  data: Pick<PlasticsUseData, 'startYear' | 'endYear' | 'unit' | 'world'>,
): EChartsCoreOption {
  const { startYear, endYear, unit, world } = data;
  const base = baseChartOption();

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `World plastics use per year in millions of tonnes, ${startYear} to ${endYear}: from ` +
          `${formatOneDecimal(world.use[0])} to ${formatOneDecimal(world.use[world.use.length - 1])}. ` +
          'The data table below lists every year.',
      },
    },
    grid: { ...(base.grid as object), top: UNIT_NAME_GRID_TOP },
    legend: { show: false },
    tooltip: {
      ...baseTooltipOption(),
      formatter: (params: AxisTooltipParam[]): string =>
        [
          params[0]?.axisValueLabel ?? '',
          ...params.map(
            ({ marker, seriesName, value }) =>
              `${marker}${escapeHtml(seriesName)}: <strong>${formatOneDecimal(value as number)}\u00a0${unit}</strong>`,
          ),
        ].join('<br/>'),
    },
    xAxis: buildYearAxis({ startYear, endYear }),
    yAxis: {
      type: 'value',
      min: 0,
      ...yAxisUnitName(unit),
      axisLabel: { hideOverlap: true, formatter: (value: number): string => formatCompact(value) },
    },
    series: [
      {
        type: 'line',
        name: 'World plastics use',
        symbol: 'none',
        data: world.use,
      },
    ],
  };
}
