import { buildMangroveChangeOption } from '@/lib/mangroveChangeChartOption';
import { buildMangroveExtentOption } from '@/lib/mangroveExtentChartOption';

import { MANGROVES } from '../fixtures/reforestation';

interface Option {
  aria: { label: { description: string } };
  tooltip: {
    formatter?: (params: { axisValueLabel: string; dataIndex: number }[]) => string;
    valueFormatter?: (value: unknown) => string;
  };
  yAxis: { scale?: boolean; min?: number; axisLabel: { formatter: (value: number) => string } };
  series: { type: string; name: string; stack?: string; connectNulls?: boolean; data: unknown[] }[];
}

const [WORLD, BRAZIL] = MANGROVES.entities;
const range = { startYear: 1985, endYear: 1989 };
const extent = (entity = WORLD) => buildMangroveExtentOption(entity, range) as unknown as Option;
const change = (entity = WORLD) => buildMangroveChangeOption(entity, range) as unknown as Option;

describe('buildMangroveExtentOption', () => {
  it('should follow the data instead of starting at zero and say so', () => {
    const option = extent();

    expect(option.yAxis.scale).toBe(true);
    expect(option.yAxis.min).toBeUndefined();
    expect(option.aria.label.description).toContain('does not start at zero');
  });

  it('should draw one line of the extent with gaps for missing years', () => {
    const [series] = extent(BRAZIL).series;

    expect(series.type).toBe('line');
    expect(series.connectNulls).toBe(false);
    expect(series.data).toEqual([10_000, 10_005, null, 10_010, 10_000]);
  });

  it('should print the extent in the tooltip and say no data for a gap', () => {
    const { valueFormatter } = extent().tooltip;

    expect(valueFormatter?.(146_806.44)).toBe('146,806\u00a0km²');
    expect(valueFormatter?.(null)).toBe('No data');
  });

  it('should write its own description and name no color', () => {
    const option = extent(BRAZIL);

    expect(option.aria.label.description).toContain('Brazil');
    expect(option.aria.label.description).not.toMatch(/NaN|null/);
    expect(JSON.stringify(option)).not.toMatch(/color|#[0-9a-f]{3,6}|rgb|var\(/i);
  });
});

describe('buildMangroveChangeOption', () => {
  it('should draw gain above zero and loss below on one stacked axis', () => {
    const { series } = change();

    expect(series.map(({ name, type, stack }) => [name, type, stack])).toEqual([
      ['Gain', 'bar', 'change'],
      ['Loss', 'bar', 'change'],
    ]);
    expect(series[0].data).toEqual([0, null, 158.94, 10, 20]);
    expect(series[1].data).toEqual([0, null, -60.5, -100.5, -20]);
  });

  it('should leave a gap in both series for a year without a split', () => {
    const { series } = change();

    expect(series[0].data[1]).toBeNull();
    expect(series[1].data[1]).toBeNull();
  });

  it('should still print the net change from the extent for a year without a split', () => {
    const text = change().tooltip.formatter?.([{ axisValueLabel: '1986', dataIndex: 1 }]);

    expect(text).toContain('No gain and loss split');
    expect(text).toContain('Net change: <strong>−13.5\u00a0km²</strong>');
  });

  it('should print signed gain, loss and net in the tooltip', () => {
    const text = change().tooltip.formatter?.([{ axisValueLabel: '1987', dataIndex: 2 }]);

    expect(text).toContain('Gain: <strong>+158.9');
    expect(text).toContain('Loss: <strong>−60.5');
    expect(text).toContain('Net change: <strong>+98.5');
  });

  it('should say no data for the first year, which has no previous extent', () => {
    const text = change().tooltip.formatter?.([{ axisValueLabel: '1985', dataIndex: 0 }]);

    expect(text).toContain('Net change: <strong>No data</strong>');
  });

  it('should label the axis with the real minus sign', () => {
    const { formatter } = change().yAxis.axisLabel;

    expect(formatter(-100)).toBe('−100');
    expect(formatter(100)).toBe('+100');
  });

  it('should write its own description and name no color', () => {
    const option = change(BRAZIL);

    expect(option.aria.label.description).toContain('Brazil');
    expect(option.aria.label.description).not.toMatch(/NaN|null/);
    expect(JSON.stringify(option)).not.toMatch(/color|#[0-9a-f]{3,6}|rgb|var\(/i);
  });
});
