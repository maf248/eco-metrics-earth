import {
  buildPlasticIntro,
  fateSharesAt,
  findWasteRegion,
  formatMt,
  recycledShareAt,
  wasteTotalAt,
  wholePercentsAt,
} from '@/lib/plasticWaste';

import { WASTE } from '../fixtures/plasticPollution';

const world = findWasteRegion(WASTE)!;
const last = WASTE.endYear - WASTE.startYear;

describe('plastic waste derivations', () => {
  it('should total the four fates: 353 Mt of waste in 2019', () => {
    expect(wasteTotalAt(world, last)).toBeCloseTo(353.291, 3);
  });

  it('should give the world recycled share: 9.3% in 2019 and 3.7% in 2000', () => {
    expect(recycledShareAt(world, last)).toBeCloseTo(9.29, 2);
    expect(recycledShareAt(world, 0)).toBeCloseTo(3.7, 1);
  });

  it('should round the last bar to whole percents, 9, 19, 49 and 22, within rounding of 100', () => {
    const percents = wholePercentsAt(world, last);

    expect(percents).toEqual({ recycled: 9, incinerated: 19, landfilled: 49, mismanaged: 22 });
    expect(
      Math.abs(Object.values(percents).reduce((sum, value) => sum + value, 0) - 100),
    ).toBeLessThanOrEqual(2);
  });

  it('should give shares that add to 100 in every year of every region', () => {
    for (const region of WASTE.regions) {
      for (let index = 0; index <= last; index += 1) {
        const total = Object.values(fateSharesAt(region, index)).reduce((sum, v) => sum + v, 0);
        expect(total).toBeCloseTo(100, 6);
      }
    }
  });

  it('should format Mt by size: whole from 10, one decimal from 1, two figures under 1', () => {
    expect(formatMt(353.291)).toBe('353');
    expect(formatMt(79.33)).toBe('79');
    expect(formatMt(6.096)).toBe('6.1');
    expect(formatMt(1.661)).toBe('1.7');
    expect(formatMt(0.0024)).toBe('0.0024');
    expect(formatMt(0.456)).toBe('0.46');
    expect(formatMt(0)).toBe('0');
  });
});

describe('intro sentence', () => {
  it('should say less than 1 tonne in 10 under 10%', () => {
    expect(buildPlasticIntro(WASTE)).toBe(
      'Of the plastic we throw away, less than 1 tonne in 10 is recycled. The rest is buried, burned or ends up in nature, and some of it ends up in the ocean.',
    );
  });

  it('should name the whole percent from 10%', () => {
    const waste = JSON.parse(JSON.stringify(WASTE)) as typeof WASTE;
    const [first] = waste.regions;
    // 12.4% recycled in the last year: 12.4 of 100 Mt.
    Object.assign(first, {
      recycled: first.recycled.map(() => 12.4),
      incinerated: first.incinerated.map(() => 20),
      landfilled: first.landfilled.map(() => 40),
      mismanaged: first.mismanaged.map(() => 27.6),
    });

    expect(buildPlasticIntro(waste)).toMatch(/^Of the plastic we throw away, 12% is recycled\./);
  });

  it('should have no intro without a world region', () => {
    expect(buildPlasticIntro({ ...WASTE, regions: [] })).toBeUndefined();
  });
});
