import { ProviderDataError } from '../../src/common/errors/provider-error';
import { buildPlasticCountriesData } from '../../src/modules/plastic-pollution/plastic-countries.service';
import { COTTOM_ORIGIN } from '../../src/modules/plastic-pollution/plastic-pollution.constants';

import { countriesInput } from './helpers';

describe('buildPlasticCountriesData', () => {
  it('should put World first and the countries by name, whatever the chart order', () => {
    const { data } = buildPlasticCountriesData(countriesInput());
    const names = data.entities.slice(1).map(({ name }) => name);

    expect(data.entities[0]).toMatchObject({ code: 'OWID_WRL', name: 'World', iso2: null });
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')));
  });

  it('should keep only the allowlisted entities: no continent and no income group', () => {
    const { data } = buildPlasticCountriesData(countriesInput());
    const codes = data.entities.map(({ code }) => code);

    expect(codes).not.toContain('OWID_AFR');
    expect(codes).not.toContain('OWID_HIC');
    expect(data.entities.length).toBeGreaterThanOrEqual(150);
  });

  it('should carry the real 2020 figures and the dataset identity', () => {
    const { data, lastUpdated } = buildPlasticCountriesData(countriesInput());
    const find = (code: string) => data.entities.find((entity) => entity.code === code);

    expect(data).toMatchObject({
      year: 2020,
      unit: 't',
      perCapitaUnit: 'kg',
      openBurningShare: 0.57,
      origin: COTTOM_ORIGIN,
    });
    expect(data.dataset.name).toContain('Cottom et al. (2024)');
    expect(find('OWID_WRL')?.total).toBe(52106292);
    expect(find('IND')).toMatchObject({ total: 9275777, perCapita: 6.642, wastePerCapita: 19.894 });
    expect(find('OWID_WRL')?.perCapita).toBeNull();
    expect(lastUpdated).toBe('2026-08-26T17:51:24.000Z');
  });

  it('should leave a blank value null, never zero', () => {
    const { data } = buildPlasticCountriesData(countriesInput());
    const nauru = data.entities.find(({ code }) => code === 'NRU');

    expect(nauru?.total).not.toBeNull();
    expect(nauru?.perCapita).toBeNull();
    expect(nauru?.wastePerCapita).not.toBeNull();
  });

  it('should throw when an indicator changes its unit', () => {
    const input = countriesInput();
    input.metadata.total = { ...input.metadata.total, unit: 'kilograms' };

    expect(() => buildPlasticCountriesData(input)).toThrow(ProviderDataError);
  });

  it('should throw when a value is for another year', () => {
    const input = countriesInput();
    input.total = input.total.map((series) =>
      series.entityCode === 'IND' ? { ...series, points: [{ year: 2021, value: 1 }] } : series,
    );

    expect(() => buildPlasticCountriesData(input)).toThrow(/expected 2020/);
  });

  it('should throw when World has no total', () => {
    const input = countriesInput();
    input.total = input.total.filter(({ entityCode }) => entityCode !== 'OWID_WRL');

    expect(() => buildPlasticCountriesData(input)).toThrow(/World/);
  });

  it('should throw when fewer than 150 countries have a total', () => {
    const input = countriesInput();
    input.total = input.total.filter(
      ({ entityCode }, index) => entityCode === 'OWID_WRL' || index < 100,
    );

    expect(() => buildPlasticCountriesData(input)).toThrow(/at least 150/);
  });
});
