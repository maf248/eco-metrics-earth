import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';

import { ProviderDataError } from '../../../common/errors/provider-error';

import {
  FAOSTAT_AREA_CODES_HEADER,
  FAOSTAT_AREA_CODE_NAMES,
  FAOSTAT_AREA_ELEMENT,
  FAOSTAT_AREA_TO_ISO3,
  FAOSTAT_COLUMN_COUNT,
  FAOSTAT_HEADER,
  FAOSTAT_ITEMS,
  FAOSTAT_MIN_COUNTRIES,
  FAOSTAT_MIN_WORLD_YEARS,
  FAOSTAT_UNIT,
  FAOSTAT_WORLD_AREA_CODE,
  FAOSTAT_WORLD_TOLERANCE,
} from './faostat.constants';

/** Planted and naturally regenerating forest of one entity, in thousand hectares by year. */
export interface FaostatEntityRows {
  /** ISO 3166-1 alpha-3, or `OWID_WRL` for the World. */
  code: string;
  /** Year to thousand hectares: a plain object, so a cached copy survives serialization. */
  planted: Record<number, number>;
  natural: Record<number, number>;
}

/** The kept rows of the file: the World and every mapped country, nothing else. */
export interface FaostatRows {
  entities: FaostatEntityRows[];
}

/** Column positions of a data line. */
const COLUMN = {
  areaCode: 0,
  item: 4,
  element: 6,
  year: 8,
  unit: 9,
  value: 10,
} as const;

const WANTED_ITEMS: readonly string[] = Object.values(FAOSTAT_ITEMS);
const WANTED_MARKERS = WANTED_ITEMS.map((item) => `"${item}"`);
const INTEGER_PATTERN = /^\d+$/;
const MIN_YEAR = 1900;
const MAX_YEAR = 2100;

/** Splits one CSV line into cells; a quoted cell may hold commas and doubled quotes. */
export function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    if (quoted) {
      if (char === '"' && line[index + 1] === '"') {
        cell += '"';
        index++;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      cells.push(cell);
      cell = '';
    } else {
      cell += char;
    }
  }
  if (quoted) {
    throw new ProviderDataError('FAOSTAT line has an unclosed quote');
  }
  cells.push(cell);
  return cells;
}

interface RawSeries {
  planted: Map<number, number>;
  natural: Map<number, number>;
  forest: Map<number, number>;
}

/**
 * Reads the normalized CSV as it arrives, in pieces of any size, and keeps only the rows of the
 * three items with the element `Area`. Every other line is skipped by a plain substring test, so
 * the 50 MB file is never held in memory nor split into 420,000 cell arrays. `finish` applies the
 * checks of the whole file.
 */
export class FaostatCsvReader {
  /** `minCountries` is a parameter only so a trimmed test fixture can lower it. */
  constructor(private readonly minCountries: number = FAOSTAT_MIN_COUNTRIES) {}

  private pending = '';
  private lineNumber = 0;
  private readonly seen = new Set<string>();
  private readonly byArea = new Map<number, RawSeries>();

  /** Feeds the next piece of text. */
  push(text: string): void {
    this.pending += text;
    let start = 0;
    for (
      let end = this.pending.indexOf('\n', start);
      end !== -1;
      end = this.pending.indexOf('\n', start)
    ) {
      this.line(this.pending.slice(start, end));
      start = end + 1;
    }
    this.pending = this.pending.slice(start);
  }

  /** Ends the input and returns the kept rows, or throws `ProviderDataError` for a bad file. */
  finish(): FaostatRows {
    if (this.pending.trim() !== '') {
      this.line(this.pending);
    }
    this.pending = '';
    if (this.lineNumber === 0) {
      throw new ProviderDataError('FAOSTAT file is empty');
    }
    return this.assemble();
  }

  private line(raw: string): void {
    const line = raw.endsWith('\r') ? raw.slice(0, -1) : raw;
    this.lineNumber++;

    if (this.lineNumber === 1) {
      if (line.replace(/^\uFEFF/, '') !== FAOSTAT_HEADER) {
        throw new ProviderDataError(`FAOSTAT header "${line}" is not "${FAOSTAT_HEADER}"`);
      }
      return;
    }
    if (!WANTED_MARKERS.some((marker) => line.includes(marker))) {
      return;
    }

    const cells = splitCsvLine(line);
    const where = `FAOSTAT line ${this.lineNumber}`;
    if (cells.length !== FAOSTAT_COLUMN_COUNT) {
      throw new ProviderDataError(
        `${where}: expected ${FAOSTAT_COLUMN_COUNT} columns, got ${cells.length}`,
      );
    }
    if (
      cells[COLUMN.element] !== FAOSTAT_AREA_ELEMENT ||
      !WANTED_ITEMS.includes(cells[COLUMN.item])
    ) {
      return;
    }
    this.row(cells, where);
  }

