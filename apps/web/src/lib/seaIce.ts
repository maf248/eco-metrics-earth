import { climatologyLabel, nameHighlightedYears } from '@/lib/dailyOverlayChartOption';
import { MINUS_SIGN } from '@/lib/formatNumber';
import { formatDayMonthYear } from '@/lib/oceanHealthKeyFigures';
import type {
  SeaIceData,
  SeaIceDay,
  SeaIceHemisphere,
  SeaIceHemisphereId,
} from '@eco-metrics/shared';

export const SEA_ICE_HEMISPHERE_LABELS: Record<SeaIceHemisphereId, string> = {
  arctic: 'Arctic',
  antarctic: 'Antarctic',
};

const extentFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

const signedExtentFormatter = new Intl.NumberFormat('en-US', {
  signDisplay: 'exceptZero',
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});

/** An extent in million km2 with the source's three decimals: `4.810`. */
export function formatExtent(value: number): string {
  return extentFormatter.format(value);
}

const proseExtentFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** An extent in million km2 for running text, at two decimals: `4.81`. Tables keep three. */
export function formatExtentProse(value: number): string {
  return proseExtentFormatter.format(value);
}

/** The satellite record is every other day until this year (August 1987), daily after. */
export const SEA_ICE_EVERY_OTHER_DAY_UNTIL = 1987;

/** A difference of extents, signed with the real minus sign: `−0.120`, `+0.045`. */
export function formatExtentDifference(value: number): string {
  return signedExtentFormatter.format(value).replace('-', MINUS_SIGN);
}

/** The hemisphere of the payload, by id. The payload always carries both (the guard checks). */
export function hemisphereOf(data: SeaIceData, id: SeaIceHemisphereId): SeaIceHemisphere {
  const found = data.hemispheres.find((hemisphere) => hemisphere.id === id);
  if (!found) {
    throw new Error(`Sea ice payload has no ${id} hemisphere`);
  }
  return found;
}

/** The values of a year of the hemisphere (366 slots), or an empty series for a missing year. */
export function valuesOfYear(hemisphere: SeaIceHemisphere, year: number): (number | null)[] {
  return hemisphere.years.find((entry) => entry.year === year)?.values ?? [];
}

/** Title of the 1981-2010 average line, in the legend and the tooltip. */
export function seaIceAverageLabel({ baseline }: Pick<SeaIceData, 'baseline'>): string {
  return climatologyLabel({ baseline });
}

/** The two years drawn in a highlight color and the names their legend entries carry. */
export interface SeaIceHighlights {
  latest: { year: number; name: string };
  /** The year of the record low, or `undefined` when it is the latest year (drawn once). */
  record?: { year: number; name: string };
}

export function seaIceHighlights(
  data: Pick<SeaIceData, 'endYear'>,
  hemisphere: Pick<SeaIceHemisphere, 'record'>,
): SeaIceHighlights {
  const { current, record } = nameHighlightedYears(data.endYear, hemisphere.record.date, {
    current: 'latest year',
    record: 'record low',
    both: 'latest year and record low',
  });
  return { latest: current, record };
}

/** One sentence that says what the grey, highlighted and dashed lines of the overlay are. */
export function seaIceLineKey(data: SeaIceData, hemisphere: SeaIceHemisphere): string {
  const { latest, record } = seaIceHighlights(data, hemisphere);
  const average = seaIceAverageLabel(data);
  const highlighted = record
    ? `The highlighted lines are ${latest.year}, the latest year, and ${record.year}, the year of the lowest daily extent`
    : `The highlighted line is ${latest.year}, the latest year and also the year of the lowest daily extent`;
  return (
    `Each grey line is one earlier year since ${data.startYear}; days without a measurement are ` +
    `bridged on the grey lines only, never on the highlighted ones. ${highlighted}, and the ` +
    `dashed line is the ${average}.`
  );
}

/** Cumulative days before each month in a leap year: slot of `month`-`day` is `offset + day - 1`. */
const LEAP_YEAR_MONTH_OFFSETS = [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335];

/** Slot of an ISO date on the chart's calendar-day axis (a leap year's day, 1 March is 60). */
function slotOfDate(date: string): number {
  return LEAP_YEAR_MONTH_OFFSETS[Number(date.slice(5, 7)) - 1] + Number(date.slice(8, 10)) - 1;
}

