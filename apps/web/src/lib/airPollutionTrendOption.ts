import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption, baseTooltipOption } from '@/components/charts/baseChartOption';
import { formatAirValue, type AirMeasureSeries, type AirPlace } from '@/lib/airPollution';
import { buildYearAxis } from '@/lib/yearAxis';
import { WHO_PM25_GUIDELINE, WORLD_ENTITY_CODE } from '@eco-metrics/shared';

export const GUIDELINE_LABEL = 'WHO guideline';

const axisFormatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

/**
 * Line chart of one place over time with the World to compare (World alone draws one line).
 * PM2.5 adds the WHO guideline as a labelled reference line. Pure and color-free; the axis starts
 * at zero and a missing year is a gap.
 */
export function buildAirPollutionTrendOption(
  place: AirPlace,
  world: AirPlace | undefined,
  { measure, startYear, endYear }: AirMeasureSeries,
): EChartsCoreOption {
  const base = baseChartOption();
  const comparison = world && place.code !== WORLD_ENTITY_CODE ? world : undefined;
  const line = { type: 'line', showSymbol: false, connectNulls: false } as const;

  return {
    ...base,
    legend: { show: comparison !== undefined, type: 'plain', top: 0 },
    grid: {
      containLabel: true,
      left: 8,
      right: 16,
      top: comparison ? 40 : 16,
      bottom: 8,
    },
    aria: {
      enabled: true,
      label: {
        description:
          `${place.name}${comparison ? ' and the world' : ''}: ` +
          `${measure === 'pm25' ? 'fine particles in the air (PM2.5)' : 'years of life lost to air pollution'}, ` +
          `${startYear} to ${endYear}. The data table below lists every year.`,
      },
    },
    tooltip: {
      ...baseTooltipOption(),
      valueFormatter: (value: unknown): string =>
        typeof value === 'number' ? formatAirValue(value, measure) : 'No data',
    },
    xAxis: buildYearAxis({ startYear, endYear }),
    yAxis: {
      type: 'value',
      min: 0,
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number): string => axisFormatter.format(value),
      },
    },
    series: [
      {
        ...line,
        name: place.name,
        data: place.values,
        lineStyle: { width: 2 },
        emphasis: { focus: 'series' },
        ...(measure === 'pm25'
          ? {
              markLine: {
                silent: true,
                symbol: 'none',
                lineStyle: { type: 'dashed', width: 1 },
                label: { formatter: GUIDELINE_LABEL, position: 'insideStartTop' },
                data: [{ yAxis: WHO_PM25_GUIDELINE }],
              },
            }
          : {}),
      },
      ...(comparison
        ? [
            {
              ...line,
              name: comparison.name,
              data: comparison.values,
              lineStyle: { width: 2, type: 'dotted' },
              emphasis: { focus: 'series' },
            },
          ]
        : []),
    ],
  };
}
