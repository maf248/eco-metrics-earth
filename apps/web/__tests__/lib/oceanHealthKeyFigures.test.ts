import {
  deriveAcidityFigure,
  deriveSeaLevelRise,
  deriveSstFigure,
  deriveWarmingFigure,
  formatDayMonthYear,
  formatMonthYear,
  formatTemperature,
} from '@/lib/oceanHealthKeyFigures';
import type { OceanSstAnomalyRegion, OceanSstDailyPoint } from '@eco-metrics/shared';

import {
  monthlyDates,
  OCEAN_PH_FIXTURE,
  OCEAN_SEA_LEVEL_FIXTURE,
  OCEAN_SST_ANOMALY_FIXTURE,
} from '../fixtures/oceanHealth';

const point = (date: string, sst: number, anomaly = 0.5): OceanSstDailyPoint => ({
  date,
  sst,
  climatology: sst - anomaly,
  anomaly,
  status: 'final',
});

describe('formatTemperature', () => {
  it('should round to two decimals', () => {
    expect(formatTemperature(20.875)).toBe('20.88');
    expect(formatTemperature(21.109)).toBe('21.11');
    expect(formatTemperature(20)).toBe('20.00');
  });
});

describe('formatDayMonthYear', () => {
  it('should write the day, the short month and the year in UTC', () => {
    expect(formatDayMonthYear('2026-11-22')).toBe('22 Nov 2026');
    expect(formatDayMonthYear('2026-09-01')).toBe('1 Sep 2026');
    expect(formatDayMonthYear('2024-02-29')).toBe('29 Feb 2024');
  });
});

describe('formatMonthYear', () => {
  it('should write the month and the year in UTC', () => {
    expect(formatMonthYear('2025-02-15')).toBe('February 2025');
    expect(formatMonthYear('2025-03-01')).toBe('March 2025');
  });
});

describe('deriveSstFigure', () => {
  it('should format the latest value, its signed anomaly and the record', () => {
    const figure = deriveSstFigure({
      latest: point('2026-11-22', 20.875, 0.758),
      record: point('2026-08-24', 21.109),
    });

    expect(figure.latest).toEqual({
      date: '2026-11-22',
      dateText: '22 Nov 2026',
      sst: '20.88',
      anomaly: '+0.76',
      preliminary: false,
    });
    expect(figure.record).toEqual({ date: '2026-08-24', dateText: '24 Aug 2026', sst: '21.11' });
  });

  it('should use the real minus sign and flag a preliminary value', () => {
    const latest = { ...point('2026-11-22', 20.1, -0.154), status: 'preliminary' as const };
    const figure = deriveSstFigure({ latest, record: point('2026-08-24', 21.1) });

    expect(figure.latest.anomaly).toBe('−0.15');
    expect(figure.latest.preliminary).toBe(true);
  });

  it('should have no separate record when the latest day is the record', () => {
    const latest = point('2026-11-22', 21.2);

    expect(deriveSstFigure({ latest, record: latest }).record).toBeUndefined();
  });
});

describe('deriveWarmingFigure', () => {
  const world = (mean: (number | null)[]): OceanSstAnomalyRegion => ({
    code: 'OWID_WRL',
    name: 'World',
    mean,
    lower: mean,
    upper: mean,
  });

  it('should give the last World year and name a different warmest year', () => {
    const figure = deriveWarmingFigure({ startYear: 2022, regions: [world([0.9, 1.207, 1.096])] });

    expect(figure).toEqual({
      year: 2024,
      anomaly: '+1.10',
      firstYear: 2022,
      warmest: { year: 2023, anomaly: '+1.21' },
    });
  });

  it('should have no separate warmest year when the last year is the warmest', () => {
    const figure = deriveWarmingFigure(OCEAN_SST_ANOMALY_FIXTURE);

    expect(figure).toEqual({ year: 2024, anomaly: '+1.20', firstYear: 2020, warmest: undefined });
  });

  it('should skip missing years and return undefined without any World value', () => {
    expect(deriveWarmingFigure({ startYear: 2020, regions: [world([1, null])] })?.year).toBe(2020);
    expect(deriveWarmingFigure({ startYear: 2020, regions: [world([null])] })).toBeUndefined();
  });
});

