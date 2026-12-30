import { ProviderDataError } from '../../src/common/errors/provider-error';
import { lastCompleteYear, upToYear } from '../../src/modules/wildfires/last-complete-year';

import { syntheticSeries } from './helpers';

const world = syntheticSeries('OWID_WRL', 'World', [
  [2024, 3],
  [2025, 2],
  [2026, 1],
]);

describe('lastCompleteYear', () => {
  it('should leave out the year the provider updated the data in', () => {
    expect(lastCompleteYear('Test', [world], '2026-12-11T10:43:47.000Z')).toBe(2025);
  });

  it('should include that year once the provider updates the data after it ends', () => {
    expect(lastCompleteYear('Test', [world], '2027-01-30T00:00:00.000Z')).toBe(2026);
  });

  it('should compare in UTC at the turn of the year', () => {
    expect(lastCompleteYear('Test', [world], '2026-12-31T23:59:59.000Z')).toBe(2025);
    expect(lastCompleteYear('Test', [world], '2027-01-01T00:00:00.000Z')).toBe(2026);
  });

  it('should ignore blank World values and the values of other entities', () => {
    const blank = syntheticSeries('OWID_WRL', 'World', [
      [2024, 3],
      [2025, null],
    ]);
    const spain = syntheticSeries('ESP', 'Spain', [[2025, 2]]);

    expect(lastCompleteYear('Test', [spain, blank], '2026-12-11T00:00:00.000Z')).toBe(2024);
  });

  it('should reject a chart without a complete World year', () => {
    expect(() => lastCompleteYear('Test', [], '2026-12-11T00:00:00.000Z')).toThrow(
      ProviderDataError,
    );
    expect(() => lastCompleteYear('Test', [world], '2024-06-01T00:00:00.000Z')).toThrow(
      'no complete year',
    );
  });
});

describe('upToYear', () => {
  it('should drop the later years without changing the input', () => {
    expect(upToYear([world], 2025)[0].points.map(({ year }) => year)).toEqual([2024, 2025]);
    expect(world.points).toHaveLength(3);
  });
});
