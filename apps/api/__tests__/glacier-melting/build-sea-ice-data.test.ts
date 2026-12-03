import { ProviderDataError } from '../../src/common/errors/provider-error';
import { buildSeaIceData } from '../../src/modules/glacier-melting/sea-ice.service';
import type {
  NsidcHemisphereSeries,
  NsidcSeaIce,
} from '../../src/modules/providers/nsidc/nsidc-client.service';
import { NSIDC_ORIGIN } from '../../src/modules/providers/nsidc/nsidc.constants';
import type { NsidcDailyRow } from '../../src/modules/providers/nsidc/nsidc.parser';

const DAY_MS = 24 * 60 * 60 * 1000;

/** DOY n (1-based) has the average 10 + n / 100, so every row of the climatology is different. */
const CLIMATOLOGY = Array.from({ length: 366 }, (_, index) => 10 + (index + 1) / 100);

/** Rows from `from` to `to` (inclusive) every `step` days, with the extent given by `extent`. */
function days(
  from: string,
  to: string,
  extent: (date: string) => number = () => 10,
  step = 1,
): NsidcDailyRow[] {
  const rows: NsidcDailyRow[] = [];
  for (
    let time = Date.parse(`${from}T00:00:00.000Z`);
    time <= Date.parse(`${to}T00:00:00.000Z`);
    time += step * DAY_MS
  ) {
    const date = new Date(time).toISOString().slice(0, 10);
    rows.push({ date, extent: extent(date) });
  }
  return rows;
}

function hemisphere(daily: NsidcDailyRow[]): NsidcHemisphereSeries {
  return { daily, climatology: CLIMATOLOGY };
}

function seaIce(arctic: NsidcDailyRow[], antarctic: NsidcDailyRow[] = arctic): NsidcSeaIce {
  return {
    baseline: { startYear: 1981, endYear: 2010 },
    hemispheres: { arctic: hemisphere(arctic), antarctic: hemisphere(antarctic) },
    retrievedAt: '2026-12-02T10:00:00.000Z',
  };
}

const arctic = (daily: NsidcDailyRow[]) => buildSeaIceData(seaIce(daily)).data.hemispheres[0];

/** One complete year before the rows, for the tests that are about something else than completeness. */
const COMPLETE_YEAR = days('2019-01-01', '2019-12-31');
const withYear = (daily: NsidcDailyRow[]) => arctic([...COMPLETE_YEAR, ...daily]);
const valuesOf = (years: { year: number; values: (number | null)[] }[], year: number) =>
  years.find((entry) => entry.year === year)?.values;

