import {
  DEFAULT_THREATENED_SORT,
  rankThreatenedCountries,
  readThreatened,
  sumThreatened,
  threatenedClassIndex,
  threatenedClassLabels,
  THREATENED_CLASS_BREAKS,
  type ThreatenedMeasure,
} from '@/lib/threatenedSpecies';
import type { ThreatenedCountry } from '@eco-metrics/shared';

import { THREATENED_BY_COUNTRY_FIXTURE } from '../fixtures/endangeredSpecies';

const country = (code: string): ThreatenedCountry => {
  const found = THREATENED_BY_COUNTRY_FIXTURE.countries.find(
    (candidate) => candidate.code === code,
  );
  if (!found) throw new Error(`No country ${code}`);
  return found;
};

describe('threatened species by country', () => {
  it('should sum the four groups of Brazil to 1,958', () => {
    expect(country('BRA')).toMatchObject({ mammals: 97, birds: 155, fish: 360, plants: 1346 });
    expect(sumThreatened(country('BRA'))).toBe(1_958);
  });

  it('should give a null total for a missing group and keep the other measures', () => {
    const partial: ThreatenedCountry = {
      code: 'XXX',
      name: 'Partial',
      mammals: 10,
      birds: 20,
      fish: 30,
      plants: null,
    };

    expect(sumThreatened(partial)).toBeNull();
    expect(readThreatened(partial, 'total')).toBeNull();
    expect(readThreatened(partial, 'mammals')).toBe(10);
    expect(readThreatened(partial, 'birds')).toBe(20);
    expect(readThreatened(partial, 'fish')).toBe(30);
    expect(readThreatened(partial, 'plants')).toBeNull();
  });

  it('should treat a reported zero as a value, not as missing', () => {
    expect(
      sumThreatened({ code: 'YYY', name: 'Zero', mammals: 0, birds: 0, fish: 0, plants: 0 }),
    ).toBe(0);
  });

  it('should use the fixed class breaks of every measure', () => {
    expect(THREATENED_CLASS_BREAKS).toEqual({
      total: [50, 100, 250, 600],
      mammals: [5, 10, 20, 50],
      birds: [5, 10, 20, 50],
      fish: [10, 25, 60, 150],
      plants: [5, 25, 100, 400],
    });
  });

  it.each(Object.entries(THREATENED_CLASS_BREAKS) as [ThreatenedMeasure, number[]][])(
    'should assign the boundary values of %s to the class they open',
    (measure, breaks) => {
      expect(threatenedClassIndex(measure, 0)).toBe(0);
      breaks.forEach((lower, index) => {
        expect(threatenedClassIndex(measure, lower - 1)).toBe(index);
        expect(threatenedClassIndex(measure, lower)).toBe(index + 1);
      });
      expect(threatenedClassIndex(measure, 100_000)).toBe(breaks.length);
    },
  );

  it('should put 107 and 563 in the 100–250 and 250–600 classes of the total', () => {
    expect(threatenedClassLabels('total')[2]).toBe('100–250');
    expect(threatenedClassLabels('total')[3]).toBe('250–600');
    expect(threatenedClassIndex('total', 107)).toBe(2);
    expect(threatenedClassIndex('total', 563)).toBe(3);
  });

  it('should label five classes with the open ends', () => {
    expect(threatenedClassLabels('total')).toEqual([
      '< 50',
      '50–100',
      '100–250',
      '250–600',
      '≥ 600',
    ]);
    expect(threatenedClassLabels('fish')).toEqual(['< 10', '10–25', '25–60', '60–150', '≥ 150']);
  });

  it('should rank by the total, highest first, with competition ranks', () => {
    const rows = rankThreatenedCountries(THREATENED_BY_COUNTRY_FIXTURE);

    expect(rows).toHaveLength(THREATENED_BY_COUNTRY_FIXTURE.countries.length);
    expect(rows[0].rank).toBe(1);
    const totals = rows.map(({ total }) => total as number);
    expect(totals).toEqual([...totals].sort((a, b) => b - a));
  });

  it('should list countries without a value after the ranked ones, in name order', () => {
    const countries: ThreatenedCountry[] = [
      { code: 'AAA', name: 'Alpha', mammals: 5, birds: 5, fish: 5, plants: 5 },
      { code: 'BBB', name: 'Bravo', mammals: 9, birds: null, fish: 5, plants: 5 },
      { code: 'CCC', name: 'Charlie', mammals: 5, birds: 5, fish: 5, plants: 5 },
      { code: 'DDD', name: 'Delta', mammals: 1, birds: 1, fish: 1, plants: null },
    ];

    const total = rankThreatenedCountries({ countries });
    expect(total.map(({ country: { name }, rank }) => [name, rank])).toEqual([
      ['Alpha', 1],
      ['Charlie', 1],
      ['Bravo', null],
      ['Delta', null],
    ]);

    const mammals = rankThreatenedCountries(
      { countries },
      { measure: 'mammals', order: 'descending' },
    );
    expect(mammals.map(({ country: { name } }) => name)).toEqual([
      'Bravo',
      'Alpha',
      'Charlie',
      'Delta',
    ]);
    expect(mammals.map(({ rank }) => rank)).toEqual([1, 2, 2, 4]);
  });

  it('should reverse the order without changing the ranks', () => {
    const countries: ThreatenedCountry[] = [
      { code: 'AAA', name: 'Alpha', mammals: 1, birds: 1, fish: 1, plants: 1 },
      { code: 'BBB', name: 'Bravo', mammals: 9, birds: 9, fish: 9, plants: 9 },
      { code: 'CCC', name: 'Charlie', mammals: 5, birds: 5, fish: 5, plants: 5 },
    ];

    const rows = rankThreatenedCountries(
      { countries },
      { ...DEFAULT_THREATENED_SORT, order: 'ascending' },
    );

    expect(rows.map(({ country: { name }, rank }) => [name, rank])).toEqual([
      ['Alpha', 3],
      ['Charlie', 2],
      ['Bravo', 1],
    ]);
  });
});
