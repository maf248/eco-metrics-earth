import { formatDayMonthYear } from '@/lib/oceanHealthKeyFigures';
import {
  climatologyOfDate,
  completeYearNote,
  firstObservationDate,
  formatExtent,
  formatExtentProse,
  formatExtentDifference,
  hemisphereOf,
  latestDaySentence,
  recentDaysNewestFirst,
  recentDaysNote,
  recordSentence,
  seaIceAverageLabel,
  seaIceHighlights,
  seaIceLineKey,
  septemberMeansForAnnualYears,
  valuesOfYear,
} from '@/lib/seaIce';

import { SEA_ICE } from '../fixtures/glacierMelting';

const arctic = hemisphereOf(SEA_ICE, 'arctic');
const antarctic = hemisphereOf(SEA_ICE, 'antarctic');

describe('sea ice helpers', () => {
  it('should find both hemispheres and fail on a missing one', () => {
    expect(antarctic.id).toBe('antarctic');
    expect(() => hemisphereOf({ ...SEA_ICE, hemispheres: [] }, 'arctic')).toThrow(
      'Sea ice payload has no arctic hemisphere',
    );
  });

  it('should format extents and differences with three decimals and a real minus sign', () => {
    expect(formatExtent(3.4)).toBe('3.400');
    expect(formatExtentDifference(-0.12)).toBe('−0.120');
    expect(formatExtentDifference(0.045)).toBe('+0.045');
    expect(formatDayMonthYear('2012-09-16', 'long')).toBe('16 September 2012');
  });

  it('should read the values of a year and return none for a missing one', () => {
    expect(valuesOfYear(arctic, 2012)).toHaveLength(366);
    expect(valuesOfYear(arctic, 1900)).toEqual([]);
  });

  it('should name the 1981–2010 average and the line key', () => {
    expect(seaIceAverageLabel(SEA_ICE)).toBe('1981–2010 average');
    expect(seaIceLineKey(SEA_ICE, arctic)).toContain('dashed line is the 1981–2010 average');
  });

  it('should highlight 2026 and the record year 2012 in the Arctic', () => {
    const { latest, record } = seaIceHighlights(SEA_ICE, arctic);

    expect(latest).toEqual({ year: 2026, name: '2026 (latest year)' });
    expect(record).toEqual({ year: 2012, name: '2012 (record low)' });
  });

  it('should highlight 2026 and the record year 2023 in the Antarctic', () => {
    const { latest, record } = seaIceHighlights(SEA_ICE, antarctic);

    expect(latest.year).toBe(2026);
    expect(record?.year).toBe(2023);
  });

  it('should draw one line when the record is in the latest year', () => {
    const same = seaIceHighlights(
      { endYear: 2012 },
      { record: { ...arctic.record, date: '2012-09-16' } },
    );

    expect(same.record).toBeUndefined();
    expect(same.latest.name).toBe('2012 (latest year and record low)');
    expect(
      seaIceLineKey(
        { ...SEA_ICE, endYear: 2012 },
        { ...arctic, record: { ...arctic.record, date: '2012-09-16' } },
      ),
    ).toContain('The highlighted line is 2012');
  });

  it('should list the recent days newest first, with an accurate note', () => {
    const days = recentDaysNewestFirst(arctic);

    expect(days[0].date).toBe(arctic.latest.date);
    expect(days.length).toBeLessThanOrEqual(90);
    expect(days[0].date > days[days.length - 1].date).toBe(true);
    expect(recentDaysNote()).toBe('Showing the most recent 90 days');
  });

  it('should give a table row the same average as the chart line for that date', () => {
    for (const day of recentDaysNewestFirst(arctic)) {
      expect(day.climatology).toBe(climatologyOfDate(arctic, day.date));
    }
    // 1 March sits on slot 60 in every year; 29 February has its own slot.
    expect(climatologyOfDate(arctic, '2026-03-01')).toBe(arctic.climatology[60]);
    expect(climatologyOfDate(arctic, '2024-02-29')).toBe(arctic.climatology[59]);
  });

  it('should state the record with its extent and long date', () => {
    expect(recordSentence(SEA_ICE, arctic)).toBe(
      `${formatExtentProse(arctic.record.extent)} million km² on 16 September 2012`,
    );
  });

  it('should describe the latest day against the average of that day, dated and never "today"', () => {
    const sentence = latestDaySentence(SEA_ICE, arctic);

    expect(sentence).toContain(formatDayMonthYear(arctic.latest.date, 'long'));
    expect(sentence).toContain('10.04 million km², 1.80 million km² below the 1981–2010 average');
    expect(sentence).toMatch(/million km² (below|above) the 1981–2010 average for that day\.$/);
    expect(sentence).not.toMatch(/today/i);
  });

  it('should say "the same as" when the extent equals the average', () => {
    const level = {
      ...arctic,
      latest: { ...arctic.latest, extent: climatologyOfDate(arctic, arctic.latest.date) },
    };

    expect(latestDaySentence(SEA_ICE, level)).toMatch(/million km², the same as the 1981–2010/);
  });

  it('should find the first observation of the series', () => {
    const first = { ...SEA_ICE.hemispheres[0].years[0], values: Array(366).fill(null) };
    first.values[299] = 11.5;
    const data = {
      ...SEA_ICE,
      hemispheres: [
        { ...SEA_ICE.hemispheres[0], years: [first, ...SEA_ICE.hemispheres[0].years.slice(1)] },
      ],
    };

    expect(first.year).toBe(1978);
    expect(firstObservationDate(data)).toBe('1978-10-26');
  });

  it('should note that the current year is not complete, with the data end date', () => {
    expect(completeYearNote(SEA_ICE, arctic)).toContain(
      '; 2026 is not complete yet (data to 1 December 2026).',
    );
    expect(completeYearNote(SEA_ICE, arctic)).toMatch(
      /^Each year's minimum and maximum are its lowest and highest daily extent\. Only complete years are shown, 1979 to 2025;/,
    );
    expect(completeYearNote({ ...SEA_ICE, endYear: arctic.annual.endYear }, arctic)).not.toContain(
      'not complete',
    );
  });

  it('should align the September means with the years of the extremes', () => {
    expect(septemberMeansForAnnualYears(arctic)).toHaveLength(arctic.annual.minimum.length);
  });
});
