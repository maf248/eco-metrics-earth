import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption, baseTooltipOption } from '@/components/charts/baseChartOption';
import { formatWhole } from '@/lib/formatNumber';
import { formatMetres, iceMetresFromWater } from '@/lib/glacierMeltingKeyFigures';
import { buildYearAxis } from '@/lib/yearAxis';
import type { ReferenceGlaciersData } from '@eco-metrics/shared';

type ChartData = Pick<
  ReferenceGlaciersData,
  'startYear' | 'endYear' | 'referenceYear' | 'count' | 'annual' | 'cumulative'
>;

/** Metres of water equivalent from the payload's millimetres. */
export const toMetres = (millimetres: number): number => millimetres / 1000;

interface TooltipParam {
  dataIndex: number;
}

/**
 * The cumulative mass balance of the reference glaciers since the reference year, in metres of
 * water equivalent. A line on an axis that includes zero, with a labelled zero line for the
 * reference year; the tooltip adds the annual value, the ice thickness equivalent and the number
 * of glaciers behind the year. Pure and color-free.
 */
export function buildReferenceGlaciersOption(data: ChartData): EChartsCoreOption {
  const { startYear, endYear, referenceYear, count, annual, cumulative } = data;
  const base = baseChartOption();
  const referenceLabel = `${referenceYear} level`;

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `Line chart of the cumulative mass balance of the reference glaciers in metres of water ` +
          `equivalent, relative to ${referenceYear}, from ${startYear} to ${endYear}, ending at ` +
          `${formatMetres(toMetres(cumulative[cumulative.length - 1]))} metres. ` +
          'The data table below lists every year.',
      },
    },
    legend: { show: false },
    tooltip: {
      ...baseTooltipOption(),
      formatter: (params: TooltipParam | TooltipParam[]): string => {
        const [{ dataIndex }] = Array.isArray(params) ? params : [params];
        const total = toMetres(cumulative[dataIndex]);
        return [
          String(startYear + dataIndex),
          `Cumulative: ${formatMetres(total)} m w.e.`,
          `About ${formatMetres(iceMetresFromWater(total))} m of ice`,
          `Year: ${formatMetres(toMetres(annual[dataIndex]), 2)} m w.e.`,
          `Glaciers: ${formatWhole(count[dataIndex])}`,
        ].join('<br/>');
      },
    },
    xAxis: buildYearAxis({ startYear, endYear }),
    yAxis: {
      type: 'value',
      // Zero is always inside the axis: the series is read against the reference year.
      scale: false,
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number): string => formatMetres(value, 0),
      },
    },
    series: [
      {
        type: 'line',
        name: 'Cumulative mass balance',
        data: cumulative.map(toMetres),
        showSymbol: false,
        lineStyle: { width: 2 },
        emphasis: { focus: 'series' },
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { width: 1, type: 'dashed' },
          data: [{ yAxis: 0, label: { formatter: referenceLabel, position: 'insideEndBottom' } }],
        },
      },
    ],
  };
}
