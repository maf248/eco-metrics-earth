import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption, baseTooltipOption } from '@/components/charts/baseChartOption';
import { wrappedLegend } from '@/components/charts/wrappedLegend';
import {
  AFFORESTATION_LABEL,
  buildCountryPeriodRows,
  DEFORESTATION_LABEL,
  EXPANSION_UNIT_LABELS,
  periodExpansionUnit,
  type ExpansionUnit,
  formatExpansionValue,
  NATURAL_EXPANSION_LABEL,
  scaleExpansion,
  UNSPLIT_EXPANSION_LABEL,
  type CountryPeriodRow,
} from '@/lib/forestExpansion';
import type { ForestExpansionEntity, ForestExpansionPeriod } from '@eco-metrics/shared';

const STACK = 'expansion';
const NOT_REPORTED = 'Not reported';
const AXIS_LEGEND_GAP = 17;
/** Series in palette order: the three expansion parts, then the deforestation line. */
const SERIES_NAMES = [
  AFFORESTATION_LABEL,
  NATURAL_EXPANSION_LABEL,
  UNSPLIT_EXPANSION_LABEL,
  DEFORESTATION_LABEL,
];
const reserveLegend = (height: number) => ({ grid: { bottom: height + AXIS_LEGEND_GAP } });
const LEGEND_WITH_UNSPLIT = wrappedLegend(SERIES_NAMES, reserveLegend);
const LEGEND_NAMES_WITHOUT_UNSPLIT = SERIES_NAMES.filter(
  (name) => name !== UNSPLIT_EXPANSION_LABEL,
);
const LEGEND_WITHOUT_UNSPLIT = wrappedLegend(LEGEND_NAMES_WITHOUT_UNSPLIT, reserveLegend);

interface AxisTooltipParam {
  axisValueLabel: string;
  dataIndex: number;
}

/** The segments of a period's column: the split when it is consistent, else the whole expansion. */
function segmentsOf(row: CountryPeriodRow): [number | null, number | null, number | null] {
  if (row.expansion === null) {
    return [null, null, null];
  }
  if (row.natural !== null && row.afforestation !== null) {
    return [row.afforestation, row.natural, null];
  }
  return [null, null, row.expansion];
}

/**
 * Stacked columns, one per reporting period, of one country's afforestation and natural
 * expansion (or the unsplit expansion), with its deforestation as a line with markers on the same
 * axis and unit. Pure and color-free: the four series are always present in this order, so each
 * keeps its palette slot; a period without a value is a gap, never zero, and a reported zero is
 * zero. The axis starts at zero. `unit` defaults to the one the country calls for; the caller
 * passes the same one to the title. The unsplit series stays (it keeps its palette slot) but is
 * left out of the legend when no period uses it.
 */
export function buildForestExpansionPeriodOption(
  entity: Pick<ForestExpansionEntity, 'name' | 'expansion' | 'afforestation' | 'deforestation'>,
  periods: readonly ForestExpansionPeriod[],
  unit: ExpansionUnit = periodExpansionUnit(entity),
): EChartsCoreOption {
  const base = baseChartOption();
  const rows = buildCountryPeriodRows(entity, periods);
  const segments = rows.map(segmentsOf);
  const hasUnsplit = segments.some((item) => item[2] !== null);
  const { legend, reserved, media } = hasUnsplit ? LEGEND_WITH_UNSPLIT : LEGEND_WITHOUT_UNSPLIT;
  const columns = [0, 1, 2].map((slot) =>
    scaleExpansion(
      segments.map((item) => item[slot]),
      unit,
    ),
  );
  const unitLabel = EXPANSION_UNIT_LABELS[unit];
  const part = (hectares: number | null): string =>
    hectares === null ? NOT_REPORTED : formatExpansionValue(hectares, unit);

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `${entity.name}: forest expansion, split into afforestation and natural expansion, ` +
          `and deforestation in ${unitLabel} for the ${periods.length} reporting periods ` +
          `${periods[0]?.id ?? ''} to ${periods[periods.length - 1]?.id ?? ''}. ` +
          'The data table below lists every period.',
      },
    },
    grid: { ...(base.grid as object), ...reserved.grid },
    legend: hasUnsplit ? legend : { ...legend, data: LEGEND_NAMES_WITHOUT_UNSPLIT },
    media,
    tooltip: {
      ...baseTooltipOption(),
      axisPointer: { type: 'shadow' },
      formatter: (params: AxisTooltipParam[]): string => {
        const row = rows[params[0]?.dataIndex ?? -1];
        if (!row) {
          return '';
        }
        return [
          `${params[0].axisValueLabel} (${unitLabel})`,
          `Expansion: <strong>${part(row.expansion)}</strong>`,
          `${AFFORESTATION_LABEL}: ${part(row.afforestation)}`,
          `${NATURAL_EXPANSION_LABEL}: ${part(row.natural)}`,
          `${DEFORESTATION_LABEL}: <strong>${part(row.deforestation)}</strong>`,
        ].join('<br/>');
      },
    },
    xAxis: {
      type: 'category',
      data: periods.map(({ id }) => id),
      boundaryGap: true,
      axisLabel: { hideOverlap: false, interval: 0 },
    },
    yAxis: {
      type: 'value',
      min: 0,
      axisLabel: {
        hideOverlap: true,
        formatter: (value: number): string =>
          formatExpansionValue(value * (unit === 'million' ? 1_000_000 : 1_000), unit),
      },
    },
    series: [
      ...SERIES_NAMES.slice(0, 3).map((name, slot) => ({
        type: 'bar',
        name,
        stack: STACK,
        emphasis: { disabled: true },
        data: columns[slot],
      })),
      {
        type: 'line',
        name: DEFORESTATION_LABEL,
        symbol: 'circle',
        symbolSize: 8,
        connectNulls: false,
        lineStyle: { width: 2 },
        data: scaleExpansion(entity.deforestation, unit),
      },
    ],
  };
}
