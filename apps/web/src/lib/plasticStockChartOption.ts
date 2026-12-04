import type { EChartsCoreOption } from 'echarts/core';

import {
  baseChartOption,
  baseTooltipOption,
  UNIT_NAME_GRID_TOP,
  yAxisUnitName,
} from '@/components/charts/baseChartOption';
import { wrappedLegend } from '@/components/charts/wrappedLegend';
import { escapeHtml } from '@/lib/escapeHtml';
import { formatCompact, formatOneDecimal } from '@/lib/formatNumber';
import { buildYearAxis } from '@/lib/yearAxis';
import type { PlasticLeakageData, PlasticLeakageRegion } from '@eco-metrics/shared';

const AXIS_LEGEND_GAP = 17;
const RIVERS_NAME = 'Rivers and lakes';
const OCEAN_NAME = 'Ocean';
const LEGEND = wrappedLegend([RIVERS_NAME, OCEAN_NAME], (height) => ({
  grid: { bottom: height + AXIS_LEGEND_GAP },
}));

interface AxisTooltipParam {
  axisValueLabel: string;
  marker: string;
  seriesName: string;
  value: unknown;
}

/**
 * Two areas from a zero baseline: the plastic accumulated in rivers and lakes and in the ocean,
 * per year. The areas overlap (they are not a stack: each is a total of its own) so they are
 * drawn translucent over their line. Pure and color-free; the text legend names both.
 */
export function buildPlasticStockOption(
  region: PlasticLeakageRegion,
  range: Pick<PlasticLeakageData, 'startYear' | 'endYear' | 'unit'>,
): EChartsCoreOption {
  const base = baseChartOption();
  const { legend, reserved, media } = LEGEND;

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `${region.name}: plastic accumulated in rivers and lakes and in the ocean, in millions ` +
          `of tonnes, ${range.startYear} to ${range.endYear}. The data table below lists every year.`,
      },
    },
    grid: { ...(base.grid as object), ...reserved.grid, top: UNIT_NAME_GRID_TOP },
    legend,
    media,
    tooltip: {
      ...baseTooltipOption(),
      formatter: (params: AxisTooltipParam[]): string =>
        [
          params[0]?.axisValueLabel ?? '',
          ...params.map(
            ({ marker, seriesName, value }) =>
              `${marker}${escapeHtml(seriesName)}: <strong>${formatOneDecimal(value as number)}\u00a0${range.unit}</strong>`,
          ),
        ].join('<br/>'),
    },
    xAxis: buildYearAxis(range),
    yAxis: {
      type: 'value',
      min: 0,
      ...yAxisUnitName(range.unit),
      axisLabel: { hideOverlap: true, formatter: (value: number): string => formatCompact(value) },
    },
    series: [
      {
        type: 'line',
        name: RIVERS_NAME,
        symbol: 'none',
        areaStyle: { opacity: 0.25 },
        data: region.riversStock,
      },
      {
        type: 'line',
        name: OCEAN_NAME,
        symbol: 'none',
        areaStyle: { opacity: 0.25 },
        data: region.oceanStock,
      },
    ],
  };
}
