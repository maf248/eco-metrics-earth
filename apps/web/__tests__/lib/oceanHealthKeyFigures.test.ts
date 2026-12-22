import {
  deriveAcidityFigure,
  deriveOceanHeatPace,
  deriveSeaLevelPace,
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
  EPA_ORIGIN,
  NOAA_NCEI_ORIGIN,
  OCEAN_HEAT_PACE_FIXTURE,
  OCEAN_PH_FIXTURE,
  OCEAN_SEA_LEVEL_FIXTURE,
  OCEAN_SEA_LEVEL_PACE_FIXTURE,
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

describe('deriveSeaLevelPace', () => {
  /** Complete years from 1993 on, one per value. */
  const record = (values: number[]) => ({
    missions: values.map((value, index) => ({
      id: `m${index}`,
      name: `M${index}`,
      dates: monthlyDates(1993 + index),
      values: Array<number>(12).fill(value),
    })),
  });
  const yearly = (length: number, valueOf: (index: number) => number) =>
    record(Array.from({ length }, (_, index) => valueOf(index)));

  it('should compare the first and the last ten complete years and give the acceleration', () => {
    expect(deriveSeaLevelPace(OCEAN_SEA_LEVEL_PACE_FIXTURE)).toMatchObject({
      early: { startYear: 1993, endYear: 2002, rateText: '2.7' },
      late: { startYear: 2015, endYear: 2024, rateText: '4.4' },
      accelerationText: '0.08',
    });
  });

  it('should need twenty complete years, so the two periods do not overlap', () => {
    expect(deriveSeaLevelPace(yearly(19, (index) => index ** 2))).toBeUndefined();
    expect(deriveSeaLevelPace(yearly(20, (index) => index ** 2))).toMatchObject({
      early: { startYear: 1993, endYear: 2002 },
      late: { startYear: 2003, endYear: 2012 },
    });
  });

  it.each([
    ['first', 1995],
    ['last', 2020],
  ])('should return undefined when a year of the %s period is not complete', (_, missing) => {
    const missions = OCEAN_SEA_LEVEL_PACE_FIXTURE.missions.map((mission) =>
      mission.dates[0].startsWith(String(missing))
        ? { ...mission, dates: mission.dates.slice(1), values: mission.values.slice(1) }
        : mission,
    );

    expect(deriveSeaLevelPace({ missions })).toBeUndefined();
  });

  it('should accept an incomplete year between the two periods', () => {
    const missions = OCEAN_SEA_LEVEL_PACE_FIXTURE.missions.filter(
      ({ dates }) => !dates[0].startsWith('2008'),
    );

    expect(deriveSeaLevelPace({ missions })?.accelerationText).toBe('0.08');
  });

  it.each([
    ['a steady rise', (index: number) => 3 * index],
    ['a fall that slows down', (index: number) => -6 * index + 0.04 * index ** 2],
    ['a rise that slows down', (index: number) => 6 * index - 0.04 * index ** 2],
    [
      'a rise that speeds up by less than the decimals shown',
      (index: number) => 3 * index + 1e-4 * index ** 2,
    ],
  ])('should return undefined for %s', (_, valueOf) => {
    expect(deriveSeaLevelPace(yearly(32, valueOf))).toBeUndefined();
  });
});

describe('deriveOceanHeatPace', () => {
  /** A NOAA 0–2000 m series with the given values by year. */
  const heat = (byYear: Record<number, number>) => ({
    startYear: 1955,
    origins: OCEAN_HEAT_PACE_FIXTURE.origins,
    depths: [
      {
        ...OCEAN_HEAT_PACE_FIXTURE.depths[1],
        sources: [
          {
            id: 'noaa',
            name: 'NOAA',
            values: Array.from({ length: 71 }, (_, index) => byYear[1955 + index] ?? null),
          },
        ],
      },
    ],
  });

  it('should compare the pace since 2005 with the pace before', () => {
    expect(deriveOceanHeatPace(OCEAN_HEAT_PACE_FIXTURE)).toEqual({
      firstYear: 1957,
      splitYear: 2005,
      multiple: 2,
      multipleText: 'twice as fast',
      recordYear: 2025,
      origin: NOAA_NCEI_ORIGIN,
    });
  });

  it('should give the values of the published series', () => {
    const figure = deriveOceanHeatPace(heat({ 1957: -10.169, 2005: 10.171, 2025: 32.533 }));

    expect(figure).toMatchObject({ firstYear: 1957, multiple: 2, recordYear: 2025 });
  });

  it('should write a multiple above two as a number', () => {
    // 1 a year before and 3.4 after.
    const figure = deriveOceanHeatPace(heat({ 1995: 0, 2005: 10, 2015: 44 }));

    expect(figure).toMatchObject({ multiple: 3, multipleText: '3 times as fast' });
  });

  it('should name the year with the most heat when it is not the last', () => {
    const figure = deriveOceanHeatPace(heat({ 1957: 0, 2005: 10, 2024: 60, 2025: 50 }));

    expect(figure?.recordYear).toBe(2024);
  });

  it.each([
    ['there is no value in 2005', { 1957: 0, 2004: 10, 2025: 60 }],
    ['the series starts in 2005', { 2005: 10, 2025: 60 }],
    ['the series ends in 2005', { 1957: 0, 2005: 10 }],
    ['the ocean did not gain heat before 2005', { 1957: 10, 2005: 10, 2025: 60 }],
    ['the pace is exactly twice, not more', { 1995: 0, 2005: 10, 2015: 30 }],
  ])('should return undefined when %s', (_, byYear) => {
    expect(deriveOceanHeatPace(heat(byYear))).toBeUndefined();
  });

  it('should return undefined without the depth, the NOAA series or its credit', () => {
    const { startYear, depths, origins } = OCEAN_HEAT_PACE_FIXTURE;

    expect(deriveOceanHeatPace({ startYear, origins, depths: depths.slice(0, 1) })).toBeUndefined();
    expect(
      deriveOceanHeatPace({ startYear, origins, depths: [{ ...depths[1], sources: [] }] }),
    ).toBeUndefined();
    expect(deriveOceanHeatPace({ startYear, depths, origins: [EPA_ORIGIN] })).toBeUndefined();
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
