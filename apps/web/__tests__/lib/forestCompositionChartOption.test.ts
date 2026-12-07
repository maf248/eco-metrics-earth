import { compositionUnit } from '@/lib/forestComposition';
import {
  buildForestCompositionOption,
  NATURAL_FOREST_LABEL,
  PLANTED_FOREST_LABEL,
} from '@/lib/forestCompositionChartOption';

import { COMPOSITION } from '../fixtures/reforestation';

interface Series {
  type: string;
  name: string;
  stack: string;
  connectNulls: boolean;
  areaStyle: { opacity: number };
  data: (number | null)[];
}

interface Option {
  aria: { label: { description: string } };
  tooltip: { formatter: (params: { axisValueLabel: string; dataIndex: number }[]) => string };
  yAxis: { min: number; max: number | null; axisLabel: { formatter: (value: number) => string } };
  xAxis: { data: string[] };
  series: Series[];
}

const [WORLD, BRAZIL, LUXEMBOURG] = COMPOSITION.entities;
const range = { startYear: 1990, endYear: 1993 };
const build = (entity = WORLD, measure: 'area' | 'share' = 'area') =>
  buildForestCompositionOption(
    entity,
    measure,
    range,
    compositionUnit(entity),
  ) as unknown as Option;

describe('buildForestCompositionOption', () => {
  it('should stack the natural forest below the planted forest, both always present', () => {
    const { series } = build();

    expect(series.map(({ name }) => name)).toEqual([NATURAL_FOREST_LABEL, PLANTED_FOREST_LABEL]);
    expect(series.every(({ type, stack }) => type === 'line' && stack === 'forest')).toBe(true);
    expect(series.every(({ areaStyle }) => areaStyle.opacity === 1)).toBe(true);
  });

  it('should start the area axis at zero and fit its top to the data', () => {
    const { yAxis } = build();

    expect(yAxis.min).toBe(0);
    expect(yAxis.max).toBeNull();
  });

  it('should scale the series to million hectares', () => {
    const { series } = build();

    expect(series[1].data[0]).toBeCloseTo(191.68, 1);
  });

  it('should use thousand hectares for a small entity', () => {
    const { series, aria } = {
      ...build(LUXEMBOURG),
      aria: build(LUXEMBOURG).aria,
    };

    expect(series[1].data[0]).toBe(20);
    expect(aria.label.description).toContain('thousand hectares');
  });

  it('should fix the share axis from 0 to 100 and make the two shares add up to 100', () => {
    const option = build(WORLD, 'share');
    const [natural, planted] = option.series;

    expect(option.yAxis).toMatchObject({ min: 0, max: 100 });
    for (let index = 0; index < 4; index += 1) {
      expect((natural.data[index] as number) + (planted.data[index] as number)).toBeCloseTo(100);
    }
    expect(option.yAxis.axisLabel.formatter(50)).toBe('50%');
  });

  it('should leave a gap, not a zero, in a year without values', () => {
    const option = build(BRAZIL);

    expect(option.series[0].data[1]).toBeNull();
    expect(option.series[1].data[1]).toBeNull();
    expect(option.series.every(({ connectNulls }) => !connectNulls)).toBe(true);
    expect(option.aria.label.description).not.toMatch(/NaN|null/);
  });

  it('should say no data in the tooltip of a year without values', () => {
    const text = build(BRAZIL).tooltip.formatter([{ axisValueLabel: '1991', dataIndex: 1 }]);

    expect(text).toContain('No data');
  });

  it('should list both categories and the total in the tooltip', () => {
    const text = build().tooltip.formatter([{ axisValueLabel: '1990', dataIndex: 0 }]);

    expect(text).toContain('Planted forest: <strong>192');
    expect(text).toContain('Naturally regenerating forest: <strong>4,151');
    expect(text).toContain('Total: <strong>4,343');
  });

  it('should print percents in the share tooltip', () => {
    const text = build(WORLD, 'share').tooltip.formatter([
      { axisValueLabel: '1990', dataIndex: 0 },
    ]);

    expect(text).toContain('4.4%');
    expect(text).toContain('Total: <strong>100.0%');
  });

  it('should label every year as a category and name the entity in its own description', () => {
    const option = build();

    expect(option.xAxis.data).toEqual(['1990', '1991', '1992', '1993']);
    expect(option.aria.label.description).toContain('World');
    expect(option.aria.label.description).toContain('1990 to 1993');
  });

  it('should name no color', () => {
    expect(JSON.stringify(build())).not.toMatch(/color|#[0-9a-f]{3,6}|rgb|var\(/i);
  });
});
