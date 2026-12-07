import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption, baseTooltipOption } from '@/components/charts/baseChartOption';
import { wrappedLegend } from '@/components/charts/wrappedLegend';
import { formatSignedSquareKm, mangroveNetChange, signedLoss } from '@/lib/mangroves';
import { buildYearAxis } from '@/lib/yearAxis';
import type { MangroveEntity } from '@eco-metrics/shared';

/** Series names in palette order: gain first, loss second. */
export const MANGROVE_GAIN_LABEL = 'Gain';
export const MANGROVE_LOSS_LABEL = 'Loss';

const STACK = 'change';
const NO_SPLIT = 'No gain and loss split';
const AXIS_LEGEND_GAP = 17;
const LEGEND = wrappedLegend([MANGROVE_GAIN_LABEL, MANGROVE_LOSS_LABEL], (height) => ({
  grid: { bottom: height + AXIS_LEGEND_GAP },
}));

interface AxisTooltipParam {
  axisValueLabel: string;
  dataIndex: number;
}

/**
 * Diverging yearly bars of the mangrove gain (above zero) and loss (below zero) of one entity in
 * square kilometres, on one value axis that crosses zero. Pure and color-free: the two series are
 * always present, gain first, so each keeps its palette slot. A year whose gain and loss the
 * source could not split is a gap in both series; the tooltip then says so and still prints the
 * net change, which comes from the extent differences, never from gain minus loss. Signs are
 * printed (the real minus sign for losses), so polarity never depends on color.
 */
export function buildMangroveChangeOption(
  entity: Pick<MangroveEntity, 'name' | 'extent' | 'gain' | 'loss'>,
  range: { startYear: number; endYear: number },
): EChartsCoreOption {
  const base = baseChartOption();
  const { legend, reserved, media } = LEGEND;
  const net = mangroveNetChange(entity.extent);
  const axisFormatter = new Intl.NumberFormat('en-US', {
    signDisplay: 'exceptZero',
    maximumFractionDigits: 0,
  });

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `${entity.name}: yearly mangrove gain and loss in square kilometres, ` +
          `${range.startYear} to ${range.endYear}, gain above zero and loss below. ` +
          'Years the source could not split are left blank. The data table below lists every year.',
      },
    },
    grid: { ...(base.grid as object), ...reserved.grid },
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
        const gain = entity.gain[index];
        const loss = entity.loss[index];
        const change = net[index];
        const split =
          gain === null || gain === undefined || loss === null || loss === undefined
            ? [NO_SPLIT]
            : [
                `${MANGROVE_GAIN_LABEL}: <strong>${formatSignedSquareKm(gain)}\u00a0km²</strong>`,
                `${MANGROVE_LOSS_LABEL}: <strong>${formatSignedSquareKm(loss === 0 ? 0 : -loss)}\u00a0km²</strong>`,
              ];
        const netText =
          change === null || change === undefined
            ? 'No data'
            : `${formatSignedSquareKm(change)}\u00a0km²`;
        return [params[0].axisValueLabel, ...split, `Net change: <strong>${netText}</strong>`].join(
          '<br/>',
        );
      },
    },
    xAxis: { ...buildYearAxis(range, 5), boundaryGap: true },
    yAxis: {
      type: 'value',
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number): string => axisFormatter.format(value).replace('-', '−'),
      },
    },
    series: [
      { name: MANGROVE_GAIN_LABEL, values: entity.gain },
      { name: MANGROVE_LOSS_LABEL, values: signedLoss(entity.loss) },
    ].map(({ name, values }) => ({
      type: 'bar',
      name,
      stack: STACK,
      emphasis: { disabled: true },
      data: values,
    })),
  };
}