describe('buildSeaIceData', () => {
  it('should describe the payload and carry the origin and the download time', () => {
    const { data, lastUpdated } = buildSeaIceData(seaIce(days('2024-10-26', '2026-12-01')));

    expect(data).toMatchObject({
      unit: 'million km²',
      baseline: { startYear: 1981, endYear: 2010 },
      startYear: 2024,
      endYear: 2026,
      latestDate: '2026-12-01',
      origin: NSIDC_ORIGIN,
    });
    expect(data.hemispheres.map(({ id }) => id)).toEqual(['arctic', 'antarctic']);
    expect(lastUpdated).toBe('2026-12-02T10:00:00.000Z');
  });

  it('should give every year 366 slots and the climatology 366 slots', () => {
    const { years, climatology } = arctic(days('2024-10-26', '2026-12-01'));

    expect(years.map(({ year }) => year)).toEqual([2024, 2025, 2026]);
    for (const { values } of years) {
      expect(values).toHaveLength(366);
    }
    expect(climatology).toHaveLength(366);
  });

  it('should place days by the day of a leap year and leave 29 February empty in common years', () => {
    const { years } = withYear([
      ...days('2024-02-28', '2024-03-01', () => 1),
      ...days('2025-02-28', '2025-03-01', () => 2),
    ]);

    expect(valuesOf(years, 2024)?.slice(58, 61)).toEqual([1, 1, 1]);
    expect(valuesOf(years, 2025)?.slice(58, 61)).toEqual([2, null, 2]);
  });

  it('should keep days without an observation as null and never interpolate', () => {
    const { years } = withYear(
      days('2024-01-01', '2024-01-07', (date) => Number(date.slice(8)), 2),
    );
    const values = valuesOf(years, 2024) ?? [];

    expect(values.slice(0, 7)).toEqual([1, null, 3, null, 5, null, 7]);
    expect(values.slice(7).every((value) => value === null)).toBe(true);
  });

  it('should show the climatology of a common year in the slots: DOY 60 for 29 February and 1 March', () => {
    const { climatology } = arctic(days('2024-10-26', '2026-12-01'));

    expect(climatology[0]).toBe(CLIMATOLOGY[0]);
    expect(climatology[58]).toBe(CLIMATOLOGY[58]);
    expect(climatology[59]).toBe(CLIMATOLOGY[59]);
    expect(climatology[60]).toBe(CLIMATOLOGY[59]);
    expect(climatology[61]).toBe(CLIMATOLOGY[60]);
    expect(climatology[365]).toBe(CLIMATOLOGY[364]);
  });

  it('should give each day the climatology of its own day of the year', () => {
    const common = withYear(days('2025-02-27', '2025-03-02')).recent;
    const leap = withYear(days('2024-02-27', '2024-03-02')).recent;

    // DOY 60 is 1 March in a common year and 29 February in a leap year.
    expect(common.find(({ date }) => date === '2025-03-01')?.climatology).toBe(CLIMATOLOGY[59]);
    expect(leap.find(({ date }) => date === '2024-02-29')?.climatology).toBe(CLIMATOLOGY[59]);
    expect(leap.find(({ date }) => date === '2024-03-01')?.climatology).toBe(CLIMATOLOGY[60]);
    expect(leap.at(-1)?.climatology).toBe(CLIMATOLOGY[61]);
  });

  it('should name the latest day and the lowest day of the series', () => {
    const { latest, record } = withYear(
      days('2025-01-01', '2025-12-01', (date) => (date === '2025-09-16' ? 3.34 : 10)),
    );

    expect(latest).toEqual({ date: '2025-12-01', extent: 10, climatology: CLIMATOLOGY[334] });
    expect(record).toEqual({ date: '2025-09-16', extent: 3.34, climatology: CLIMATOLOGY[258] });
  });

  it('should name the most recent date when the lowest extent is tied', () => {
    const { record } = arctic(
      days('2024-01-01', '2025-12-01', (date) =>
        date === '2024-09-10' || date === '2025-09-12' ? 3 : 10,
      ),
    );

    expect(record.date).toBe('2025-09-12');
  });

  it('should list the days of the last 90 days only, ending on the latest', () => {
    const { recent } = withYear(days('2025-01-01', '2025-12-01'));

    expect(recent).toHaveLength(90);
    expect(recent[0].date).toBe('2025-09-03');
    expect(recent.at(-1)?.date).toBe('2025-12-01');
  });

  it('should list only the observed days of the 90-day window', () => {
    const { recent } = withYear(days('2025-01-01', '2025-12-01', () => 10, 2));

    expect(recent.length).toBeLessThan(90);
    expect(recent.every(({ date }) => date >= '2025-09-03')).toBe(true);
  });

  describe('complete years', () => {
    it('should cover the years with all 12 months before the year of the latest day', () => {
      const { annual } = arctic([
        ...days('2023-10-26', '2025-12-31', (date) => Number(date.slice(5, 7)) + 1),
        ...days('2026-01-01', '2026-12-01'),
      ]);

      expect(annual.startYear).toBe(2024);
      expect(annual.endYear).toBe(2025);
      expect(annual.minimum).toEqual([2, 2]);
      expect(annual.maximum).toEqual([13, 13]);
    });

    it('should take the minimum and the maximum of the daily values of the year', () => {
      const { annual } = arctic([
        ...days('2024-01-01', '2024-12-31', (date) =>
          date === '2024-03-05' ? 16.4 : date === '2024-09-14' ? 4.2 : 9,
        ),
        ...days('2025-01-01', '2025-01-05'),
      ]);

      expect(annual).toMatchObject({
        startYear: 2024,
        endYear: 2024,
        minimum: [4.2],
        maximum: [16.4],
      });
    });

    it('should treat the year of a latest day on 31 December as complete', () => {
      const { annual } = arctic(days('2024-01-01', '2026-12-31'));

      expect(annual.endYear).toBe(2026);
    });

    it('should not complete a year whose latest day is before 31 December', () => {
      const { annual } = arctic(days('2024-01-01', '2026-12-30'));

      expect(annual.endYear).toBe(2025);
    });

    it('should leave a year without an observation in some month as null', () => {
      const { annual } = arctic([
        ...days('2021-01-01', '2021-12-31'),
        ...days('2022-01-01', '2022-12-31').filter(({ date }) => !date.startsWith('2022-06')),
        ...days('2023-01-01', '2023-12-31'),
        ...days('2024-01-01', '2024-01-10'),
      ]);

      expect(annual).toMatchObject({ startYear: 2021, endYear: 2023 });
      expect(annual.minimum).toEqual([10, null, 10]);
      expect(annual.maximum).toEqual([10, null, 10]);
    });

    it('should fail when no year is complete', () => {
      expect(() => buildSeaIceData(seaIce(days('2025-10-26', '2026-12-01')))).toThrow(
        ProviderDataError,
      );
    });
  });

  describe('September means', () => {
    const extent = (date: string): number => (date.startsWith('2025-09') ? 5 : 10);

    it('should average the daily extents of September once the series has reached October', () => {
      const { september } = arctic(days('2024-01-01', '2025-12-01', extent));

      expect(september).toMatchObject({ startYear: 2024, endYear: 2025 });
      expect(september.mean).toEqual([10, 5]);
    });

    it('should round the mean to 3 decimals', () => {
      const { september } = withYear(
        days('2024-09-01', '2024-10-01', (date) => (date === '2024-09-01' ? 1 : 2)),
      );

      expect(september.mean.at(-1)).toBe(1.967);
    });

    it('should accept the 15 values of an every-other-day September', () => {
      const { september } = withYear(days('2024-09-02', '2024-10-02', () => 7, 2));

      expect(september.mean.at(-1)).toBe(7);
    });

    it('should be null with fewer than 14 daily values', () => {
      const { september } = withYear([
        ...days('2024-09-01', '2024-09-13'),
        ...days('2024-10-01', '2024-10-02'),
      ]);

      expect(september.mean.at(-1)).toBeNull();
    });

    it('should be null when there is no observation after 30 September', () => {
      const { september } = withYear(days('2024-08-01', '2024-09-30', extent));

      expect(september.mean.at(-1)).toBeNull();
    });

    it('should be null for a year without a September, in the range of the series', () => {
      const { september } = arctic(days('2024-10-26', '2026-12-01'));

      expect(september).toMatchObject({ startYear: 2024, endYear: 2026 });
      expect(september.mean[0]).toBeNull();
      expect(september.mean[1]).toBe(10);
    });
  });

  it('should span the two hemispheres from the earliest start to the latest day', () => {
    const { data } = buildSeaIceData(
      seaIce(days('2023-12-01', '2025-12-01'), days('2024-01-01', '2026-03-01')),
    );

    expect(data.startYear).toBe(2023);
    expect(data.endYear).toBe(2026);
    expect(data.latestDate).toBe('2026-03-01');
    expect(data.hemispheres[0].latest.date).toBe('2025-12-01');
    expect(data.hemispheres[1].latest.date).toBe('2026-03-01');
    expect(data.hemispheres[0].years.map(({ year }) => year)).toEqual([2023, 2024, 2025, 2026]);
  });
});
