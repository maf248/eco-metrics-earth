import {
  defaultPlasticSort,
  deriveWorldNote,
  formatKgPerPerson,
  formatTonnes,
  PLASTIC_MAP_CLASS_BREAKS,
  PLASTIC_MAP_CLASS_LABELS,
  plasticClassIndex,
  sortPlasticRows,
  type PlasticMapMeasure,
} from '@/lib/plasticCountries';
import { WORLD_ENTITY_CODE, type PlasticCountryEntity } from '@eco-metrics/shared';

/** Number of countries (World excluded) in each class of a measure, `null` values left out. */
function countClasses(
  entities: readonly PlasticCountryEntity[],
  measure: PlasticMapMeasure,
): number[] {
  const counts = new Array<number>(PLASTIC_MAP_CLASS_BREAKS[measure].length + 1).fill(0);
  for (const entity of entities) {
    const value = entity[measure];
    if (entity.code !== WORLD_ENTITY_CODE && value !== null) {
      counts[plasticClassIndex(measure, value)] += 1;
    }
  }
  return counts;
}

import { COUNTRIES } from '../fixtures/plasticPollution';

describe('plastic map classes', () => {
  it('should keep the breaks and five labels per measure', () => {
    expect(PLASTIC_MAP_CLASS_BREAKS.perCapita).toEqual([1, 5, 10, 15]);
    expect(PLASTIC_MAP_CLASS_BREAKS.total).toEqual([10_000, 100_000, 500_000, 1_000_000]);
    expect(PLASTIC_MAP_CLASS_LABELS.perCapita).toHaveLength(5);
    expect(PLASTIC_MAP_CLASS_LABELS.total).toHaveLength(5);
  });

  it('should put a value on a break in the higher class', () => {
    expect(plasticClassIndex('perCapita', 0.99)).toBe(0);
    expect(plasticClassIndex('perCapita', 1)).toBe(1);
    expect(plasticClassIndex('perCapita', 15)).toBe(4);
    expect(plasticClassIndex('total', 1_000_000)).toBe(4);
  });

  it('should hold at least 5 countries in every class of the real 2020 data', () => {
    // Allowlisted countries of the real response, re-verified on 4 December 2026.
    expect(countClasses(COUNTRIES.entities, 'perCapita')).toEqual([74, 11, 51, 58, 22]);
    expect(countClasses(COUNTRIES.entities, 'total')).toEqual([126, 44, 48, 16, 8]);
  });
});

describe('plastic ranking', () => {
  it('should sort per person descending by default, Cambodia first, World left out', () => {
    const rows = sortPlasticRows(COUNTRIES.entities, defaultPlasticSort('perCapita'));

    expect(rows[0]).toMatchObject({ code: 'KHM', rank: 1 });
    expect(rows.some(({ code }) => code === 'OWID_WRL')).toBe(false);
  });

  it('should put India first by total: 9.28 Mt', () => {
    const [first] = sortPlasticRows(COUNTRIES.entities, defaultPlasticSort('total'));

    expect(first).toMatchObject({ code: 'IND', rank: 1 });
    expect(formatTonnes(first.total as number)).toBe('9.28\u00a0Mt');
  });

  it('should send a missing value last, with no rank and an em dash in the table', () => {
    const rows = sortPlasticRows(COUNTRIES.entities, defaultPlasticSort('perCapita'));
    const withoutValue = rows.filter(({ perCapita }) => perCapita === null);

    expect(withoutValue.length).toBeGreaterThan(0);
    expect(rows.slice(-withoutValue.length).every(({ perCapita }) => perCapita === null)).toBe(
      true,
    );
    expect(withoutValue.every(({ rank }) => rank === null)).toBe(true);
  });

  it('should keep the missing values last in an ascending sort too', () => {
    const rows = sortPlasticRows(COUNTRIES.entities, { key: 'perCapita', order: 'ascending' });
    const firstNull = rows.findIndex(({ perCapita }) => perCapita === null);

    expect(rows.slice(firstNull).every(({ perCapita }) => perCapita === null)).toBe(true);
  });

  it('should sort by name and renumber the ranks by position', () => {
    const rows = sortPlasticRows(COUNTRIES.entities, { key: 'name', order: 'ascending' });

    expect(rows[0].name.localeCompare(rows[1].name, 'en')).toBeLessThanOrEqual(0);
    expect(rows.map(({ rank }) => rank).slice(0, 3)).toEqual([1, 2, 3]);
  });

  it('should share a rank between equal values (competition ranking)', () => {
    const rows = sortPlasticRows(
      [
        { code: 'AAA', iso2: null, name: 'A', total: 5, perCapita: 1, wastePerCapita: 1 },
        { code: 'BBB', iso2: null, name: 'B', total: 5, perCapita: 1, wastePerCapita: 1 },
        { code: 'CCC', iso2: null, name: 'C', total: 3, perCapita: 1, wastePerCapita: 1 },
      ],
      defaultPlasticSort('total'),
    );

    expect(rows.map(({ rank }) => rank)).toEqual([1, 1, 3]);
  });
});

describe('plastic countries texts', () => {
  it('should derive the World note: 52 Mt, 2020 and 57%', () => {
    expect(deriveWorldNote(COUNTRIES)).toEqual({ totalMt: '52', year: 2020, burnedShare: '57%' });
  });

  it('should have no note without a World total', () => {
    expect(
      deriveWorldNote({
        ...COUNTRIES,
        entities: COUNTRIES.entities.filter(({ code }) => code !== 'OWID_WRL'),
      }),
    ).toBeUndefined();
  });

  it('should format tonnes and kilograms', () => {
    expect(formatTonnes(850_000)).toBe('850\u00a0kt');
    expect(formatTonnes(640)).toBe('640\u00a0t');
    expect(formatKgPerPerson(25.2)).toBe('25.2');
    expect(formatKgPerPerson(0.482)).toBe('0.48');
  });
});
