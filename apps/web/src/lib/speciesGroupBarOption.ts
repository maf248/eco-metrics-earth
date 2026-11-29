import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption } from '@/components/charts/baseChartOption';
import { escapeHtml } from '@/lib/escapeHtml';
import { formatShare, formatWhole } from '@/lib/formatNumber';
import {
  formatPercentThreatened,
  groupLabel,
  measureValue,
  sortGroupRows,
  type GroupMeasure,
  type GroupRow,
} from '@/lib/redListFigures';

const BAR_ROW_HEIGHT = 36;
const BAR_GRID_TOP = 8;
const AXIS_LABELS_HEIGHT = 24;

/** Height in px of the chart box (and its placeholder) for `rows` groups. */
export function speciesGroupBarsHeight(rows: number): number {
  return BAR_GRID_TOP + rows * BAR_ROW_HEIGHT + AXIS_LABELS_HEIGHT;
}

interface BarItem {
  value: number | null;
  row: GroupRow;
}

/** Tooltip of a group: assessed, threatened and the share, with the coverage note when it applies. */
export function formatGroupTooltip(row: GroupRow, measure: GroupMeasure): string {
  const lines = [
    `<strong>${escapeHtml(groupLabel(row))}</strong>`,
    `Assessed species: ${formatWhole(row.assessed)}`,
    `Threatened species: ${formatWhole(row.threatened)}`,
    `Threatened share: ${formatPercentThreatened(row.percent)}`,
  ];
  if (measure === 'extinct') {
    lines.push(`Extinct species: ${formatWhole(row.extinct)}`);
  }
  if (row.asterisk) {
    lines.push('* Under 80% of described species assessed');
  }
  return lines.join('<br/>');
}

/**
 * Horizontal bars of the taxonomic groups, sorted by the selected measure, highest first. Bars
 * start at zero; one series, so no color is named (the chart theme gives the first palette
 * color). Groups with few species assessed carry an asterisk in the label and the tooltip.
 */
export function buildSpeciesGroupBarOption(
  rows: readonly GroupRow[],
  measure: GroupMeasure,
): EChartsCoreOption {
  const sorted = sortGroupRows(rows, measure);
  const base = baseChartOption();
  const percent = measure === 'percent';
  const description = percent
    ? 'Bars of the estimated share of threatened species in each of eight taxonomic groups, highest first. The table below lists every count.'
    : 'Bars of the number of extinct species in each of eight taxonomic groups, highest first. The table below lists every count.';

  const data: BarItem[] = sorted.map((row) => ({
    value: percent
      ? row.percent === null
        ? null
        : Math.round(row.percent * 10) / 10
      : measureValue(row, measure),
    row,
  }));

  return {
    ...base,
    aria: { enabled: true, label: { description } },
    legend: { show: false },
    grid: { containLabel: true, left: 8, right: 24, top: BAR_GRID_TOP, bottom: 8 },
    tooltip: {
      confine: true,
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: { dataIndex: number }[]): string => {
        const item = data[params[0]?.dataIndex ?? -1];
        return item ? formatGroupTooltip(item.row, measure) : '';
      },
    },
    xAxis: {
      type: 'value',
      min: 0,
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number): string =>
          percent ? `${formatShare(value).replace(/\.0$/, '')}%` : formatWhole(value),
      },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: sorted.map(groupLabel),
      axisLabel: { hideOverlap: false, width: 96, overflow: 'break' },
    },
    series: [
      {
        type: 'bar',
        name: percent ? 'Threatened share' : 'Extinct species',
        emphasis: { disabled: true },
        data,
      },
    ],
  };
}
