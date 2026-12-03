import {
  buildDailyOverlayOption,
  climatologyLabel,
  DAY_LABELS,
  isMonthStart,
  nameHighlightedYears,
} from '@/lib/dailyOverlayChartOption';
import { MINUS_SIGN } from '@/lib/formatNumber';
import { formatDayMonthYear } from '@/lib/oceanHealthKeyFigures';

interface Series {
  name: string;
  muted?: boolean;
  connectNulls: boolean;
}

interface Option {
  tooltip: { formatter: (params: { dataIndex: number }[]) => string };
  yAxis: Record<string, unknown>;
  series: Series[];
}

const days = (value: number | null) => Array.from({ length: 366 }, () => value);
const build = (bridgeContextGaps: boolean, valueAxis: Record<string, unknown>) =>
  buildDailyOverlayOption({
    description: 'A chart',
    highlighted: [{ name: '2026 (latest)', values: days(1.5) }],
    average: { name: '1981–2010 average', values: days(null) },
    context: [{ year: 2000, values: days(2) }],
    formatValue: (value) => `${value} u`,
    valueAxis,
    bridgeContextGaps,
  }) as unknown as Option;

describe('buildDailyOverlayOption', () => {
  it('should draw highlighted lines, then the dashed average, then the muted context years', () => {
    const { series } = build(true, { min: 0 });

    expect(series.map(({ name }) => name)).toEqual(['2026 (latest)', '1981–2010 average', '2000']);
    expect(series.map(({ muted }) => Boolean(muted))).toEqual([false, false, true]);
  });

  it('should bridge missing days on the muted lines only, as asked', () => {
    expect(build(true, {}).series.map(({ connectNulls }) => connectNulls)).toEqual([
      false,
      false,
      true,
    ]);
    expect(build(false, {}).series.every(({ connectNulls }) => !connectNulls)).toBe(true);
  });

  it('should pass the value axis through', () => {
    expect(build(false, { scale: true }).yAxis).toMatchObject({ type: 'value', scale: true });
    expect(build(false, { min: 0 }).yAxis).toMatchObject({ min: 0 });
  });

  it('should print "No data" for a missing value and the formatted value otherwise', () => {
    const text = build(false, {}).tooltip.formatter([{ dataIndex: 0 }]);

    expect(text).toBe('1 Jan<br/>2026 (latest): 1.5 u<br/>1981–2010 average: No data');
  });
});

describe('daily axis and labels', () => {
  it('should have 366 day labels with a month start on the first day of each month', () => {
    expect(DAY_LABELS).toHaveLength(366);
    expect(DAY_LABELS[59]).toBe('29 Feb');
    expect(DAY_LABELS.filter((label, index) => isMonthStart(index, label))).toHaveLength(12);
  });

  it('should name the climatology and the highlighted years', () => {
    expect(climatologyLabel({ baseline: { startYear: 1981, endYear: 2010 } })).toBe(
      '1981–2010 average',
    );
    const words = { current: 'latest year', record: 'record low', both: 'both' };

    expect(nameHighlightedYears(2026, '2012-09-16', words)).toEqual({
      current: { year: 2026, name: '2026 (latest year)' },
      record: { year: 2012, name: '2012 (record low)' },
    });
    expect(nameHighlightedYears(2012, '2012-09-16', words)).toEqual({
      current: { year: 2012, name: '2012 (both)' },
    });
  });
});

describe('shared formatting', () => {
  it('should export the real minus sign and a long month option for dates', () => {
    expect(MINUS_SIGN).toBe('−');
    expect(formatDayMonthYear('2026-12-01')).toBe('1 Dec 2026');
    expect(formatDayMonthYear('2026-12-01', 'long')).toBe('1 December 2026');
  });
});
