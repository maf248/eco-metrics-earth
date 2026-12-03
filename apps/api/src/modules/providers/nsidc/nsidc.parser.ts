import { ProviderDataError } from '../../../common/errors/provider-error';
import { isIsoCalendarDate, parseFiniteNumber } from '../../../common/parsing/csv-cells';

import {
  NSIDC_CLIMATOLOGY_ROWS,
  NSIDC_DAILY_HEADER,
  NSIDC_MISSING_EXTENT,
} from './nsidc.constants';

/** One observed day of the daily file. */
export interface NsidcDailyRow {
  /** ISO 8601 calendar date (`YYYY-MM-DD`). */
  date: string;
  /** Extent in million km2, at the source's 3 decimals. */
  extent: number;
}

/** The climatology: the baseline years and the average extent of each of the 366 days of the year. */
export interface NsidcClimatology {
  baseline: { startYear: number; endYear: number };
  /**
   * Index `n - 1` is the file's `DOY` n. NSIDC's `DOY` is the plain day of the year, so DOY 60 is
   * 29 February in a leap year and 1 March in any other year (see the sea ice service, which aligns it to calendar-day slots).
   */
  averages: number[];
}

/** Columns of a daily line that are read: the last one is a quoted list that contains commas. */
const DAILY_CELLS = 5;

function splitDailyLine(line: string): string[] {
  const cells: string[] = [];
  let start = 0;
  for (let index = 0; index < DAILY_CELLS; index++) {
    const comma = line.indexOf(',', start);
    if (comma === -1) {
      return cells;
    }
    cells.push(line.slice(start, comma).trim());
    start = comma + 1;
  }
  return cells;
}

/**
 * Parses a Sea Ice Index daily extent CSV. Two header lines are skipped (the first is validated);
 * each data line is cut at its first five commas only; cells are trimmed; blank lines, a trailing
 * newline and CRLF are accepted; `-9999` is a missing observation and its row is left out; the
 * `Missing` column is read and ignored. Dates must be real, ascending and unique; gaps are fine.
 * Anything else throws `ProviderDataError`.
 */
export function parseNsidcDailyCsv(csv: string): NsidcDailyRow[] {
  const lines = csv.split(/\r?\n/);

  if (lines[0].replace(/\s+/g, '') !== NSIDC_DAILY_HEADER) {
    throw new ProviderDataError(`NSIDC daily header "${lines[0].trim()}" is not as expected`);
  }

  const rows: NsidcDailyRow[] = [];
  let previous = '';

  // Line 1 is the header and line 2 the units line.
  for (let i = 2; i < lines.length; i++) {
    if (lines[i].trim() === '') {
      continue;
    }
    const where = `NSIDC daily line ${i + 1}`;
    const cells = splitDailyLine(lines[i]);
    if (cells.length < DAILY_CELLS) {
      throw new ProviderDataError(`${where}: expected at least ${DAILY_CELLS} columns`);
    }

    const [year, month, day, extentCell, missingCell] = cells;
    const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    if (!isIsoCalendarDate(date)) {
      throw new ProviderDataError(`${where}: "${year}-${month}-${day}" is not a calendar date`);
    }
    if (date <= previous) {
      throw new ProviderDataError(`${where}: ${date} does not come after ${previous}`);
    }
    previous = date;

    const extent = parseFiniteNumber(extentCell, `${where}: extent`);
    parseFiniteNumber(missingCell, `${where}: missing`);
    if (extent === NSIDC_MISSING_EXTENT) {
      continue;
    }
    if (extent < 0) {
      throw new ProviderDataError(`${where}: the extent ${extent} is negative`);
    }
    rows.push({ date, extent });
  }

  if (rows.length === 0) {
    throw new ProviderDataError('NSIDC daily file has no observations');
  }

  return rows;
}

const BASELINE_PATTERN = /^std Years\s*=\s*(\d{4})-(\d{4})\s*$/;

/**
 * Parses a Sea Ice Index climatology CSV: the first line `std Years = <start>-<end>` gives the
 * baseline, the second is the column header (`DOY`, `Average Extent`, ...), then exactly 366 rows
 * with `DOY` 1 to 366 in order. Only the average is kept. Anything else throws `ProviderDataError`.
 */
export function parseNsidcClimatologyCsv(csv: string): NsidcClimatology {
  const lines = csv.split(/\r?\n/);

  const baseline = BASELINE_PATTERN.exec(lines[0]);
  if (baseline === null || Number(baseline[1]) > Number(baseline[2])) {
    throw new ProviderDataError(
      `NSIDC climatology first line "${lines[0].trim()}" is not a baseline`,
    );
  }

  const header = (lines[1] ?? '').split(',').map((cell) => cell.trim());
  if (header[0] !== 'DOY' || header[1] !== 'Average Extent') {
    throw new ProviderDataError(
      `NSIDC climatology header "${(lines[1] ?? '').trim()}" is not as expected`,
    );
  }

  const rows = lines.slice(2).filter((line) => line.trim() !== '');
  if (rows.length !== NSIDC_CLIMATOLOGY_ROWS) {
    throw new ProviderDataError(
      `NSIDC climatology has ${rows.length} rows, expected ${NSIDC_CLIMATOLOGY_ROWS}`,
    );
  }

  const averages = rows.map((line, index) => {
    const where = `NSIDC climatology line ${index + 3}`;
    const [doy, average] = line.split(',');
    if (parseFiniteNumber(doy, `${where}: DOY`) !== index + 1) {
      throw new ProviderDataError(`${where}: DOY "${doy.trim()}" is not ${index + 1}`);
    }
    const value = parseFiniteNumber(average ?? '', `${where}: average extent`);
    if (value <= 0) {
      throw new ProviderDataError(`${where}: the average extent ${value} is not positive`);
    }
    return value;
  });

  return {
    baseline: { startYear: Number(baseline[1]), endYear: Number(baseline[2]) },
    averages,
  };
}
