import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption, baseTooltipOption } from '@/components/charts/baseChartOption';
import { wrappedLegend } from '@/components/charts/wrappedLegend';
import { formatExtent, hemisphereOf, SEA_ICE_HEMISPHERE_LABELS } from '@/lib/seaIce';
import { buildYearAxis } from '@/lib/yearAxis';
import type { SeaIceData, SeaIceHemisphereId } from '@eco-metrics/shared';

const NO_DATA = 'No data';
const MINIMUM_NAME = 'Annual minimum';
const MAXIMUM_NAME = 'Annual maximum';
const AXIS_LEGEND_GAP = 17;

interface TooltipParam {
  dataIndex: number;
}

/**
 * The lowest and the highest daily extent of every complete year, two lines on a zero baseline
 * (two series, the first two palette colors). A year that is not complete is a gap. Pure and
 * color-free.
 */
export function buildSeaIceExtremesOption(
  data: SeaIceData,
  hemisphereId: SeaIceHemisphereId,
): EChartsCoreOption {
  const base = baseChartOption();
  const { annual } = hemisphereOf(data, hemisphereId);
  const { startYear, endYear, minimum, maximum } = annual;
  const labels = [MAXIMUM_NAME, MINIMUM_NAME];
  const { legend, reserved, media } = wrappedLegend(labels, (height) => ({
    grid: { bottom: height + AXIS_LEGEND_GAP },
  }));

  const text = (value: number | null): string =>
    value === null ? NO_DATA : `${formatExtent(value)} ${data.unit}`;

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `Line chart of the lowest and the highest daily ${SEA_ICE_HEMISPHERE_LABELS[hemisphereId]} ` +
          `sea ice extent of each complete year, ${startYear} to ${endYear}, in ${data.unit}. ` +
          'The data table below lists every year.',
      },
    },
    grid: { ...(base.grid as object), ...reserved.grid },
    legend: { ...legend, data: labels },
    media,
    tooltip: {
      ...baseTooltipOption(),
      formatter: (params: TooltipParam | TooltipParam[]): string => {
        const [{ dataIndex }] = Array.isArray(params) ? params : [params];
        return [
          String(startYear + dataIndex),
          `${MAXIMUM_NAME}: ${text(maximum[dataIndex])}`,
          `${MINIMUM_NAME}: ${text(minimum[dataIndex])}`,
        ].join('<br/>');
      },
    },
    xAxis: buildYearAxis({ startYear, endYear }),
    yAxis: {
      type: 'value',
      // An extent is a magnitude: the axis starts at zero.
      min: 0,
      axisLabel: { hideOverlap: true },
    },
    series: [
      {
        type: 'line',
        name: MAXIMUM_NAME,
        data: maximum,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 2 },
        emphasis: { focus: 'series' },
      },
      {
        type: 'line',
        name: MINIMUM_NAME,
        data: minimum,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 2 },
        emphasis: { focus: 'series' },
      },
    ],
  };
}
