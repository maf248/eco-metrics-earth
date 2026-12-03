import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption } from '@/components/charts/baseChartOption';
import { escapeHtml } from '@/lib/escapeHtml';
import { formatWhole } from '@/lib/formatNumber';
import { formatMetres } from '@/lib/glacierMeltingKeyFigures';
import {
  formatRegionTotal,
  REGION_MEASURE_LABELS,
  sortRegionRows,
  type RegionMeasure,
  type RegionRow,
} from '@/lib/glacierRegions';

const BAR_ROW_HEIGHT = 30;
const BAR_GRID_TOP = 8;
const AXIS_LABELS_HEIGHT = 24;

/** Height in px of the chart box (and its placeholder) for `rows` regions. */
export function glacierRegionsBarsHeight(rows: number): number {
  return BAR_GRID_TOP + rows * BAR_ROW_HEIGHT + AXIS_LABELS_HEIGHT;
}

interface TooltipParam {
  dataIndex: number;
}

/**
 * Horizontal bars of the regions, the largest loss first. A bar's length is the ice lost (the
 * loss is negative in the data, the length is positive: "ice lost"), from a zero baseline, in one
 * palette color; the tooltip prints the signed total with the real minus sign. Pure and
 * color-free.
 */
export function buildGlacierRegionsOption(
  rows: readonly RegionRow[],
  measure: RegionMeasure,
  period: { startYear: number; endYear: number },
): EChartsCoreOption {
  const sorted = sortRegionRows(rows, { key: measure, order: 'ascending' });
  const { name, unit } = REGION_MEASURE_LABELS[measure];
  const base = baseChartOption();
  const lost = (row: RegionRow): number => -row[measure];

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `Bars of the ice lost by each of the ${rows.length} glacier regions from ${period.startYear} ` +
          `to ${period.endYear}, measured as ${name.toLowerCase()} in ${unit}, the largest loss first. ` +
          'The data table below lists every region.',
      },
    },
    legend: { show: false },
    grid: { containLabel: true, left: 8, right: 24, top: BAR_GRID_TOP, bottom: 8 },
    tooltip: {
      confine: true,
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: TooltipParam[]): string => {
        const row = sorted[params[0]?.dataIndex ?? -1];
        return row
          ? [
              `<strong>${escapeHtml(row.name)}</strong>`,
              `Thickness: ${formatRegionTotal(row.mwe, 'mwe')} m w.e.`,
              `Mass: ${formatRegionTotal(row.gt, 'gt')} Gt`,
            ].join('<br/>')
          : '';
      },
    },
    xAxis: {
      type: 'value',
      min: 0,
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number): string =>
          measure === 'mwe' ? formatMetres(value, 0) : formatWhole(value),
      },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: sorted.map((row) => row.name),
      axisLabel: { hideOverlap: false, width: 120, overflow: 'break' },
    },
    series: [
      {
        type: 'bar',
        name: `Ice lost (${unit})`,
        emphasis: { disabled: true },
        data: sorted.map(lost),
      },
    ],
  };
}
