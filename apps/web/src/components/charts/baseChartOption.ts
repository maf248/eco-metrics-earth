import type { EChartsCoreOption } from 'echarts/core';

/** Mobile-safe axis tooltip every chart starts from; options extend it with their formatter. */
export function baseTooltipOption(): { confine: boolean; trigger: 'axis' } {
  return { confine: true, trigger: 'axis' };
}

/**
 * Defaults every chart option starts from: mobile-safe tooltip and labels, a
 * legend that wraps onto rows (never scrolls) for the multi-series case, and
 * ECharts' generated `aria` description. Colors are never named here: they
 * come from the chart theme.
 */
export function baseChartOption(): EChartsCoreOption {
  return {
    aria: { enabled: true },
    grid: { containLabel: true, left: 8, right: 16, top: 16, bottom: 8 },
    tooltip: baseTooltipOption(),
    legend: { type: 'plain' },
    xAxis: { axisLabel: { hideOverlap: true } },
    yAxis: { axisLabel: { hideOverlap: true } },
  };
}

/** Grid top that leaves room for a y axis unit name drawn above the plot (see `yAxisUnitName`). */
export const UNIT_NAME_GRID_TOP = 30;

/**
 * Unit name over the top of a y axis, left-aligned on the axis so it never runs out of the chart
 * and sitting 10 px above the plot. The chart's `grid.top` must be at least `UNIT_NAME_GRID_TOP`,
 * or the name is cut off by the top edge.
 */
export function yAxisUnitName(unit: string): {
  name: string;
  nameLocation: 'end';
  nameGap: number;
  nameTextStyle: { align: 'left' };
} {
  return { name: unit, nameLocation: 'end', nameGap: 10, nameTextStyle: { align: 'left' } };
}
