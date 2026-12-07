import { buildExpansionRows, topExpansionRows } from '@/lib/forestExpansion';
import {
  buildForestExpansionRankingOption,
  forestExpansionBarsHeight,
} from '@/lib/forestExpansionRankingOption';

import { EXPANSION } from '../fixtures/reforestation';

interface Option {
  aria: { label: { description: string } };
  tooltip: { formatter: (params: { dataIndex: number }[]) => string };
  xAxis: { min: number; axisLabel: { formatter: (value: number) => string } };
  legend: { data?: string[] };
  yAxis: { inverse: boolean; data: string[] };
  series: { type: string; name: string; stack: string; data: (number | null)[] }[];
}

const period = { id: '2015-2020' as const };
const build = (periodIndex: number, size?: number) =>
  buildForestExpansionRankingOption(
    topExpansionRows(EXPANSION.entities, periodIndex, size),
    period,
  ) as unknown as Option;

describe('buildForestExpansionRankingOption', () => {
  it('should draw stacked horizontal bars from zero, the largest first', () => {
    const option = build(0);

    expect(option.series.every(({ type, stack }) => type === 'bar' && stack === 'expansion')).toBe(
      true,
    );
    expect(option.xAxis.min).toBe(0);
    expect(option.yAxis.inverse).toBe(true);
    expect(option.yAxis.data).toEqual(['China', 'India', 'Brazil']);
  });

  it('should keep the three series in their fixed order', () => {
    expect(build(0).series.map(({ name }) => name)).toEqual([
      'Afforestation',
      'Natural expansion',
      'Expansion (split not reported)',
    ]);
  });

  it('should split a consistent expansion into afforestation and natural expansion', () => {
    const option = build(0);

    expect(option.series[0].data[0]).toBe(1);
    expect(option.series[1].data[0]).toBe(1);
    expect(option.series[2].data[0]).toBeNull();
  });

  it('should draw an expansion without afforestation as one unsplit segment', () => {
    const option = build(3);
    const index = option.yAxis.data.indexOf('Luxembourg');

    expect(option.series[0].data[index]).toBeNull();
    expect(option.series[1].data[index]).toBeNull();
    expect(option.series[2].data[index]).toBeCloseTo(0.0004, 5);
  });

  it('should use thousand hectares when every value is under one million', () => {
    const entities = EXPANSION.entities.map((entity) => ({
      ...entity,
      expansion: entity.expansion.map((value) => (value === null ? null : value / 100)),
      afforestation: entity.afforestation.map((value) => (value === null ? null : value / 100)),
    }));
    const option = buildForestExpansionRankingOption(
      topExpansionRows(entities, 0),
      period,
    ) as unknown as Option;

    expect(option.aria.label.description).toContain('thousand hectares per year');
    expect(option.series[0].data[0]).toBe(10);
  });

  it('should print the parts, the total and the period in the tooltip', () => {
    const text = build(0).tooltip.formatter([{ dataIndex: 0 }]);

    expect(text).toContain('China');
    expect(text).toContain('2015-2020');
    expect(text).toContain('Expansion: <strong>2.00</strong>');
    expect(text).toContain('Afforestation: 1.00');
    expect(text).toContain('Natural expansion: 1.00');
  });

  it('should say a part is not reported instead of printing zero', () => {
    const text = build(3).tooltip.formatter([
      { dataIndex: build(3).yAxis.data.indexOf('Luxembourg') },
    ]);

    expect(text).toContain('Afforestation: Not reported');
  });

  it('should give a reported zero a zero value, not a gap', () => {
    const rows = buildExpansionRows(EXPANSION.entities, 2);
    const option = buildForestExpansionRankingOption(rows, period) as unknown as Option;
    const index = option.yAxis.data.indexOf('Brazil');

    expect(option.series[0].data[index]).toBe(0);
    expect(option.series[1].data[index]).toBe(0);
  });

  it('should respect the number of bars asked and size the box from it', () => {
    expect(build(0, 2).yAxis.data).toHaveLength(2);
    expect(forestExpansionBarsHeight(15)).toBeGreaterThan(forestExpansionBarsHeight(5));
  });

  it('should write its own description and name no color', () => {
    const option = build(0);

    expect(option.aria.label.description).toContain('2015-2020');
    expect(option.aria.label.description).not.toMatch(/NaN|null/);
    expect(JSON.stringify(option)).not.toMatch(/color|#[0-9a-f]{3,6}|rgb|var\(/i);
  });

  it('should draw a China-sized value in million hectares and take the unit as an argument', () => {
    const rows = topExpansionRows(EXPANSION.entities, 4);
    const option = buildForestExpansionRankingOption(rows, period) as unknown as Option;

    expect(option.aria.label.description).toContain('million hectares per year');
    expect(option.series[0].data[0]).toBe(1);

    const forced = buildForestExpansionRankingOption(rows, period, 'thousand') as unknown as Option;
    expect(forced.aria.label.description).toContain('thousand hectares per year');
    expect(forced.series[0].data[0]).toBe(1_000);
  });

  it('should leave the unsplit series out of the legend when no bar uses it', () => {
    expect(build(4).legend.data).toEqual(['Afforestation', 'Natural expansion']);
    expect(build(4).series).toHaveLength(3);
  });

  it('should keep the unsplit series in the legend when a bar uses it', () => {
    expect(build(3).legend.data).toBeUndefined();
  });
});
