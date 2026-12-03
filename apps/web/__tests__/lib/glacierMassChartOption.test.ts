import { buildGlacierMassOption, formatSeaLevelRise } from '@/lib/glacierMassChartOption';

import { GLOBAL_MASS_CHANGE } from '../fixtures/glacierMelting';

interface Series {
  type: string;
  data: number[];
  areaStyle?: { opacity: number };
}

interface Option {
  aria: { label: { description: string } };
  tooltip: { formatter: (params: { dataIndex: number }[]) => string };
  series: Series[];
}

const build = (view: 'year' | 'cumulative', data = GLOBAL_MASS_CHANGE) =>
  buildGlacierMassOption(data, view) as unknown as Option;

describe('buildGlacierMassOption', () => {
  it('should draw bars by year, all below zero, with the uncertainty and its level in the tooltip', () => {
    const option = build('year');
    const [series] = option.series;

    expect(series.type).toBe('bar');
    expect(series.data).toHaveLength(24);
    expect(series.data.every((value) => value < 0)).toBe(true);
    expect(option.aria.label.description).toContain('every year lost ice');
    const text = option.tooltip.formatter([{ dataIndex: 23 }]);
    expect(text).toContain('2023');
    expect(text).toContain('± 120 Gt, 95% CI');
  });

  it('should not claim that every year lost ice when one year gained', () => {
    const gains = {
      ...GLOBAL_MASS_CHANGE,
      gt: GLOBAL_MASS_CHANGE.gt.map((_, i) => (i === 0 ? 5 : -1)),
    };

    expect(build('year', gains).aria.label.description).not.toContain('every year lost ice');
  });

  it('should draw the running total as an area ending at −6,542 Gt and 18.1 mm of rise', () => {
    const option = build('cumulative');
    const [series] = option.series;

    expect(series.type).toBe('line');
    expect(series.areaStyle?.opacity).toBe(0.25);
    expect(Math.round(series.data[series.data.length - 1])).toBe(-6542);
    expect(option.aria.label.description).toContain('−6,542 gigatonnes');
    const text = option.tooltip.formatter([{ dataIndex: 23 }]);
    expect(text).toContain('18.1 mm of rise');
    expect(text).not.toContain('95% CI');
  });

  it('should format the sea level rise as a positive number', () => {
    expect(formatSeaLevelRise(-362)).toBe('1.0');
  });
});
