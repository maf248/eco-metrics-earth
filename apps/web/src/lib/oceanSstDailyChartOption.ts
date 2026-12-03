import type { EChartsCoreOption } from 'echarts/core';

import {
  buildDailyOverlayOption,
  climatologyLabel,
  DAY_LABELS,
  isMonthStart,
  nameHighlightedYears,
  type HighlightedYears,
} from '@/lib/dailyOverlayChartOption';
import { formatTemperature } from '@/lib/oceanHealthKeyFigures';
import type { OceanSstDailyData } from '@eco-metrics/shared';

export { climatologyLabel, DAY_LABELS, isMonthStart };
export type { HighlightedYears };

/**
 * Names the two highlighted years. When the record falls in the current year there is one line
 * and its name says it is both; otherwise two lines with different palette positions.
 */
export function highlightedYears(
  data: Pick<OceanSstDailyData, 'endYear' | 'record'>,
): HighlightedYears {
  return nameHighlightedYears(data.endYear, data.record.date, {
    current: 'current year',
    record: 'record year',
    both: 'current and record year',
  });
}

/**
 * Overlay of every year of the daily series on a calendar-day axis (see `buildDailyOverlayOption`):
 * the current and record years are highlighted and the climatology is a dashed reference curve.
 * The value axis follows the data: degrees Celsius around 20, where a zero baseline would flatten
 * every year onto one line.
 */
export function buildOceanSstDailyOption(data: OceanSstDailyData): EChartsCoreOption {
  const { unit, coverage, years, climatology, startYear, endYear } = data;
  const highlight = highlightedYears(data);
  const climatologyName = climatologyLabel(data);
  const valuesOf = (year: number): (number | null)[] =>
    years.find((entry) => entry.year === year)?.values ?? [];
  const highlighted = [highlight.current, ...(highlight.record ? [highlight.record] : [])];
  const highlightedSet = new Set(highlighted.map(({ year }) => year));

  return buildDailyOverlayOption({
    description:
      `Daily average sea surface temperature of the ocean between ${coverage}, ` +
      `one line per year from ${startYear} to ${endYear}, with the ` +
      `${climatologyName} as a dashed line. ${highlighted.map(({ name }) => name).join(' and ')} ` +
      'are highlighted. The data table below lists the most recent days.',
    highlighted: highlighted.map(({ year, name }) => ({ name, values: valuesOf(year) })),
    average: { name: climatologyName, values: climatology },
    context: years.filter(({ year }) => !highlightedSet.has(year)),
    formatValue: (value) => `${formatTemperature(value)} ${unit}`,
    valueAxis: { scale: true },
    bridgeContextGaps: false,
  });
}
