import {
  buildTreeCoverRows,
  deriveTreeCoverSummary,
  formatSignedMegahectares,
  formatSignedThousandHectares,
  formatThousandHectaresText,
  isNetGainCountry,
  largestTreeCoverChanges,
  MIN_BASELINE_HECTARES,
} from '@/lib/treeCoverChange';

import { RESTORATION } from '../fixtures/reforestation';

const { countries } = RESTORATION.treeCoverChange;

describe('tree cover change derivations', () => {
  it('should define net gain as at least 100,000 ha in 2000 and a positive net change', () => {
    expect(MIN_BASELINE_HECTARES).toBe(100_000);
    expect(countries.filter(isNetGainCountry).map(({ code }) => code)).toEqual(['CHN', 'IND']);
  });

  it('should leave out a country under the baseline even with a gain', () => {
    const malta = countries.find(({ code }) => code === 'MLT');

    expect(malta?.net).toBeGreaterThan(0);
    expect(isNetGainCountry(malta as (typeof countries)[number])).toBe(false);
  });

  it('should leave out a country on the baseline with no net change', () => {
    const nauru = countries.find(({ code }) => code === 'NRU');

    expect(isNetGainCountry(nauru as (typeof countries)[number])).toBe(false);
  });

  it('should rank by net change, largest gain first, with competition ranks', () => {
    const rows = buildTreeCoverRows(countries);

    expect(rows.map(({ code, rank }) => [code, rank])).toEqual([
      ['CHN', 1],
      ['IND', 2],
      ['MLT', 3],
      ['NRU', 4],
      ['LUX', 5],
      ['BRA', 6],
    ]);
  });

  it('should give equal values the same rank', () => {
    const rows = buildTreeCoverRows(countries, { key: 'extent2000', order: 'ascending' });

    expect(rows.map(({ rank }) => rank)).toEqual([1, 2, 2, 4, 5, 6]);
  });

  it('should keep only net gain countries with the filter', () => {
    const rows = buildTreeCoverRows(countries, undefined, 'netGain');

    expect(rows.map(({ code }) => code)).toEqual(['CHN', 'IND']);
  });

  it('should sort by name', () => {
    const rows = buildTreeCoverRows(countries, { key: 'name', order: 'ascending' });

    expect(rows.map(({ name }) => name)).toEqual([
      'Brazil',
      'China',
      'India',
      'Luxembourg',
      'Malta',
      'Nauru',
    ]);
  });

  it('should not change the input order', () => {
    const before = countries.map(({ code }) => code);

    buildTreeCoverRows(countries);

    expect(countries.map(({ code }) => code)).toEqual(before);
  });

  it('should pick the largest gains then the largest losses, leaving out zero change', () => {
    const picked = largestTreeCoverChanges(countries, 2);

    expect(picked.map(({ code }) => code)).toEqual(['CHN', 'IND', 'LUX', 'BRA']);
    expect(largestTreeCoverChanges(countries).map(({ code }) => code)).not.toContain('NRU');
  });

  it('should format signed values with the real minus sign', () => {
    expect(formatSignedThousandHectares(30_000_000)).toBe('+30,000');
    expect(formatSignedThousandHectares(-50_000_000)).toBe('−50,000');
    expect(formatSignedThousandHectares(0)).toBe('0');
    expect(formatSignedMegahectares(-12_300_000)).toBe('−12.30');
    expect(formatSignedMegahectares(1_500_000)).toBe('+1.50');
    expect(formatThousandHectaresText(150_000_000)).toBe('150,000');
    expect(formatThousandHectaresText(410)).toBe('0.4');
    expect(formatSignedThousandHectares(410)).toBe('+0.4');
    expect(formatSignedThousandHectares(-410)).toBe('\u22120.4');
    expect(formatSignedThousandHectares(0)).toBe('0');
    expect(formatSignedThousandHectares(12_000)).toBe('+12');
  });

  it('should describe the satellite view from the payload', () => {
    const summary = deriveTreeCoverSummary(RESTORATION.treeCoverChange);

    expect(summary.sentence).toContain('130.9 million hectares of tree cover gain');
    expect(summary.sentence).toContain('a net loss of 100.6 million hectares from 2000 to 2020');
    expect(summary.sentence).toContain(
      '2 countries with at least 100,000 ha of tree cover in 2000 gained more than they lost',
    );
    expect(summary.sentence).toContain('plantations and regrowth included');
  });

  it('should take the count from the payload', () => {
    const summary = deriveTreeCoverSummary({
      ...RESTORATION.treeCoverChange,
      netGainCountries: 43,
    });

    expect(summary.sentence).toContain('43 countries with at least 100,000 ha');
  });
});
