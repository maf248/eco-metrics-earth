import { buildReferenceGlaciersOption, toMetres } from '@/lib/referenceGlaciersChartOption';

import { REFERENCE_GLACIERS } from '../fixtures/glacierMelting';

interface Option {
  aria: { label: { description: string } };
  tooltip: { formatter: (params: { dataIndex: number }) => string };
  yAxis: { axisLabel: { formatter: (value: number) => string } };
  series: { data: number[]; markLine: { data: { label: { formatter: string } }[] } }[];
}

const option = buildReferenceGlaciersOption(REFERENCE_GLACIERS) as unknown as Option;

describe('buildReferenceGlaciersOption', () => {
  it('should draw the cumulative line in metres, ending at −28.1 m w.e.', () => {
    const [series] = option.series;

    expect(series.data).toHaveLength(REFERENCE_GLACIERS.cumulative.length);
    expect(series.data[0]).toBe(0);
    expect(series.data[series.data.length - 1]).toBeCloseTo(-28.1, 1);
    expect(option.aria.label.description).toContain('−28.1 metres');
  });

  it('should label the zero line with the reference year', () => {
    expect(option.series[0].markLine.data[0].label.formatter).toBe('1970 level');
  });

  it('should print the cumulative, the ice thickness, the year and the glacier count in the tooltip', () => {
    const last = REFERENCE_GLACIERS.cumulative.length - 1;
    const text = option.tooltip.formatter({ dataIndex: last });

    expect(text).toContain(String(REFERENCE_GLACIERS.endYear));
    expect(text).toContain('Cumulative: −28.1 m w.e.');
    expect(text).toContain('About −31.2 m of ice');
    expect(text).toContain(`Glaciers: ${REFERENCE_GLACIERS.count[last]}`);
  });

  it('should print axis labels with the real minus sign and convert millimetres to metres', () => {
    expect(option.yAxis.axisLabel.formatter(-10)).toBe('−10');
    expect(toMetres(-1500)).toBe(-1.5);
  });
});
