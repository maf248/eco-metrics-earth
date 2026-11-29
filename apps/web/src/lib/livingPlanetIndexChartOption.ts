import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption } from '@/components/charts/baseChartOption';
import { buildConfidenceBandSeries } from '@/components/charts/confidenceBand';
import { wrappedLegend } from '@/components/charts/wrappedLegend';
import { escapeHtml } from '@/lib/escapeHtml';
import { buildYearAxis } from '@/lib/yearAxis';
import type { LivingPlanetIndexData } from '@eco-metrics/shared';

const NO_DATA = 'No data';
const LEGEND_GAP = 17;

const indexFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** The index with two decimals: `0.27`. */
export function formatIndexValue(value: number): string {
  return indexFormatter.format(value);
}

interface TooltipParam {
  dataIndex: number;
  seriesName: string;
  marker: string;
  value: number | null;
}

/**
 * Line chart of the Living Planet Index. The World (the payload's first region) is the
 * highlighted series with its confidence band; every region is always in the option, so a color
 * follows its entity, and the legend selection leaves the regions off by default. Pure and
 * color-free: colors come from the categorical palette by series name, in the payload's order.
 * A missing value is a gap, never zero; the value axis includes zero and a labelled reference
 * line marks the base year level.
 */
export function buildLivingPlanetIndexOption(
  data: Pick<LivingPlanetIndexData, 'startYear' | 'endYear' | 'baseYear' | 'unit' | 'regions'>,
): EChartsCoreOption {
  const { startYear, endYear, regions } = data;
  const [world, ...others] = regions;
  const names = regions.map(({ name }) => name);
  const legend = wrappedLegend(names, (height) => ({ grid: { bottom: height + LEGEND_GAP } }));
  const base = baseChartOption();
  const baseLevelLabel = `${data.baseYear} level`;

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `Line chart of the Living Planet Index from ${startYear} to ${endYear}, where ${data.baseYear} equals 1: ` +
          `the ${world.name} with its confidence band, and ${others.length} regions that can be switched on from the legend. ` +
          'The data table below lists every year.',
      },
    },
    grid: { containLabel: true, left: 8, right: 16, top: 16, ...legend.reserved.grid },
    legend: {
      ...legend.legend,
      data: names,
      selected: Object.fromEntries(names.map((name, index) => [name, index === 0])),
    },
    media: legend.media,
    tooltip: {
      confine: true,
      trigger: 'axis',
      formatter: (params: TooltipParam | TooltipParam[]): string => {
        const list = Array.isArray(params) ? params : [params];
        if (list.length === 0) {
          return '';
        }
        const { dataIndex } = list[0];
        const lines = list.map(
          ({ marker, seriesName, value }) =>
            `${marker}${escapeHtml(seriesName)}: <strong>${value === null ? NO_DATA : formatIndexValue(value)}</strong>`,
        );
        const low = world.lower[dataIndex];
        const high = world.upper[dataIndex];
        const interval =
          list.some(({ seriesName }) => seriesName === world.name) && low !== null && high !== null
            ? [
                `${escapeHtml(world.name)} range ${formatIndexValue(low)} to ${formatIndexValue(high)}`,
              ]
            : [];
        return [String(startYear + dataIndex), ...lines, ...interval].join('<br/>');
      },
    },
    xAxis: buildYearAxis({ startYear, endYear }),
    yAxis: {
      type: 'value',
      // Zero is always inside the axis: the index is read against 0 and against its base level.
      min: 0,
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number): string => formatIndexValue(value),
      },
    },
    series: [
      ...buildConfidenceBandSeries({ name: world.name, lower: world.lower, upper: world.upper }),
      ...regions.map(({ name, central }, index) => ({
        type: 'line',
        name,
        data: central,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: index === 0 ? 3 : 2 },
        emphasis: { focus: 'series' },
      })),
      // A series of its own, absent from the legend: switching the World off keeps the line.
      {
        type: 'line',
        name: baseLevelLabel,
        data: [],
        silent: true,
        markLine: {
          silent: true,
          symbol: 'none',
          lineStyle: { width: 1, type: [8, 3, 2, 3] },
          data: [
            {
              yAxis: 1,
              label: { formatter: baseLevelLabel, position: 'insideEndTop' },
            },
          ],
        },
      },
    ],
  };
}