  private row(cells: string[], where: string): void {
    if (cells[COLUMN.unit] !== FAOSTAT_UNIT) {
      throw new ProviderDataError(
        `${where}: unit "${cells[COLUMN.unit]}" of ${cells[COLUMN.item]} is not "${FAOSTAT_UNIT}"`,
      );
    }
    if (!INTEGER_PATTERN.test(cells[COLUMN.areaCode])) {
      throw new ProviderDataError(
        `${where}: area code "${cells[COLUMN.areaCode]}" is not a number`,
      );
    }
    const areaCode = Number(cells[COLUMN.areaCode]);
    const year = Number(cells[COLUMN.year]);
    if (!INTEGER_PATTERN.test(cells[COLUMN.year]) || year < MIN_YEAR || year > MAX_YEAR) {
      throw new ProviderDataError(`${where}: year "${cells[COLUMN.year]}" is not a year`);
    }

    const key = `${areaCode}|${cells[COLUMN.item]}|${year}`;
    if (this.seen.has(key)) {
      throw new ProviderDataError(
        `${where}: ${cells[COLUMN.item]} of area ${areaCode} repeats the year ${year}`,
      );
    }
    this.seen.add(key);

    // A blank value is a year the FAO reports nothing for: no value, not an error.
    const raw = cells[COLUMN.value];
    if (raw.trim() === '') {
      return;
    }
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) {
      throw new ProviderDataError(`${where}: value "${raw}" is not a finite, non-negative number`);
    }

    if (!Object.hasOwn(FAOSTAT_AREA_TO_ISO3, areaCode)) {
      return;
    }
    const series = this.seriesOf(areaCode);
    const item = cells[COLUMN.item];
    const target =
      item === FAOSTAT_ITEMS.planted
        ? series.planted
        : item === FAOSTAT_ITEMS.natural
          ? series.natural
          : series.forest;
    target.set(year, value);
  }

  private seriesOf(areaCode: number): RawSeries {
    let series = this.byArea.get(areaCode);
    if (series === undefined) {
      series = { planted: new Map(), natural: new Map(), forest: new Map() };
      this.byArea.set(areaCode, series);
    }
    return series;
  }

  private assemble(): FaostatRows {
    const world = this.byArea.get(FAOSTAT_WORLD_AREA_CODE);
    if (world === undefined) {
      throw new ProviderDataError('FAOSTAT file has no World rows');
    }
    assertWorld(world);

    const entities: FaostatEntityRows[] = [];
    for (const [areaCode, series] of this.byArea) {
      if (series.planted.size > 0 || series.natural.size > 0) {
        entities.push({
          code: FAOSTAT_AREA_TO_ISO3[areaCode],
          planted: Object.fromEntries(series.planted),
          natural: Object.fromEntries(series.natural),
        });
      }
    }

    const countries = entities.filter(({ code }) => code !== WORLD_ENTITY_CODE).length;
    if (countries < this.minCountries) {
      throw new ProviderDataError(
        `FAOSTAT file has ${countries} countries with data, fewer than ${this.minCountries}`,
      );
    }
    return { entities };
  }
}

/**
 * The World needs at least 30 years of both components, and planted plus natural must match the
 * World forest land within 1% in every year they all exist. This check is for the World only:
 * single countries may not add up (up to 4% apart in the real file).
 */
function assertWorld({ planted, natural, forest }: RawSeries): void {
  const years = [...planted.keys()].filter((year) => natural.has(year));
  if (years.length < FAOSTAT_MIN_WORLD_YEARS) {
    throw new ProviderDataError(
      `FAOSTAT World has ${years.length} years with both components, fewer than ${FAOSTAT_MIN_WORLD_YEARS}`,
    );
  }
  for (const year of years) {
    const total = forest.get(year);
    if (total === undefined || total <= 0) {
      throw new ProviderDataError(`FAOSTAT World has no forest land for ${year}`);
    }
    const sum = (planted.get(year) as number) + (natural.get(year) as number);
    if (Math.abs(sum - total) / total > FAOSTAT_WORLD_TOLERANCE) {
      throw new ProviderDataError(
        `FAOSTAT World ${year}: planted plus natural (${sum}) is more than ` +
          `${FAOSTAT_WORLD_TOLERANCE * 100}% away from forest land (${total})`,
      );
    }
  }
}

/** Parses a whole data CSV at once: the reader without the streaming. */
export function parseFaostatCsv(csv: string, minCountries?: number): FaostatRows {
  const reader = new FaostatCsvReader(minCountries);
  reader.push(csv);
  return reader.finish();
}

/**
 * Checks `Inputs_LandUse_E_AreaCodes.csv` against the area table: the exact header, and every
 * mapped code that the file lists must still carry the name the table was built from. A reused
 * code (another area under a known number) is a changed layout. Codes the file does not list are
 * not an error: the data file decides which areas have values.
 */
export function assertAreaCodes(csv: string): void {
  const lines = csv.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines[0]?.replace(/^\uFEFF/, '') !== FAOSTAT_AREA_CODES_HEADER) {
    throw new ProviderDataError(
      `FAOSTAT area codes header "${lines[0] ?? ''}" is not "${FAOSTAT_AREA_CODES_HEADER}"`,
    );
  }
  const names = new Map<number, string>();
  for (const line of lines.slice(1)) {
    const [code, , ...name] = line.split(',');
    if (!INTEGER_PATTERN.test(code)) {
      throw new ProviderDataError(`FAOSTAT area codes line "${line}" has no area code`);
    }
    names.set(Number(code), name.join(','));
  }
  if (!names.has(FAOSTAT_WORLD_AREA_CODE)) {
    throw new ProviderDataError('FAOSTAT area codes do not list the World');
  }
  for (const [code, expected] of Object.entries(FAOSTAT_AREA_CODE_NAMES)) {
    const actual = names.get(Number(code));
    if (actual !== undefined && actual !== expected) {
      throw new ProviderDataError(
        `FAOSTAT area ${code} is "${actual}" in the area codes, expected "${expected}"`,
      );
    }
  }
}
