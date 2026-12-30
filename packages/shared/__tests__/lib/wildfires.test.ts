import {
  BURNED_LAND_COVER_IDS,
  WILDFIRE_WEEKS,
  type BurnedAreaEntity,
  type BurnedAreaToDateEntity,
  type BurnedLandCoverData,
  type WildfireEmissionsEntity,
} from '../../src';

const WORLD = { code: 'OWID_WRL', iso2: null, name: 'World' };

describe('wildfire wire types', () => {
  it('should keep the types of burned land in display order, with other last', () => {
    expect(BURNED_LAND_COVER_IDS).toEqual([
      'savannas',
      'shrublandsGrasslands',
      'forests',
      'croplands',
      'other',
    ]);
  });

  it('should cover the 52 weeks of the cumulative series', () => {
    expect(WILDFIRE_WEEKS).toBe(52);
  });

  it('should allow null values in every measure', () => {
    const area: BurnedAreaEntity = { ...WORLD, area: [1, null], share: [0.1, null] };
    const toDate: BurnedAreaToDateEntity = {
      ...WORLD,
      current: [1, null],
      previous: [1, 2],
      low: [0, null],
      high: [3, null],
    };
    const emissions: WildfireEmissionsEntity = { ...WORLD, co2: [null] };
    const world: BurnedLandCoverData['world'] = {
      savannas: [1],
      shrublandsGrasslands: [1],
      forests: [null],
      croplands: [1],
      other: [0],
    };

    expect(area.share[1]).toBeNull();
    expect(toDate.current[1]).toBeNull();
    expect(emissions.co2[0]).toBeNull();
    expect(Object.keys(world)).toEqual([...BURNED_LAND_COVER_IDS]);
  });
});
