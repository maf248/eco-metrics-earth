import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption } from '@/components/charts/baseChartOption';
import { wrappedLegend } from '@/components/charts/wrappedLegend';
import { escapeHtml } from '@/lib/escapeHtml';
import { MINUS_SIGN } from '@/lib/formatNumber';
import { formatSignedMegahectares, largestTreeCoverChanges } from '@/lib/treeCoverChange';
import type { TreeCoverChangeCountry } from '@eco-metrics/shared';

/** Series names in palette order: gain first, loss second. */
export const TREE_COVER_GAIN_LABEL = 'Net gain';
export const TREE_COVER_LOSS_LABEL = 'Net loss';

const STACK = 'net';
const MILLION = 1_000_000;
const BAR_ROW_HEIGHT = 26;
const BAR_GRID_TOP = 8;
const AXIS_LABELS_HEIGHT = 24;
const AXIS_LEGEND_GAP = 17;
/** Share of the data range kept free on each side of the axis, so the bar labels are not clipped. */
const LABEL_ROOM = '18%';
const LEGEND = wrappedLegend([TREE_COVER_GAIN_LABEL, TREE_COVER_LOSS_LABEL], (height) => ({
  grid: { bottom: height + AXIS_LEGEND_GAP },
}));

/** Height in px of the chart box (and its placeholder) for `rows` countries, legend excluded. */
export function treeCoverChangeBarsHeight(rows: number): number {
  return BAR_GRID_TOP + rows * BAR_ROW_HEIGHT + AXIS_LABELS_HEIGHT;
}

interface TooltipParam {
  dataIndex: number;
}

/**
 * Diverging horizontal bars of the net tree cover change from 2000 to 2020 of the countries with
 * the largest gains (above) and the largest losses (below), in million hectares on one axis that
 * crosses zero. Pure and color-free: the gain and loss series are always present, gain first, so
 * each keeps its palette slot. Signs are printed in the axis, the bar labels and the tooltip (the
 * real minus sign), so polarity never depends on color. Every bar carries its signed net value at
 * its outer end, and the tooltip prints the net, gain and loss in million hectares, one unit.
 */
export function buildTreeCoverChangeOption(
  countries: readonly TreeCoverChangeCountry[],
  range: { startYear: number; endYear: number },
): EChartsCoreOption {
  const base = baseChartOption();
  const { legend, reserved, media } = LEGEND;
  const rows = largestTreeCoverChanges(countries);
  const axisFormatter = new Intl.NumberFormat('en-US', {
    signDisplay: 'exceptZero',
    maximumFractionDigits: 1,
  });

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `Bars of the net tree cover change from ${range.startYear} to ${range.endYear} of the ` +
          `${rows.length} countries with the largest gains and losses, in million hectares, ` +
          'gains to the right of zero and losses to the left. The data table below lists every country.',
      },
    },
    grid: {
      containLabel: true,
      left: 8,
      right: 24,
      top: BAR_GRID_TOP,
      ...reserved.grid,
    },
    legend,
    media,
    tooltip: {
      confine: true,
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: TooltipParam[]): string => {
        const row = rows[params[0]?.dataIndex ?? -1];
        if (!row) {
          return '';
        }
        return [
          `<strong>${escapeHtml(row.name)}</strong>`,
          `Net change: <strong>${formatSignedMegahectares(row.net)}\u00a0Mha</strong>`,
          `Gain ${formatSignedMegahectares(row.gain)}\u00a0Mha, loss ${formatSignedMegahectares(-row.loss)}\u00a0Mha`,
        ].join('<br/>');
      },
    },
    xAxis: {
      type: 'value',
      boundaryGap: [LABEL_ROOM, LABEL_ROOM],
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number): string => axisFormatter.format(value).replace('-', MINUS_SIGN),
      },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: rows.map(({ name }) => name),
      // Names sit at the left edge, away from the bars that cross zero.
      axisLabel: { hideOverlap: false, width: 110, overflow: 'break' },
      axisTick: { show: false },
      axisLine: { show: false },
      position: 'left',
    },
    series: [
      { name: TREE_COVER_GAIN_LABEL, pick: (net: number) => net > 0 },
      { name: TREE_COVER_LOSS_LABEL, pick: (net: number) => net < 0 },
    ].map(({ name, pick }, index) => ({
      type: 'bar',
      name,
      stack: STACK,
      emphasis: { disabled: true },
      // The signed net value at the outer end of the bar (gains right, losses left), in the
      // chart theme's text color, so small bars read without the tooltip.
      label: {
        show: true,
        position: index === 0 ? 'right' : 'left',
        // The bar's own color and no outline: ECharts' default label (dark fill, white outline)
        // is unreadable on the dark theme.
        color: 'inherit',
        textBorderWidth: 0,
        formatter: ({ dataIndex }: TooltipParam): string =>
          rows[dataIndex] ? formatSignedMegahectares(rows[dataIndex].net) : '',
      },
      data: rows.map(({ net }) => (pick(net) ? net / MILLION : null)),
    })),
  };
}
