import type { EChartsCoreOption } from 'echarts/core';

import {
  baseChartOption,
  baseTooltipOption,
  UNIT_NAME_GRID_TOP,
  yAxisUnitName,
} from '@/components/charts/baseChartOption';
import { wrappedLegend, type MediaEntry } from '@/components/charts/wrappedLegend';
import { escapeHtml } from '@/lib/escapeHtml';
import { formatCompact, formatOneDecimal } from '@/lib/formatNumber';
import { metricTitle, type PlasticOutlookMetric } from '@/lib/plasticOutlook';
import { buildYearAxis } from '@/lib/yearAxis';
import type { PlasticOutlookData } from '@eco-metrics/shared';

const AXIS_LEGEND_GAP = 17;
/** Room right of the plot for the end-of-line names, on charts wider than `END_LABEL_MIN_WIDTH`. */
const END_LABEL_ROOM = 100;
/** Below this chart width the end names are dropped: the legend and the tooltip name the lines. */
export const END_LABEL_MIN_WIDTH = 520;
const END_LABEL = { show: true, formatter: '{a}', distance: 6, fontSize: 11 };

interface AxisTooltipParam {
  axisValueLabel: string;
  marker: string;
  seriesName: string;
  value: unknown;
}

type LegendMedia = MediaEntry<EChartsCoreOption>[];

/**
 * The legend's queries, with the end names on the default (wide) entry and off in a last query
 * for narrow charts, which also gives the right room back to the plot.
 */
function buildMedia(
  media: readonly MediaEntry<{ grid: { bottom: number } }>[],
  lines: number,
): LegendMedia {
  const [first, ...rest] = media;
  const endLabels = (show: boolean) =>
    Array.from({ length: lines }, () => ({ endLabel: { show } }));
  return [
    {
      ...first,
      option: {
        ...first.option,
        grid: { ...first.option.grid, right: END_LABEL_ROOM },
        series: endLabels(true),
      },
    },
    ...rest,
    {
      query: { maxWidth: END_LABEL_MIN_WIDTH },
      option: { grid: { right: 16 }, series: endLabels(false) },
    },
  ];
}

/**
 * Three lines, one per scenario, from a zero baseline (magnitudes), each named at its end on a wide chart (on a
 * narrow one the lines are named by the legend and the tooltip, so the plot keeps its whole width), so color is never the only carrier. Every year is on the axis and only the
 * decades are labelled. Pure and color-free; the three scenarios are always present so each keeps
 * its palette slot.
 */
export function buildPlasticOutlookOption(
  data: Pick<PlasticOutlookData, 'startYear' | 'endYear' | 'unit' | 'scenarios'>,
  metric: PlasticOutlookMetric,
): EChartsCoreOption {
  const { legend, reserved, media } = wrappedLegend(
    data.scenarios.map(({ name }) => name),
    (height) => ({ grid: { bottom: height + AXIS_LEGEND_GAP } }),
  );
  const base = baseChartOption();

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `${metricTitle(metric)} in millions of tonnes in three scenarios, ${data.startYear} to ` +
          `${data.endYear}: ${data.scenarios.map(({ name }) => name).join(', ')}. ` +
          'The data table below lists every fifth year.',
      },
    },
    grid: {
      ...(base.grid as object),
      ...reserved.grid,
      top: UNIT_NAME_GRID_TOP,
      right: END_LABEL_ROOM,
    },
    legend,
    media: buildMedia(media, data.scenarios.length),
    tooltip: {
      ...baseTooltipOption(),
      formatter: (params: AxisTooltipParam[]): string =>
        [
          params[0]?.axisValueLabel ?? '',
          ...params.map(
            ({ marker, seriesName, value }) =>
              `${marker}${escapeHtml(seriesName)}: <strong>${formatOneDecimal(value as number)}\u00a0${data.unit}</strong>`,
          ),
        ].join('<br/>'),
    },
    xAxis: buildYearAxis(data),
    yAxis: {
      type: 'value',
      min: 0,
      ...yAxisUnitName(data.unit),
      axisLabel: { hideOverlap: true, formatter: (value: number): string => formatCompact(value) },
    },
    series: data.scenarios.map((scenario) => ({
      type: 'line',
      name: scenario.name,
      symbol: 'none',
      endLabel: END_LABEL,
      data: scenario[metric],
    })),
  };
}
