import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption } from '@/components/charts/baseChartOption';
import { escapeHtml } from '@/lib/escapeHtml';
import { formatOneDecimal, formatWhole } from '@/lib/formatNumber';
import type { PlasticsUseData } from '@eco-metrics/shared';

const BAR_ROW_HEIGHT = 30;
const BAR_GRID_TOP = 8;
const AXIS_LABELS_HEIGHT = 24;

/** Height in px of the chart box (and its placeholder) for `rows` applications. */
export function plasticApplicationsBarsHeight(rows: number): number {
  return BAR_GRID_TOP + rows * BAR_ROW_HEIGHT + AXIS_LABELS_HEIGHT;
}

/**
 * Short names for the axis, one line each at 360 px. The full OECD names stay in the tooltip, the
 * aria description and the data table. An application without an entry falls back to its name.
 */
export const PLASTIC_APPLICATION_AXIS_LABELS: Readonly<Record<string, string>> = {
  'building-construction': 'Building & construction',
  transportation: 'Transport (excl. tyres)',
  'consumer-institutional': 'Consumer products',
  'electrical-electronics': 'Electrical & electronics',
  'personal-care': 'Personal care',
};

export interface ApplicationRow {
  id: string;
  name: string;
  /** Mt in the last year. */
  value: number;
  /** Percent (0 to 100) of the world use of that year. */
  share: number;
}

/** The applications of the last year, largest first, with their share of the world use. */
export function buildApplicationRows(
  data: Pick<PlasticsUseData, 'applications' | 'world'>,
): ApplicationRow[] {
  const last = data.world.use.length - 1;
  const total = data.world.use[last];
  return data.applications
    .map(({ id, name, values }) => ({
      id,
      name,
      value: values[last],
      share: total > 0 ? (values[last] / total) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);
}

interface TooltipParam {
  dataIndex: number;
}

/**
 * Horizontal bars of the applications of the last year, largest first, from a zero baseline, in
 * one palette color. The tooltip prints the amount and its share. Pure and color-free.
 */
export function buildApplicationsOption(
  rows: readonly ApplicationRow[],
  period: { endYear: number; unit: string },
): EChartsCoreOption {
  const base = baseChartOption();

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `Bars of the world plastics use in ${period.endYear} by application, in millions of ` +
          `tonnes, the largest first: ${rows[0]?.name ?? ''} leads. The data table below lists every application.`,
      },
    },
    legend: { show: false },
    grid: { containLabel: true, left: 8, right: 24, top: BAR_GRID_TOP, bottom: 8 },
    tooltip: {
      confine: true,
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: TooltipParam[]): string => {
        const row = rows[params[0]?.dataIndex ?? -1];
        return row
          ? [
              `<strong>${escapeHtml(row.name)}</strong> · ${period.endYear}`,
              `${formatOneDecimal(row.value)}\u00a0${period.unit} (${formatOneDecimal(row.share)}%)`,
            ].join('<br/>')
          : '';
      },
    },
    xAxis: {
      type: 'value',
      min: 0,
      axisLabel: { hideOverlap: true, formatter: (value: number): string => formatWhole(value) },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: rows.map(({ id, name }) => PLASTIC_APPLICATION_AXIS_LABELS[id] ?? name),
      axisLabel: { hideOverlap: false, interval: 0 },
    },
    series: [
      {
        type: 'bar',
        name: `Plastics use in ${period.endYear} (${period.unit})`,
        emphasis: { disabled: true },
        data: rows.map(({ value }) => value),
      },
    ],
  };
}
