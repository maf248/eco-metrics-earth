import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption } from '@/components/charts/baseChartOption';
import { escapeHtml } from '@/lib/escapeHtml';
import { formatShare } from '@/lib/formatNumber';
import type { Pm25Source, Pm25SourcesData, Pm25SourcesEntity } from '@eco-metrics/shared';

/** Heading of the sources section. */
export const PM25_SOURCES_TITLE = 'Where does it come from?';

const BAR_ROW_HEIGHT = 36;
const BAR_GRID_TOP = 8;
const AXIS_LABELS_HEIGHT = 24;

/** Height in px of the chart box (and its placeholder) for `rows` sources. */
export function sourcesBarsHeight(rows: number): number {
  return BAR_GRID_TOP + rows * BAR_ROW_HEIGHT + AXIS_LABELS_HEIGHT;
}

export interface SourceRow extends Pm25Source {
  share: number;
}

/** The sources of a place, largest first; what is not explained is always last. */
export function sortedSources(
  { shares }: Pick<Pm25SourcesEntity, 'shares'>,
  { sources }: Pick<Pm25SourcesData, 'sources'>,
): SourceRow[] {
  return sources
    .map((source) => ({ ...source, share: shares[source.id] }))
    .sort((a, b) => Number(a.id === 'other') - Number(b.id === 'other') || b.share - a.share);
}

/** Horizontal bars of the sources, from zero, in the given order. Pure and color-free. */
export function buildPm25SourcesOption(
  rows: readonly SourceRow[],
  placeName: string,
  year: number,
): EChartsCoreOption {
  return {
    ...baseChartOption(),
    aria: {
      enabled: true,
      label: {
        description: `${placeName}: share of fine particles (PM2.5) by source in ${year}, largest first. The data table below lists every share.`,
      },
    },
    legend: { show: false },
    grid: { containLabel: true, left: 8, right: 24, top: BAR_GRID_TOP, bottom: 8 },
    tooltip: {
      confine: true,
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: { dataIndex: number }[]): string => {
        const row = rows[params[0]?.dataIndex ?? -1];
        return row ? `<strong>${escapeHtml(row.name)}</strong><br/>${formatShare(row.share)}%` : '';
      },
    },
    xAxis: {
      type: 'value',
      min: 0,
      axisLabel: { hideOverlap: true, formatter: (value: number): string => `${value}%` },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: rows.map(({ name }) => name),
      axisLabel: { hideOverlap: false, width: 96, overflow: 'break' },
    },
    series: [
      {
        type: 'bar',
        name: 'Share of PM2.5',
        emphasis: { disabled: true },
        data: rows.map(({ share }) => share),
      },
    ],
  };
}
