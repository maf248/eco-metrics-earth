import { ProviderDataError } from '../../src/common/errors/provider-error';
import { buildForestExpansionData } from '../../src/modules/reforestation/forest-expansion.service';

import { expansionInput } from './helpers';

const PERIOD_IDS = ['1990-2000', '2000-2010', '2010-2015', '2015-2020', '2020-2025'];

describe('buildForestExpansionData', () => {
  it('should serve the five reporting periods, not years', () => {
    const { data } = buildForestExpansionData(expansionInput());

    expect(data.periods.map(({ id }) => id)).toEqual(PERIOD_IDS);
    expect(data.periods[4]).toEqual({ id: '2020-2025', startYear: 2020, endYear: 2025 });
    expect(data.unit).toBe('hectares per year');
    for (const entity of data.entities) {
      expect(entity).not.toHaveProperty('year');
      expect(entity.expansion).toHaveLength(5);
      expect(entity.afforestation).toHaveLength(5);
      expect(entity.deforestation).toHaveLength(5);
    }
  });

  it('should hold countries only, by name, with no World and no aggregate', () => {
    const { data } = buildForestExpansionData(expansionInput());
    const names = data.entities.map(({ name }) => name);

    expect(data.entities.length).toBeGreaterThanOrEqual(100);
    expect(data.entities.some(({ code }) => code.startsWith('OWID_') && code !== 'OWID_KOS')).toBe(
      false,
    );
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')));
  });

  it('should keep a reported zero as 0 and a blank as null', () => {
    const { data } = buildForestExpansionData(expansionInput());
    const brazil = data.entities.find(({ code }) => code === 'BRA');

    expect(brazil?.expansion).toEqual([661480, 1459900, 0, 0, 0]);
    expect(brazil?.afforestation).toEqual([null, null, 0, 0, 0]);
    expect(brazil?.deforestation[0]).toBe(6433770);
  });

  it('should take the provider update time and dataset identity from the metadata', () => {
    const result = buildForestExpansionData(expansionInput());

    expect(result.lastUpdated).toBe('2026-08-12T10:24:32.000Z');
    expect(result.data.dataset).toEqual({
      name: 'Global Forest Resources Assessment',
      version: '2025-12-05',
    });
    expect(result.data.origin.title).toBe('Global Forest Resources Assessment 2025');
  });

  it('should throw when an indicator changes its unit', () => {
    const input = expansionInput();
    input.metadata.deforestation = { ...input.metadata.deforestation, unit: 'hectares' };

    expect(() => buildForestExpansionData(input)).toThrow(ProviderDataError);
  });

  it('should throw on an unknown reporting period such as 2025', () => {
    const input = expansionInput();
    input.expansion[0].points.push({ year: 2025, value: 1 });

    expect(() => buildForestExpansionData(input)).toThrow(/year 2025/);
  });

  it('should throw when fewer than 100 countries are listed', () => {
    const input = expansionInput();
    input.expansion = input.expansion.slice(0, 50);

    expect(() => buildForestExpansionData(input)).toThrow(ProviderDataError);
  });

  it('should throw when a period has too few countries with an expansion', () => {
    const input = expansionInput();
    for (const series of input.expansion) {
      series.points = series.points.filter(({ year }) => year !== 2020);
    }

    expect(() => buildForestExpansionData(input)).toThrow(/2020-2025/);
  });
});
