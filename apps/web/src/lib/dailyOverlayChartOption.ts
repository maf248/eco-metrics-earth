import type { EChartsCoreOption } from 'echarts/core';

import { baseChartOption, baseTooltipOption } from '@/components/charts/baseChartOption';
import { wrappedLegend } from '@/components/charts/wrappedLegend';

const NO_DATA = 'No data';
/** Space between the plot and the legend, as in the other charts. */
const AXIS_LEGEND_GAP = 17;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 2024 is a leap year: slot `i` is its day `i + 1`, so 29 February is slot 59. */
const LEAP_YEAR = 2024;

/** Axis categories, one per calendar day of a leap year: `1 Jan` ... `31 Dec`. */
export const DAY_LABELS: readonly string[] = Array.from({ length: 366 }, (_, slot) => {
  const date = new Date(Date.UTC(LEAP_YEAR, 0, slot + 1));
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]}`;
});

/** Only the first day of a month gets a label and a tick. */
export const isMonthStart = (_index: number, label: string): boolean => label.startsWith('1 ');

/** Title of the climatology line, in the legend and the tooltip: `1981–2010 average`. */
export function climatologyLabel({
  baseline,
}: {
  baseline: { startYear: number; endYear: number };
}): string {
  return `${baseline.startYear}–${baseline.endYear} average`;
}

/** Year of an ISO date (`YYYY-MM-DD`). */
export function yearOfIsoDate(date: string): number {
  return Number(date.slice(0, 4));
}

/** The years drawn in a highlight color, and the names their legend and tooltip entries carry. */
export interface HighlightedYears {
  /** The year of the latest row. */
  current: { year: number; name: string };
  /** The year of the record day, or `undefined` when it is the current year (drawn once). */
  record?: { year: number; name: string };
}

/** The words a chart uses for its two highlighted years. */
export interface HighlightWords {
  /** For the latest year alone: `current year`. */
  current: string;
  /** For the record year alone: `record year`. */
  record: string;
  /** For the one line that is both: `current and record year`. */
  both: string;
}

/**
 * Names the two highlighted years. When the record falls in the latest year there is one line
 * and its name says it is both; otherwise two lines with different palette positions.
 */
export function nameHighlightedYears(
  endYear: number,
  recordDate: string,
  words: HighlightWords,
): HighlightedYears {
  const recordYear = yearOfIsoDate(recordDate);
  if (recordYear === endYear) {
    return { current: { year: endYear, name: `${endYear} (${words.both})` } };
  }
  return {
    current: { year: endYear, name: `${endYear} (${words.current})` },
    record: { year: recordYear, name: `${recordYear} (${words.record})` },
  };
}

interface AxisTooltipParam {
  dataIndex: number;
}

type DaySeries = (number | null)[];

export interface DailyOverlayInput {
  /** The chart's `aria.label.description` (the generated one would print `null` as "NaN"). */
  description: string;
  /** The highlighted years, in palette order, with their daily values. */
  highlighted: { name: string; values: DaySeries }[];
  /** The dashed reference curve. */
  average: { name: string; values: DaySeries };
  /** The earlier years, drawn muted. */
  context: { year: number; values: DaySeries }[];
  /** A value as the tooltip prints it, unit included. */
  formatValue: (value: number) => string;
  /** The value axis: data-following (`scale: true`) or from zero (`min: 0`). */
  valueAxis: Record<string, unknown>;
  /** Whether the muted lines bridge missing days. The highlighted lines never do. */
  bridgeContextGaps: boolean;
}

/**
 * Overlay of every year of a daily series on a calendar-day axis: earlier years muted and silent
 * (context, not hover targets), the highlighted years and the dashed average on top. Pure and
 * color-free: highlighted series take the first palette colors in the order given, the muted ones
 * only carry a flag the chart wrapper resolves from the theme. Missing days are `null` gaps,
 * never zeros.
 */
export function buildDailyOverlayOption({
  description,
  highlighted,
  average,
  context,
  formatValue,
  valueAxis,
  bridgeContextGaps,
}: DailyOverlayInput): EChartsCoreOption {
  const base = baseChartOption();
  const legendLabels = [...highlighted.map(({ name }) => name), average.name];
  const { legend, reserved, media } = wrappedLegend(legendLabels, (height) => ({
    grid: { bottom: height + AXIS_LEGEND_GAP },
  }));

  const text = (value: number | null | undefined): string =>
    value == null ? NO_DATA : formatValue(value);
  const tooltipRows = (slot: number): string[] => [
    ...highlighted.map(({ name, values }) => `${name}: ${text(values[slot])}`),
    `${average.name}: ${text(average.values[slot])}`,
  ];

  return {
    ...base,
    aria: { enabled: true, label: { description } },
    grid: { ...(base.grid as object), ...reserved.grid },
    legend: { ...legend, data: legendLabels },
    media,
    tooltip: {
      ...baseTooltipOption(),
      // The earlier years are context: the tooltip lists the highlighted ones and the average.
      formatter: (params: AxisTooltipParam | AxisTooltipParam[]): string => {
        const [{ dataIndex }] = Array.isArray(params) ? params : [params];
        return [DAY_LABELS[dataIndex], ...tooltipRows(dataIndex)].join('<br/>');
      },
    },
    xAxis: {
      type: 'category',
      data: DAY_LABELS,
      boundaryGap: false,
      axisTick: { alignWithLabel: true, interval: isMonthStart },
      axisLabel: {
        hideOverlap: true,
        interval: isMonthStart,
        formatter: (label: string): string => label.split(' ')[1],
      },
    },
    yAxis: { type: 'value', ...valueAxis, axisLabel: { hideOverlap: true } },
    series: [
      // Palette positions follow this order among the unflagged series; `z` sets what is on top.
      ...highlighted.map(({ name, values }) => ({
        type: 'line',
        name,
        data: values,
        z: 4,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 2 },
        emphasis: { focus: 'series' },
      })),
      {
        type: 'line',
        name: average.name,
        data: average.values,
        z: 3,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 2, type: 'dashed' },
        emphasis: { focus: 'series' },
      },
      ...context.map(({ year, values }) => ({
        type: 'line',
        name: String(year),
        data: values,
        z: 2,
        muted: true,
        silent: true,
        animation: false,
        showSymbol: false,
        connectNulls: bridgeContextGaps,
        lineStyle: { width: 1 },
        emphasis: { disabled: true },
        tooltip: { show: false },
      })),
    ],
  };
}
