import { buildForestExpansionPeriodOption } from '@/lib/forestExpansionPeriodOption';

import { EXPANSION } from '../fixtures/reforestation';

interface Option {
  aria: { label: { description: string } };
  tooltip: { formatter: (params: { axisValueLabel: string; dataIndex: number }[]) => string };
  xAxis: { data: string[] };
  legend: { data?: string[] };
  yAxis: { min: number };
  series: { type: string; name: string; stack?: string; data: (number | null)[] }[];
}

const [CHINA, BRAZIL, LUXEMBOURG] = EXPANSION.entities;
const build = (entity = CHINA) =>
  buildForestExpansionPeriodOption(entity, EXPANSION.periods) as unknown as Option;

describe('buildForestExpansionPeriodOption', () => {
  it('should draw one column per reporting period, labelled with the period', () => {
    expect(build().xAxis.data).toEqual([
      '1990-2000',
      '2000-2010',
      '2010-2015',
      '2015-2020',
      '2020-2025',
    ]);
  });

  it('should stack the expansion parts and draw the deforestation as a line, in a fixed order', () => {
    const { series } = build();

    expect(series.map(({ type, name }) => [type, name])).toEqual([
      ['bar', 'Afforestation'],
      ['bar', 'Natural expansion'],
      ['bar', 'Expansion (split not reported)'],
      ['line', 'Deforestation'],
    ]);
    expect(series.slice(0, 3).every(({ stack }) => stack === 'expansion')).toBe(true);
    expect(series[3].stack).toBeUndefined();
  });

  it('should start the axis at zero and share one unit between columns and line', () => {
    const option = build();

    expect(option.yAxis.min).toBe(0);
    expect(option.series[0].data[0]).toBe(1);
    expect(option.series[3].data[0]).toBe(0.5);
  });

  it('should leave gaps for periods without a value and keep a reported zero', () => {
    const luxembourg = build(LUXEMBOURG);
    const brazil = build(BRAZIL);

    expect(luxembourg.series[3].data[0]).toBeNull();
    expect(luxembourg.series[2].data[0]).toBeNull();
    expect(brazil.series[0].data[3]).toBe(0);
  });

  it('should draw an unsplit expansion as one segment', () => {
    const { series } = build(LUXEMBOURG);

    expect(series[0].data[3]).toBeNull();
    expect(series[2].data[3]).not.toBeNull();
  });

  it('should print every part for a period in the tooltip', () => {
    const text = build().tooltip.formatter([{ axisValueLabel: '2000-2010', dataIndex: 1 }]);

    expect(text).toContain('2000-2010');
    expect(text).toContain('Expansion: <strong>3.00</strong>');
    expect(text).toContain('Deforestation: <strong>0.40</strong>');
  });

  it('should say a part is not reported', () => {
    const text = build(LUXEMBOURG).tooltip.formatter([
      { axisValueLabel: '1990-2000', dataIndex: 0 },
    ]);

    expect(text).toContain('Deforestation: <strong>Not reported</strong>');
  });

  it('should write its own description and name no color', () => {
    const option = build();

    expect(option.aria.label.description).toContain('China');
    expect(option.aria.label.description).toContain('1990-2000 to 2020-2025');
    expect(option.aria.label.description).not.toMatch(/NaN|null/);
    expect(JSON.stringify(option)).not.toMatch(/color|#[0-9a-f]{3,6}|rgb|var\(/i);
  });

  it('should name million hectares for a China-sized country and thousand for a small one', () => {
    expect(build(CHINA).aria.label.description).toContain('million hectares per year');
    expect(build(LUXEMBOURG).aria.label.description).toContain('thousand hectares per year');
    expect(
      (buildForestExpansionPeriodOption(CHINA, EXPANSION.periods, 'thousand') as unknown as Option)
        .series[0].data[0],
    ).toBe(1_000);
  });

  it('should leave the unsplit series out of the legend when no period uses it', () => {
    expect(build(CHINA).legend.data).toEqual([
      'Afforestation',
      'Natural expansion',
      'Deforestation',
    ]);
    expect(build(CHINA).series).toHaveLength(4);
  });

  it('should keep the unsplit series in the legend when a period uses it', () => {
    expect(build(LUXEMBOURG).legend.data).toBeUndefined();
  });
});
