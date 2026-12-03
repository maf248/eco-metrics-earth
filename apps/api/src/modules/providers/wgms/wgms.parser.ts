import { ProviderDataError } from '../../../common/errors/provider-error';

import { WGMS_CUMULATIVE_TOLERANCE_MM, WGMS_HEADER, WGMS_REFERENCE_YEAR } from './wgms.constants';

/** One year of the reference glacier series, all whole numbers. */
export interface WgmsRow {
  year: number;
  /** Number of reference glaciers behind the year. */
  count: number;
  /** Mean annual mass balance, mm w.e. */
  annual: number;
  /** Cumulative mass balance relative to 1970, mm w.e. */
  cumulative: number;
}

const INTEGER_PATTERN = /^-?\d+$/;

function parseInteger(raw: string, where: string): number {
  if (!INTEGER_PATTERN.test(raw.trim())) {
    throw new ProviderDataError(`WGMS ${where} "${raw}" is not an integer`);
  }
  return Number(raw);
}

/**
 * Parses `mb_ref.csv`: the exact header, one integer row per year with unique, ascending,
 * contiguous years from 1970 or earlier, a cumulative column that is 0 in 1970 and adds the annual
 * value year by year (within 2 mm), and positive glacier counts. Anything else throws
 * `ProviderDataError`, so a changed file is a provider failure and the snapshot is served.
 */
export function parseWgmsCsv(csv: string): WgmsRow[] {
  const lines = csv.split(/\r?\n/).filter((line) => line.trim() !== '');

  if (lines[0]?.trim() !== WGMS_HEADER) {
    throw new ProviderDataError(`WGMS header "${lines[0] ?? ''}" is not "${WGMS_HEADER}"`);
  }

  const rows = lines.slice(1).map((line, index): WgmsRow => {
    const cells = line.split(',');
    const where = `line ${index + 2}`;
    if (cells.length !== 4) {
      throw new ProviderDataError(`WGMS ${where}: expected 4 columns, got ${cells.length}`);
    }
    const [year, count, annual, cumulative] = cells.map((cell, position) =>
      parseInteger(cell, `${where}: column ${position + 1}`),
    );
    if (count <= 0) {
      throw new ProviderDataError(`WGMS ${where}: the glacier count ${count} is not positive`);
    }
    return { year, count, annual, cumulative };
  });

  if (rows.length === 0) {
    throw new ProviderDataError('WGMS file has no data rows');
  }

  rows.forEach(({ year }, index) => {
    if (index > 0 && year !== rows[index - 1].year + 1) {
      throw new ProviderDataError(
        `WGMS years must be unique, ascending and contiguous: ${rows[index - 1].year} is followed by ${year}`,
      );
    }
  });

  const reference = rows.find(({ year }) => year === WGMS_REFERENCE_YEAR);
  if (reference === undefined) {
    throw new ProviderDataError(`WGMS file does not reach back to ${WGMS_REFERENCE_YEAR}`);
  }
  if (reference.cumulative !== 0) {
    throw new ProviderDataError(
      `WGMS cumulative value of ${WGMS_REFERENCE_YEAR} is ${reference.cumulative}, not 0`,
    );
  }

  rows.forEach((row, index) => {
    if (row.year <= WGMS_REFERENCE_YEAR) {
      return;
    }
    const expected = rows[index - 1].cumulative + row.annual;
    if (Math.abs(row.cumulative - expected) > WGMS_CUMULATIVE_TOLERANCE_MM) {
      throw new ProviderDataError(
        `WGMS ${row.year}: the cumulative value ${row.cumulative} is not the previous one plus the annual value (${expected})`,
      );
    }
  });

  return rows;
}
