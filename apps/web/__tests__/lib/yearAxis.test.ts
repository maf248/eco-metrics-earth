import { buildYearAxis, isLabelledYear } from '@/lib/yearAxis';

type Axis = {
  type: string;
  data: string[];
  boundaryGap: boolean;
  axisTick: { alignWithLabel: boolean; interval: (index: number, year: string) => boolean };
  axisLabel: {
    hideOverlap: boolean;
    showMinLabel: boolean;
    showMaxLabel: boolean;
    interval: (index: number, year: string) => boolean;
  };
};

const labelled = (range: { startYear: number; endYear: number }, step?: number) => {
  const axis = buildYearAxis(range, step) as Axis;
  return axis.data.filter((year, index) => axis.axisLabel.interval(index, year));
};

describe('buildYearAxis', () => {
  const axis = buildYearAxis({ startYear: 1948, endYear: 1952 }) as Axis;

  it('should keep every year as a category', () => {
    expect(axis.type).toBe('category');
    expect(axis.data).toEqual(['1948', '1949', '1950', '1951', '1952']);
    expect(axis.boundaryGap).toBe(false);
  });

  it('should label only the ends of a short range', () => {
    expect(labelled({ startYear: 1948, endYear: 1952 })).toEqual(['1948', '1952']);
  });

  it('should label the first and the last year with the decades between', () => {
    expect(labelled({ startYear: 1990, endYear: 2019 })).toEqual(['1990', '2000', '2010', '2019']);
    expect(labelled({ startYear: 2000, endYear: 2019 })).toEqual(['2000', '2010', '2019']);
  });

  it('should drop a decade that sits next to an end', () => {
    expect(labelled({ startYear: 1950, endYear: 2024 })).toEqual([
      '1950',
      '1960',
      '1970',
      '1980',
      '1990',
      '2000',
      '2010',
      '2024',
    ]);
    expect(labelled({ startYear: 2019, endYear: 2060 })).toEqual([
      '2019',
      '2030',
      '2040',
      '2050',
      '2060',
    ]);
  });

  it('should keep a wider clearance from the ends on a long range', () => {
    expect(labelled({ startYear: 1850, endYear: 2024 })).toEqual([
      '1850',
      ...Array.from({ length: 13 }, (_, index) => String(1880 + index * 10)),
      '2024',
    ]);
  });

  it('should label every fifth year with a step of five, ends included', () => {
    expect(labelled({ startYear: 2000, endYear: 2019 }, 5)).toEqual([
      '2000',
      '2005',
      '2010',
      '2015',
      '2019',
    ]);
    expect(labelled({ startYear: 2000, endYear: 2017 }, 5)).toEqual([
      '2000',
      '2005',
      '2010',
      '2017',
    ]);
  });

  it('should tick the labelled years and keep the overlap guard', () => {
    const range = { startYear: 1990, endYear: 2019 };
    const built = buildYearAxis(range) as Axis;

    expect(built.data.filter((year, index) => built.axisTick.interval(index, year))).toEqual(
      labelled(range),
    );
    expect(built.axisLabel.hideOverlap).toBe(true);
    expect(built.axisLabel.showMinLabel).toBe(true);
    expect(built.axisLabel.showMaxLabel).toBe(true);
    expect(built.axisTick.alignWithLabel).toBe(true);
  });
});

describe('isLabelledYear', () => {
  it('should say a decade is labelled only when it is far enough from both ends', () => {
    const range = { startYear: 1990, endYear: 2019 };

    expect(isLabelledYear('2010', range)).toBe(true);
    expect(isLabelledYear('2015', range)).toBe(false);
    expect(isLabelledYear('2019', range)).toBe(true);
  });
});