describe('deriveSeaLevelRise', () => {
  const mission = (dates: string[], values: number[]) => ({ id: 'a', name: 'A', dates, values });
  const fullYear = (year: number, value: number) =>
    mission(monthlyDates(year), Array<number>(12).fill(value));

  it('should measure between the averages of the first and last complete years', () => {
    // 82 − (−19) = 101 mm; December 1992 and January–February 2025 are partly covered years.
    expect(deriveSeaLevelRise(OCEAN_SEA_LEVEL_FIXTURE)).toEqual({
      firstYear: 1993,
      lastYear: 2024,
      changeMm: 101,
      changeCmText: '+10',
    });
  });

  it('should not move with an outlier at either end of the record', () => {
    const [first, ...rest] = OCEAN_SEA_LEVEL_FIXTURE.missions;
    const missions = [
      { ...first, values: [-500, ...first.values.slice(1)] },
      ...rest.slice(0, -1),
      { ...rest[rest.length - 1], values: [103.1, 900] },
    ];

    expect(deriveSeaLevelRise({ missions })).toEqual(deriveSeaLevelRise(OCEAN_SEA_LEVEL_FIXTURE));
  });

  it('should give every month the same weight, whatever the number of observations', () => {
    const rise = deriveSeaLevelRise({
      missions: [
        fullYear(2000, 0),
        // Two more observations in January than in the other months.
        mission(['2010-01-05', '2010-01-25'], [12, 24]),
        fullYear(2010, 0),
      ],
    });

    // January averages (12 + 24 + 0) / 3 = 12, and the year 12 / 12 = 1.
    expect(rise?.changeMm).toBe(1);
  });

  it('should complete a year with the months of several missions', () => {
    const dates = monthlyDates(2010);
    const rise = deriveSeaLevelRise({
      missions: [
        fullYear(2000, 0),
        mission(dates.slice(0, 5), Array<number>(5).fill(40)),
        mission(dates.slice(5), Array<number>(7).fill(40)),
      ],
    });

    expect(rise).toMatchObject({ firstYear: 2000, lastYear: 2010, changeMm: 40 });
  });

  it('should ignore a year that misses one month', () => {
    const rise = deriveSeaLevelRise({
      missions: [
        fullYear(2000, 0),
        fullYear(2009, 30),
        mission(monthlyDates(2010).slice(1), Array<number>(11).fill(60)),
      ],
    });

    expect(rise?.lastYear).toBe(2009);
  });

  it('should find the years whatever the order of the missions', () => {
    const rise = deriveSeaLevelRise({ missions: [fullYear(2010, 30), fullYear(2000, 0)] });

    expect(rise).toMatchObject({ firstYear: 2000, lastYear: 2010, changeMm: 30 });
  });

  it('should sign a fall with the real minus sign', () => {
    const rise = deriveSeaLevelRise({ missions: [fullYear(2000, 30), fullYear(2010, 0)] });

    expect(rise?.changeMm).toBe(-30);
    expect(rise?.changeCmText).toBe('−3');
  });

  it('should return undefined with fewer than two complete years', () => {
    expect(deriveSeaLevelRise({ missions: [] })).toBeUndefined();
    expect(
      deriveSeaLevelRise({ missions: [mission(['2000-01-01', '2010-01-01'], [0, 30])] }),
    ).toBeUndefined();
    expect(deriveSeaLevelRise({ missions: [fullYear(2000, 0)] })).toBeUndefined();
  });
});

describe('deriveAcidityFigure', () => {
  it('should turn the fall in yearly pH into a rise in hydrogen ions', () => {
    // 10^(8.11 − 8.0392) − 1 = 17.7%.
    expect(deriveAcidityFigure(OCEAN_PH_FIXTURE)).toEqual({
      percentText: '+18',
      moreAcidic: true,
      first: { year: 1990, ph: '8.11' },
      latest: { year: 2024, ph: '8.04' },
    });
  });

  it('should report a pH that rose as less acidic, with a negative percentage', () => {
    const figure = deriveAcidityFigure({
      dates: ['2000-01-01', '2010-01-01'],
      yearlyAverage: [8.0, 8.1],
    });

    expect(figure?.moreAcidic).toBe(false);
    expect(figure?.percentText).toBe('−21');
  });

  it('should return undefined without any yearly average', () => {
    expect(deriveAcidityFigure({ dates: ['2000-01-01'], yearlyAverage: [null] })).toBeUndefined();
  });
});
