import {
  buildPlasticCountriesMapOption,
  formatPlasticMapTooltip,
  plasticMapPieces,
} from '@/lib/plasticCountriesMapOption';
import type { WorldRegion } from '@/lib/worldGeometry';

import { COUNTRIES } from '../fixtures/plasticPollution';

describe('plastic countries map option', () => {
  const regions: WorldRegion[] = [
    { key: 'IND', code: 'IND' },
    { key: 'BLZ', code: 'BLZ' },
    { key: 'region:Nowhere', code: null },
  ] as WorldRegion[];

  it('should make a region without a value inert and select nothing', () => {
    const option = buildPlasticCountriesMapOption({
      regions,
      data: COUNTRIES,
      measure: 'perCapita',
    });
    const [{ data, selectedMode }] = (
      option as { series: { data: Record<string, unknown>[]; selectedMode: unknown }[] }
    ).series;

    expect(selectedMode).toBe(false);
    expect(data[0]).toMatchObject({ name: 'IND', value: 6.642, selected: false });
    // Belize has no per person value; the "Nowhere" region has no code.
    expect(data[1]).toMatchObject({ silent: true, emphasis: { disabled: true } });
    expect(data[2]).toMatchObject({ silent: true });
  });

  it('should follow the measure', () => {
    const option = buildPlasticCountriesMapOption({ regions, data: COUNTRIES, measure: 'total' });
    const [{ data }] = (option as { series: { data: Record<string, unknown>[] }[] }).series;

    expect(data[0]).toMatchObject({ name: 'IND', value: 9275777 });
  });

  it('should say "no data" in the tooltip for a missing value and escape names', () => {
    const text = formatPlasticMapTooltip(
      {
        code: 'XXX',
        iso2: null,
        name: '<b>X</b>',
        total: 5000,
        perCapita: null,
        wastePerCapita: 3,
      },
      2020,
    );

    expect(text).toContain('&lt;b&gt;X&lt;/b&gt;');
    expect(text).toContain('Pollution per person: no data');
    expect(text).toContain('Total pollution: 5\u00a0kt');
  });

  it('should build contiguous pieces from the breaks', () => {
    expect(plasticMapPieces('perCapita')).toEqual([
      { lt: 1 },
      { gte: 1, lt: 5 },
      { gte: 5, lt: 10 },
      { gte: 10, lt: 15 },
      { gte: 15 },
    ]);
  });
});
