import {
  AIR_POLLUTANT_IDS,
  type AirEmissionsEntity,
  EU27_ENTITY_CODE,
  EXTREME_PM25,
  PM25_SOURCE_IDS,
  type Pm25SourcesEntity,
  WHO_PM25_GUIDELINE,
} from '../../src/index';

describe('air quality', () => {
  it('should set the extreme threshold at seven times the WHO guideline', () => {
    expect(WHO_PM25_GUIDELINE).toBe(5);
    expect(EXTREME_PM25).toBe(WHO_PM25_GUIDELINE * 7);
  });

  it('should list ten unique source groups with the unexplained part last', () => {
    expect(new Set(PM25_SOURCE_IDS).size).toBe(10);
    expect(PM25_SOURCE_IDS.at(-1)).toBe('other');
  });

  it('should key an emissions entity by pollutant', () => {
    const entity: AirEmissionsEntity = {
      code: EU27_ENTITY_CODE,
      iso2: null,
      name: 'European Union (27)',
      so2: [1, null],
      nox: [2, null],
      bc: [3, null],
      nh3: [4, null],
    };

    expect(AIR_POLLUTANT_IDS.map((id) => entity[id][0])).toEqual([1, 2, 3, 4]);
  });

  it('should key a sources entity by group', () => {
    const entity: Pm25SourcesEntity = {
      code: 'OWID_WRL',
      iso2: null,
      name: 'World',
      shares: {
        homes: 19.2,
        windblownDust: 16.1,
        industry: 11.7,
        energy: 10.2,
        otherDust: 9.3,
        agriculture: 8.3,
        transport: 7.6,
        waste: 4.8,
        fires: 4.1,
        other: 8.7,
      },
    };

    expect(Object.keys(entity.shares)).toEqual([...PM25_SOURCE_IDS]);
  });
});
