import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption, baseTooltipOption } from '@/components/charts/baseChartOption';
import { wrappedLegend } from '@/components/charts/wrappedLegend';
import { formatOneDecimal } from '@/lib/formatNumber';
import {
  fateSharesAt,
  PLASTIC_FATE_LABELS,
  wasteTotalAt,
  wholePercentsAt,
} from '@/lib/plasticWaste';
import { buildYearAxis } from '@/lib/yearAxis';
import { PLASTIC_FATE_IDS } from '@eco-metrics/shared';
import type { PlasticWasteData, PlasticWasteRegion } from '@eco-metrics/shared';

const STACK = 'fates';
const AXIS_LEGEND_GAP = 17;
/** Room right of the plot for the percents beside the last bar ("100%" is the widest text). */
const LAST_BAR_LABEL_ROOM = 40;
const FATE_NAMES = PLASTIC_FATE_IDS.map((fate) => PLASTIC_FATE_LABELS[fate]);
const LEGEND = wrappedLegend(FATE_NAMES, (height) => ({
  grid: { bottom: height + AXIS_LEGEND_GAP },
}));

interface AxisTooltipParam {
  axisValueLabel: string;
  dataIndex: number;
}

/**
 * 100% stacked bars of the four fates, one bar per year, bottom to top: recycled, incinerated,
 * landfilled, mismanaged or littered. The last bar carries a whole percent beside each segment, on the page background (inside a 14 px bar it
 * overflows and loses contrast in the dark theme), so
 * nothing relies on color alone; the tooltip prints each fate in Mt and in percent. Pure and
 * color-free: all four series are always present, so each keeps its palette slot.
 */
export function buildPlasticWasteOption(
  region: PlasticWasteRegion,
  range: Pick<PlasticWasteData, 'startYear' | 'endYear'>,
): EChartsCoreOption {
  const base = baseChartOption();
  const { legend, reserved, media } = LEGEND;
  const last = range.endYear - range.startYear;
  const lastPercents = wholePercentsAt(region, last);

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `${region.name}: share of the plastic waste that is recycled, incinerated, landfilled ` +
          `or mismanaged or littered, per year from ${range.startYear} to ${range.endYear}. ` +
          'The data table below lists every year.',
      },
    },
    grid: { ...(base.grid as object), ...reserved.grid, right: LAST_BAR_LABEL_ROOM },
    legend,
    media,
    tooltip: {
      ...baseTooltipOption(),
      axisPointer: { type: 'shadow' },
      formatter: (params: AxisTooltipParam[]): string => {
        const index = params[0]?.dataIndex;
        if (index === undefined) {
          return '';
        }
        const shares = fateSharesAt(region, index);
        const rows = PLASTIC_FATE_IDS.map(
          (fate) =>
            `${PLASTIC_FATE_LABELS[fate]}: <strong>${formatOneDecimal(region[fate][index])}\u00a0Mt (${formatOneDecimal(shares[fate])}%)</strong>`,
        );
        const total = `Total: <strong>${formatOneDecimal(wasteTotalAt(region, index))}\u00a0Mt</strong>`;
        return [params[0].axisValueLabel, ...rows, total].join('<br/>');
      },
    },
    xAxis: {
      ...buildYearAxis(range, 5),
      boundaryGap: true,
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: 100,
      axisLabel: { hideOverlap: true, formatter: (value: number): string => `${value}%` },
    },
    series: PLASTIC_FATE_IDS.map((fate) => ({
      type: 'bar',
      name: PLASTIC_FATE_LABELS[fate],
      stack: STACK,
      emphasis: { disabled: true },
      data: region[fate].map((_, index) => {
        const share = fateSharesAt(region, index)[fate];
        // Only the last bar is labelled, in the whole percent that adds up to 100.
        return index === last
          ? {
              value: share,
              label: {
                show: true,
                position: 'right',
                distance: 4,
                formatter: `${lastPercents[fate]}%`,
                fontSize: 11,
              },
            }
          : share;
      }),
    })),
  };
}
