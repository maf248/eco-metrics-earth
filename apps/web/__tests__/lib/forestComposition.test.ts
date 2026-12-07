import {
  COMPOSITION_MEASURE_OPTIONS,
  compositionShares,
  compositionTotal,
  compositionUnit,
  derivePlantedGrowth,
  findCompositionWorld,
  formatCompositionArea,
  formatMegahectares,
  formatThousandHectares,
  plantedShare,
  scaleHectares,
} from '@/lib/forestComposition';

import { COMPOSITION } from '../fixtures/reforestation';

const [WORLD, BRAZIL, LUXEMBOURG] = COMPOSITION.entities;

describe('forest composition derivations', () => {
  it('should find the World entity', () => {
    expect(findCompositionWorld(COMPOSITION)?.name).toBe('World');
    expect(findCompositionWorld({ entities: [BRAZIL] })).toBeUndefined();
  });

  it('should compute the share of planted over planted plus natural', () => {
    expect(plantedShare(25, 75)).toBe(25);
    expect(plantedShare(null, 75)).toBeNull();
    expect(plantedShare(25, null)).toBeNull();
    expect(plantedShare(0, 0)).toBeNull();
  });

  it('should make the two shares add up to 100 in every year with values', () => {
    const shares = compositionShares(BRAZIL);

    expect(shares.planted[1]).toBeNull();
    expect(shares.natural[1]).toBeNull();
    for (const index of [0, 2, 3]) {
      expect((shares.planted[index] as number) + (shares.natural[index] as number)).toBeCloseTo(
        100,
      );
    }
  });

  it('should give a total only when both categories exist', () => {
    expect(compositionTotal(BRAZIL, 0)).toBe(505_000_000);
    expect(compositionTotal(BRAZIL, 1)).toBeNull();
  });

  it('should choose million hectares from 1 million and thousand below', () => {
    expect(compositionUnit(WORLD)).toBe('million');
    expect(compositionUnit(LUXEMBOURG)).toBe('thousand');
  });

  it('should scale hectares and keep null as a gap', () => {
    expect(scaleHectares([2_500_000, null], 'million')).toEqual([2.5, null]);
    expect(scaleHectares([66_000, null], 'thousand')).toEqual([66, null]);
  });

  it.each([
    [3_823_887_920, '3,824'],
    [314_351_610, '314'],
    [14_351_610, '14.4'],
    [5_000_000, '5.00'],
    [87_000, '0.087'],
  ])('should format %p hectares as %p million hectares', (hectares, text) => {
    expect(formatMegahectares(hectares)).toBe(text);
  });

  it('should format thousand hectares as whole numbers, with a decimal below 10, and pick the unit', () => {
    expect(formatThousandHectares(66_400)).toBe('66');
    expect(formatThousandHectares(7_300)).toBe('7.3');
    expect(formatThousandHectares(0)).toBe('0');
    expect(formatCompositionArea(1_250_000, 'thousand')).toBe('1,250');
    expect(formatCompositionArea(1_250_000, 'million')).toBe('1.25');
  });

  it('should derive the planted growth of the World as +64%', () => {
    const world = { planted: [191_684_030, null, 314_351_610] };

    const growth = derivePlantedGrowth(world, 1990);

    expect(growth).toMatchObject({
      firstYear: 1990,
      lastYear: 1992,
      firstHectares: 191_684_030,
      lastHectares: 314_351_610,
      percentText: '+64%',
    });
  });

  it('should write a decline with the real minus sign', () => {
    expect(derivePlantedGrowth({ planted: [200, 100] }, 2000)?.percentText).toBe('−50%');
    expect(derivePlantedGrowth({ planted: [200, 200] }, 2000)?.percentText).toBe('0%');
  });

  it('should leave the growth out with fewer than two years or a zero start', () => {
    expect(derivePlantedGrowth({ planted: [100, null, null] }, 1990)).toBeUndefined();
    expect(derivePlantedGrowth({ planted: [0, 5] }, 1990)).toBeUndefined();
    expect(derivePlantedGrowth(undefined, 1990)).toBeUndefined();
  });

  it('should name the area option "Area" whatever the unit', () => {
    expect(COMPOSITION_MEASURE_OPTIONS.map(({ label }) => label)).toEqual(['Area', '% of forest']);
    expect(COMPOSITION_MEASURE_OPTIONS[0].value).toBe('area');
  });
});
