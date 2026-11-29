import { changeSinceBase } from '@/lib/livingPlanetIndexFigures';

import { LIVING_PLANET_INDEX_FIXTURE } from '../fixtures/endangeredSpecies';

const [WORLD, ...REGIONS] = LIVING_PLANET_INDEX_FIXTURE.regions;

describe('changeSinceBase', () => {
  it('should read the World at about −73% in 2022', () => {
    const change = changeSinceBase(WORLD, LIVING_PLANET_INDEX_FIXTURE);

    expect(change).toEqual({
      year: 2022,
      percent: -73,
      signedText: '−73%',
      magnitudeText: '73%',
      direction: 'lower',
    });
  });

  it('should read Latin America and the Caribbean at about −95%', () => {
    const region = REGIONS.find(({ code }) => code === 'latin-america-and-the-caribbean');
    if (!region) throw new Error('region missing');

    expect(changeSinceBase(region, LIVING_PLANET_INDEX_FIXTURE)?.signedText).toBe('−95%');
  });

  it('should use the latest year that has a value', () => {
    const central = [...WORLD.central];
    central[central.length - 1] = null;

    expect(changeSinceBase({ central }, LIVING_PLANET_INDEX_FIXTURE)?.year).toBe(2021);
  });

  it('should print a plus sign for an increase', () => {
    const central = [1, 1.5];

    expect(changeSinceBase({ central }, { startYear: 1970, baseYear: 1970 })).toMatchObject({
      signedText: '+50%',
      direction: 'higher',
    });
  });

  it.each([
    ['no value in the base year', [null, 0.5]],
    ['a zero base', [0, 0.5]],
    ['no value after the base year', [1, null]],
  ])('should give nothing for %s', (_label, central) => {
    expect(changeSinceBase({ central }, { startYear: 1970, baseYear: 1970 })).toBeUndefined();
  });
});