/**
 * ISO date of the first observation of the series: the first non-null slot of the earliest year
 * that has one, in either hemisphere. A slot is a leap-year day, which in the first (common) year
 * of the record is the same calendar date; 29 February is never observed in a common year.
 */
export function firstObservationDate(data: SeaIceData): string | undefined {
  const dates: string[] = [];
  for (const { years } of data.hemispheres) {
    for (const { year, values } of years) {
      const slot = values.findIndex((value) => value !== null);
      if (slot >= 0) {
        const day = new Date(Date.UTC(2024, 0, slot + 1)).toISOString().slice(5, 10);
        dates.push(`${year}-${day}`);
        break;
      }
    }
  }
  return dates.sort()[0];
}

/**
 * The 1981-2010 average of an ISO date, read from the same calendar-day slot the chart's dashed
 * line uses, so a table row and the chart always agree on a date. (The API's own per-day average
 * follows the date's day of the year, which differs by one day after February in a leap year.)
 */
export function climatologyOfDate(hemisphere: SeaIceHemisphere, date: string): number {
  return hemisphere.climatology[slotOfDate(date)] ?? hemisphere.latest.climatology;
}

/** The days of the table, newest first, with the average the chart shows for each date. */
export function recentDaysNewestFirst(hemisphere: SeaIceHemisphere): SeaIceDay[] {
  return [...hemisphere.recent]
    .reverse()
    .map((day) => ({ ...day, climatology: climatologyOfDate(hemisphere, day.date) }));
}

/**
 * One sentence on the latest day: its date, extent and how far it is from the average of the same
 * calendar day. Dated, never "today": the daily files lag by about a day.
 */
export function latestDaySentence(data: SeaIceData, hemisphere: SeaIceHemisphere): string {
  const { latest } = hemisphere;
  const difference = latest.extent - climatologyOfDate(hemisphere, latest.date);
  const gap = formatExtentProse(Math.abs(difference));
  const relation =
    Number(gap) === 0 ? 'the same as' : `${gap} ${data.unit} ${difference < 0 ? 'below' : 'above'}`;
  return (
    `Latest day, ${formatDayMonthYear(latest.date, 'long')}: ${formatExtentProse(latest.extent)} ` +
    `${data.unit}, ${relation} the ${seaIceAverageLabel(data)} for that day.`
  );
}

/** Length in calendar days of the window `recent` covers; mirrors `SEA_ICE_RECENT_DAYS` in the API. */
const SEA_ICE_RECENT_DAYS = 90;

/** The note above the table of days: the table lists the observed days of that window. */
export function recentDaysNote(): string {
  return `Showing the most recent ${SEA_ICE_RECENT_DAYS} days`;
}

/**
 * The sentence that names the last complete year of the extremes chart and says the current year
 * is left out until it is complete, with the data end date. Without a later year there is
 * nothing to say.
 */
export function completeYearNote(data: SeaIceData, hemisphere: SeaIceHemisphere): string {
  const { startYear, endYear } = hemisphere.annual;
  const base = `Each year's minimum and maximum are its lowest and highest daily extent. Only complete years are shown, ${startYear} to ${endYear}`;
  if (data.endYear <= endYear) {
    return `${base}.`;
  }
  return `${base}; ${data.endYear} is not complete yet (data to ${formatDayMonthYear(data.latestDate, 'long')}).`;
}

/** Date of the lowest daily extent of the hemisphere, for the sentence under the overlay. */
export function recordSentence(
  data: Pick<SeaIceData, 'unit'>,
  hemisphere: SeaIceHemisphere,
): string {
  const { record } = hemisphere;
  return `${formatExtentProse(record.extent)} ${data.unit} on ${formatDayMonthYear(record.date, 'long')}`;
}

/** The September means of the years the extremes cover (the series starts a year earlier). */
export function septemberMeansForAnnualYears(hemisphere: SeaIceHemisphere): (number | null)[] {
  const { annual, september } = hemisphere;
  const offset = annual.startYear - september.startYear;
  return annual.minimum.map((_, index) => september.mean[offset + index] ?? null);
}
