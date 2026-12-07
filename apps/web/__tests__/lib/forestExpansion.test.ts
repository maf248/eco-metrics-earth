import {
  buildCountryPeriodRows,
  buildExpansionRows,
  defaultExpansionCountry,
  expansionPeriodOptions,
  expansionUnit,
  formatExpansionValue,
  naturalExpansion,
  scaleExpansion,
  topExpansionRows,
} from '@/lib/forestExpansion';

import { EXPANSION } from '../fixtures/reforestation';

const LATEST = 4;
const BRAZIL_2010 = 2;

describe('forest expansion derivations', () => {
  it('should derive natural expansion as expansion minus afforestation', () => {
    expect(naturalExpansion(3_000_000, 2_000_000)).toBe(1_000_000);
    expect(naturalExpansion(500, 500)).toBe(0);
  });

  it('should return null, never clamp, when the difference is negative', () => {
    expect(naturalExpansion(400, 500)).toBeNull();
  });

  it('should return null when either value is missing', () => {
    expect(naturalExpansion(null, 5)).toBeNull();
    expect(naturalExpansion(5, null)).toBeNull();
    expect(naturalExpansion(undefined, undefined)).toBeNull();
  });

  it('should list the periods latest first with their ids as labels', () => {
    expect(expansionPeriodOptions(EXPANSION.periods).map(({ label }) => label)).toEqual([
      '2020-2025',
      '2015-2020',
      '2010-2015',
      '2000-2010',
      '1990-2000',
    ]);
    expect(expansionPeriodOptions(EXPANSION.periods)[0].value).toBe(LATEST);
  });

  it('should list only countries with an expansion in the period', () => {
    const rows = buildExpansionRows(EXPANSION.entities, 0);

    expect(rows.map(({ code }) => code)).toEqual(['CHN', 'IND', 'BRA']);
  });

  it('should keep a reported zero as zero', () => {
    const rows = buildExpansionRows(EXPANSION.entities, BRAZIL_2010);

    expect(rows.find(({ code }) => code === 'BRA')?.expansion).toBe(0);
  });

  it('should mark an expansion without afforestation as unsplit with no natural part', () => {
    const rows = buildExpansionRows(EXPANSION.entities, 3);
    const luxembourg = rows.find(({ code }) => code === 'LUX');

    expect(luxembourg).toMatchObject({ unsplit: true, afforestation: null, natural: null });
  });

  it('should derive a null natural expansion for a negative difference', () => {
    const rows = buildExpansionRows(EXPANSION.entities, BRAZIL_2010);

    expect(rows.find(({ code }) => code === 'LUX')).toMatchObject({
      afforestation: 500,
      natural: null,
    });
  });

  it('should rank the countries of a period by expansion', () => {
    const rows = buildExpansionRows(EXPANSION.entities, 1);

    expect(rows.map(({ code, rank }) => [code, rank])).toEqual([
      ['CHN', 1],
      ['IND', 2],
      ['BRA', 3],
    ]);
    expect(buildExpansionRows(EXPANSION.entities, 3).map(({ code }) => code)).toEqual([
      'CHN',
      'IND',
      'LUX',
      'BRA',
    ]);
  });

  it('should rank ties together and skip the next rank', () => {
    const entities = [
      { ...EXPANSION.entities[0], name: 'A', expansion: [10, 0, 0, 0, 0] },
      { ...EXPANSION.entities[0], name: 'B', code: 'BBB', expansion: [10, 0, 0, 0, 0] },
      { ...EXPANSION.entities[0], name: 'C', code: 'CCC', expansion: [5, 0, 0, 0, 0] },
    ];

    expect(buildExpansionRows(entities, 0).map(({ rank }) => rank)).toEqual([1, 1, 3]);
  });

  it('should sort by natural expansion with missing values last and no rank skipped for them', () => {
    const rows = buildExpansionRows(EXPANSION.entities, BRAZIL_2010, {
      key: 'natural',
      order: 'descending',
    });

    expect(rows[rows.length - 1].natural).toBeNull();
  });

  it('should sort by name and number the positions', () => {
    const rows = buildExpansionRows(EXPANSION.entities, 0, { key: 'name', order: 'ascending' });

    expect(rows.map(({ name, rank }) => [name, rank])).toEqual([
      ['Brazil', 1],
      ['China', 2],
      ['India', 3],
    ]);
  });

  it('should keep the top of the ranking to the size asked', () => {
    expect(topExpansionRows(EXPANSION.entities, 0, 2).map(({ code }) => code)).toEqual([
      'CHN',
      'IND',
    ]);
    expect(topExpansionRows(EXPANSION.entities, 0)).toHaveLength(3);
  });

  it('should default the country selector to the largest of the latest period', () => {
    expect(defaultExpansionCountry(EXPANSION)).toBe('CHN');
  });

  it('should choose the axis unit and scale values', () => {
    expect(expansionUnit([2_000_000, null])).toBe('million');
    expect(expansionUnit([850_000, null])).toBe('thousand');
    expect(scaleExpansion([2_000_000, null], 'million')).toEqual([2, null]);
    expect(scaleExpansion([850_000], 'thousand')).toEqual([850]);
  });

  it('should format values in the unit, with a decimal below 10 thousand hectares', () => {
    expect(formatExpansionValue(1_250_000, 'million')).toBe('1.25');
    expect(formatExpansionValue(850_000, 'thousand')).toBe('850');
    expect(formatExpansionValue(410_000, 'thousand')).toBe('410');
    expect(formatExpansionValue(410, 'thousand')).toBe('0.4');
    expect(formatExpansionValue(0, 'thousand')).toBe('0');
  });

  it('should build one country across the five periods', () => {
    const rows = buildCountryPeriodRows(EXPANSION.entities[2], EXPANSION.periods);

    expect(rows.map(({ period }) => period)).toEqual([
      '1990-2000',
      '2000-2010',
      '2010-2015',
      '2015-2020',
      '2020-2025',
    ]);
    expect(rows[0]).toMatchObject({ expansion: null, natural: null });
    expect(rows[3]).toMatchObject({ expansion: 400, afforestation: null });
    expect(rows[4]).toMatchObject({ natural: 200, deforestation: null });
  });
});
