import {
  deriveLeakageFigure,
  deriveOceanStockFigure,
  deriveRecycledFigure,
  deriveSecondaryUse,
} from '@/lib/plasticPollutionKeyFigures';

import { LEAKAGE, PLASTICS_USE, WASTE } from '../fixtures/plasticPollution';

describe('plastic pollution key figures', () => {
  it('should build the recycled figure from the waste payload', () => {
    expect(deriveRecycledFigure(WASTE)).toEqual({
      value: '9%',
      year: 2019,
      label: 'Plastic waste that gets recycled, 2019',
      amount: '32.8\u00a0Mt of 353\u00a0Mt of plastic waste in 2019',
      first: 'It was 4% in 2000',
    });
  });

  it('should build the leakage figure: 22 Mt with 19.4 and 2.7 and 6.1 to water', () => {
    expect(deriveLeakageFigure(LEAKAGE)).toEqual({
      value: '22',
      year: 2019,
      parts: '19.4\u00a0Mt larger pieces and 2.7\u00a0Mt microplastics',
      aquatic: '6.1\u00a0Mt of it reaches rivers, lakes and the ocean',
    });
  });

  it('should build the ocean stock figure: 30 Mt with 109 Mt and 1.7 Mt', () => {
    expect(deriveOceanStockFigure(LEAKAGE)).toEqual({
      value: '30',
      year: 2019,
      rivers: '109\u00a0Mt more in rivers and lakes',
      flow: '1.7\u00a0Mt more reached the ocean in 2019',
    });
  });

  it('should state the secondary share of the use: 29 of 460 Mt, 6%', () => {
    expect(deriveSecondaryUse(PLASTICS_USE)).toMatchObject({
      secondary: '29',
      total: '460',
      share: '6%',
      year: 2019,
    });
  });

  it('should return nothing for an empty series', () => {
    expect(deriveRecycledFigure({ ...WASTE, regions: [] })).toBeUndefined();
    expect(deriveOceanStockFigure({ ...LEAKAGE, regions: [] })).toBeUndefined();
  });

  it('should find World by id, not by position, in the environment regions', () => {
    const environment = {
      ...LEAKAGE.environment,
      regions: [...LEAKAGE.environment.regions].reverse(),
    };

    expect(deriveLeakageFigure({ ...LEAKAGE, environment })).toEqual(deriveLeakageFigure(LEAKAGE));
  });

  it('should have no leakage figure without World in the environment regions', () => {
    const environment = {
      ...LEAKAGE.environment,
      regions: LEAKAGE.environment.regions.filter(({ id }) => id !== 'world'),
    };

    expect(deriveLeakageFigure({ ...LEAKAGE, environment })).toBeUndefined();
  });
});
