import type { EChartsCoreOption } from 'echarts/core';

import {
  baseChartOption,
  baseTooltipOption,
  UNIT_NAME_GRID_TOP,
  yAxisUnitName,
} from '@/components/charts/baseChartOption';
import { buildConfidenceBandSeries } from '@/components/charts/confidenceBand';
import { wrappedLegend } from '@/components/charts/wrappedLegend';
import { areaScale, formatHectares, scaleValues } from '@/lib/burnedArea';
import type { TextSegment } from '@/lib/textSegments';
import { WILDFIRE_WEEKS } from '@eco-metrics/shared';
import type { BurnedAreaToDateData, BurnedAreaToDateEntity } from '@eco-metrics/shared';

const NO_DATA = 'No data';
/** Space between the plot and the legend, as in the other charts. */
const AXIS_LEGEND_GAP = 17;
/** The range is context: visible in both themes, and lighter than the two lines over it. */
const RANGE_OPACITY = 0.9;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_PER_WEEK = 7;
/** Any common year: the week a month starts in is the same for the axis' purpose. */
const COMMON_YEAR = 2025;

/** The month that starts in each week of the year, by week index. */
const MONTH_BY_WEEK: ReadonlyMap<number, string> = new Map(
  MONTHS.map((month, index) => {
    const day = (Date.UTC(COMMON_YEAR, index, 1) - Date.UTC(COMMON_YEAR, 0, 1)) / 86_400_000;
    return [Math.floor(day / DAYS_PER_WEEK), month];
  }),
);

/** Week numbers, 1 to 52. */
export const WEEKS: readonly number[] = Array.from(
  { length: WILDFIRE_WEEKS },
  (_, index) => index + 1,
);

type Years = Pick<BurnedAreaToDateData, 'year' | 'previousYear' | 'firstYear'>;

/** `2012–2025 range`, or the single year when there is only one. */
export function rangeLabel({ firstYear, previousYear }: Years): string {
  return firstYear === previousYear ? `${firstYear} range` : `${firstYear}–${previousYear} range`;
}

/**
 * What had burned by the last week with data, against the same week of the year before. Values
 * only: `undefined` when the place has no value for that week in the latest year.
 */
export function buildToDateSentence(
  { year, previousYear, lastWeek }: Years & Pick<BurnedAreaToDateData, 'lastWeek'>,
  { name, current, previous }: BurnedAreaToDateEntity,
): TextSegment[] | undefined {
  const now = current[lastWeek - 1];
  const before = previous[lastWeek - 1];
  if (now === null) {
    return undefined;
  }
  return [
    { text: `${name}: by week ${lastWeek}, ` },
    { text: formatHectares(now), strong: true },
    { text: ` had burned in ${year}` },
    ...(before === null ? [] : [{ text: ` and ${formatHectares(before)} in ${previousYear}` }]),
    { text: '.' },
  ];
}

interface TooltipParam {
  dataIndex: number;
}

/**
 * Cumulative area burned week by week: the latest year and the year before as lines, over the
 * range of the earlier years as a muted band. Pure and color-free. The latest year stops at its
 * last week with data: a missing week is a gap, never a zero.
 */
export function buildToDateOption(
  years: Years,
  { name, current, previous, low, high }: BurnedAreaToDateEntity,
): EChartsCoreOption {
  const { year, previousYear } = years;
  const base = baseChartOption();
  const scale = areaScale([...high, ...current]);
  const range = rangeLabel(years);
  const legendLabels = [String(year), String(previousYear), range];
  const { legend, reserved, media } = wrappedLegend(legendLabels, (height) => ({
    grid: { bottom: height + AXIS_LEGEND_GAP },
  }));
  const text = (value: number | null): string => (value === null ? NO_DATA : formatHectares(value));

  const [rangeBase, rangeArea] = buildConfidenceBandSeries({
    name: range,
    lower: scaleValues(low, scale),
    upper: scaleValues(high, scale),
  });

  return {
    ...base,
    aria: {
      enabled: true,
      label: {
        description:
          `${name}: hectares burned since the start of the year, week by week, in ${year} and ` +
          `${previousYear}, over the ${range}. The data table below lists every week.`,
      },
    },
    grid: { ...(base.grid as object), ...reserved.grid, top: UNIT_NAME_GRID_TOP },
    legend: {
      ...legend,
      // The band has no line of its own to draw in the legend: a block of its fill instead.
      data: [String(year), String(previousYear), { name: range, icon: 'rect' }],
    },
    media,
    tooltip: {
      ...baseTooltipOption(),
      formatter: (params: TooltipParam | TooltipParam[]): string => {
        const [{ dataIndex }] = Array.isArray(params) ? params : [params];
        const [lowest, highest] = [low[dataIndex], high[dataIndex]];
        return [
          `Week ${WEEKS[dataIndex]}`,
          `${year}: <strong>${text(current[dataIndex])}</strong>`,
          `${previousYear}: ${text(previous[dataIndex])}`,
          `${range}: ${lowest === null || highest === null ? NO_DATA : `${formatHectares(lowest)} to ${formatHectares(highest)}`}`,
        ].join('<br/>');
      },
    },
    xAxis: {
      type: 'category',
      data: WEEKS.map(String),
      boundaryGap: false,
      axisTick: { alignWithLabel: true, interval: (index: number) => MONTH_BY_WEEK.has(index) },
      axisLabel: {
        hideOverlap: true,
        interval: (index: number) => MONTH_BY_WEEK.has(index),
        formatter: (_week: string, index: number): string => MONTH_BY_WEEK.get(index) ?? '',
      },
    },
    yAxis: {
      type: 'value',
      min: 0,
      ...yAxisUnitName(scale.unit),
      axisLabel: { hideOverlap: true },
    },
    series: [
      {
        type: 'line',
        name: String(year),
        data: scaleValues(current, scale),
        z: 4,
        showSymbol: false,
        connectNulls: false,
        lineStyle: { width: 3 },
        emphasis: { focus: 'series' },
      },
      {
        type: 'line',
        name: String(previousYear),
        data: scaleValues(previous, scale),
        z: 3,
        showSymbol: false,
        connectNulls: false,
        // Dashed, so the two years differ without color.
        lineStyle: { width: 2, type: 'dashed' },
        emphasis: { focus: 'series' },
      },
      { ...rangeBase, z: 1, muted: true },
      { ...rangeArea, z: 1, muted: true, areaStyle: { opacity: RANGE_OPACITY } },
    ],
  };
}
