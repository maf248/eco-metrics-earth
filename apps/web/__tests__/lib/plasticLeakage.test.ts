import { buildFunnel, deriveFunnelWaste, type FunnelStep } from '@/lib/plasticLeakage';

/** True when each step is smaller than the one before it. */
function isFunnelMonotonic(steps: readonly FunnelStep[]): boolean {
  return steps.every((current, index) => index === 0 || current.value < steps[index - 1].value);
}

import { LEAKAGE, WASTE } from '../fixtures/plasticPollution';

const funnelWaste = () => deriveFunnelWaste(WASTE, LEAKAGE.environment.year);

describe('plastic leakage funnel', () => {
  it('should read 353, 79, 19, 6.1 and 1.7 Mt for the world, with the microplastics aside', () => {
    const funnel = buildFunnel(LEAKAGE, funnelWaste(), 'world')!;

    expect(funnel.steps.map(({ id, text }) => [id, text])).toEqual([
      ['waste', '353'],
      ['mismanaged', '79'],
      ['macro', '19'],
      ['water', '6.1'],
      ['ocean', '1.7'],
    ]);
    expect(funnel.side).toMatchObject({ microText: '2.7', totalText: '22' });
    expect(funnel.year).toBe(2019);
    expect(funnel.withoutWaste).toBe(false);
  });

  it('should decrease from step to step for World and every region', () => {
    for (const { id } of LEAKAGE.regions) {
      const funnel = buildFunnel(LEAKAGE, funnelWaste(), id)!;

      expect(isFunnelMonotonic(funnel.steps)).toBe(true);
    }
  });

  it('should start at the larger pieces without the waste payload', () => {
    const funnel = buildFunnel(LEAKAGE, undefined, 'world')!;

    expect(funnel.steps.map(({ id }) => id)).toEqual(['macro', 'water', 'ocean']);
    expect(funnel.withoutWaste).toBe(true);
  });

  it('should return nothing for an unknown region', () => {
    expect(buildFunnel(LEAKAGE, funnelWaste(), 'XXX')).toBeUndefined();
  });

  it('should reduce the waste payload to the total and the mismanaged waste of each region', () => {
    const waste = funnelWaste();

    expect(Object.keys(waste)).toHaveLength(16);
    expect(waste.world.total).toBeCloseTo(353.291, 3);
    expect(waste.world.mismanaged).toBeCloseTo(79.1, 0);
  });

  it('should leave a region out of the waste figures when the year is not in the payload', () => {
    expect(deriveFunnelWaste(WASTE, 1990)).toEqual({});
  });

  it('should start at the larger pieces for a region without waste figures', () => {
    const others = Object.fromEntries(
      Object.entries(funnelWaste()).filter(([id]) => id !== 'world'),
    );
    const funnel = buildFunnel(LEAKAGE, others, 'world')!;

    expect(funnel.withoutWaste).toBe(true);
    expect(funnel.steps.map(({ id }) => id)).toEqual(['macro', 'water', 'ocean']);
  });
});
