import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption } from '@/components/charts/baseChartOption';
import { wrappedLegend } from '@/components/charts/wrappedLegend';
import { escapeHtml } from '@/lib/escapeHtml';
import {
  AFFORESTATION_LABEL,
  EXPANSION_UNIT_LABELS,
  rankingExpansionUnit,
  type ExpansionUnit,
  formatExpansionValue,
  NATURAL_EXPANSION_LABEL,
  scaleExpansion,
  UNSPLIT_EXPANSION_LABEL,
  type ExpansionRow,
} from '@/lib/forestExpansion';
import type { ForestExpansionPeriod } from '@eco-metrics/shared';

const STACK = 'expansion';
const NOT_REPORTED = 'Not reported';
const BAR_ROW_HEIGHT = 30;
const BAR_GRID_TOP = 8;
const AXIS_LABELS_HEIGHT = 24;
const AXIS_LEGEND_GAP = 17;
const SERIES_NAMES = [AFFORESTATION_LABEL, NATURAL_EXPANSION_LABEL, UNSPLIT_EXPANSION_LABEL];
const reserveLegend = (height: number) => ({ grid: { bottom: height + AXIS_LEGEND_GAP } });
const LEGEND_WITH_UNSPLIT = wrappedLegend(SERIES_NAMES, reserveLegend);
const LEGEND_WITHOUT_UNSPLIT = wrappedLegend(SERIES_NAMES.slice(0, 2), reserveLegend);

/** Height in px of the chart box (and its placeholder) for `rows` countries, legend excluded. */
export function forestExpansionBarsHeight(rows: number): number {
  return BAR_GRID_TOP + rows * BAR_ROW_HEIGHT + AXIS_LABELS_HEIGHT;
}

interface TooltipParam {
  dataIndex: number;
}

/**
 * The segments of one bar: afforestation and natural expansion when the split is consistent,
 * otherwise (the split was not reported, or the natural part would be negative) one segment with
 * the whole expansion.
 */
function segmentsOf(row: ExpansionRow): [number | null, number | null, number | null] {
  if (row.natural !== null && row.afforestation !== null) {
    return [row.afforestation, row.natural, null];
  }
  return [null, null, row.expansion];
}

/**
 * Stacked horizontal bars of the countries with the largest forest expansion in a period, largest
 * first, from zero: afforestation and natural expansion, or one "Expansion (split not reported)"
 * segment. A reported zero draws no length and reads "0" in the tooltip. Pure and color-free: the
 * three series are always present in this order, so each keeps its palette slot. The tooltip
 * names every part, the total and the period. `unit` defaults to the one the rows call for; the
 * caller passes the same one to the title. The unsplit series stays (it keeps its palette slot)
 * but is left out of the legend when no bar uses it.
 */
export function buildForestExpansionRankingOption(
  rows: readonly ExpansionRow[],
  period: Pick<ForestExpansionPeriod, 'id'>,
  unit: ExpansionUnit = rankingExpansionUnit(rows),
): EChartsCoreOption {
  const base = baseChartOption();
  const segments = rows.map(segmentsOf);
  const hasUnsplit = segments.some((item) => item[2] !== null);
  const { legend, reserved, media } = hasUnsplit ? LEGEND_WITH_UNSPLIT : LEGEND_WITHOUT_UNSPLIT;
  const columns = [0, 1, 2].map((slot) =>
    scaleExpansion(
      segments.map((item) => item[slot]),
      unit,
    ),
  );
  const part = (hectares: number | null): string =>
    hectares === null ? NOT_REPORTED : `${formatExpansionValue(hectares, unit)}`;
  const unitLabel = EXPANSION_UNIT_LABELS[unit];

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `Bars of the ${rows.length} countries with the largest forest expansion in ${period.id}, ` +
          `in ${unitLabel}, the largest first, split into afforestation and natural expansion ` +
          'where the country reports the split. The data table below lists every country.',
      },
    },
    grid: {
      containLabel: true,
      left: 8,
      right: 24,
      top: BAR_GRID_TOP,
      ...reserved.grid,
    },
    legend: hasUnsplit ? legend : { ...legend, data: SERIES_NAMES.slice(0, 2) },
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
          `<strong>${escapeHtml(row.name)}</strong>, ${period.id}`,
          `Expansion: <strong>${part(row.expansion)}</strong> ${unitLabel}`,
          `${AFFORESTATION_LABEL}: ${part(row.afforestation)}`,
          `${NATURAL_EXPANSION_LABEL}: ${part(row.natural)}`,
        ].join('<br/>');
      },
    },
    xAxis: {
      type: 'value',
      min: 0,
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number): string =>
          formatExpansionValue(value * (unit === 'million' ? 1_000_000 : 1_000), unit),
      },
    },
    yAxis: {
      type: 'category',
      inverse: true,
      data: rows.map(({ name }) => name),
      axisLabel: { hideOverlap: false, width: 110, overflow: 'break' },
    },
    series: SERIES_NAMES.map((name, slot) => ({
      type: 'bar',
      name,
      stack: STACK,
      emphasis: { disabled: true },
      data: columns[slot],
    })),
  };
}
