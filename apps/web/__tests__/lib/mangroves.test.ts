import {
  deriveRestorableFigures,
  formatSignedSquareKm,
  formatSquareKm,
  mangroveNetChange,
  signedLoss,
} from '@/lib/mangroves';

import { MANGROVES } from '../fixtures/reforestation';

const [WORLD, BRAZIL] = MANGROVES.entities;

describe('mangrove derivations', () => {
  it('should derive the net change from the extent differences', () => {
    expect(mangroveNetChange(WORLD.extent)).toEqual([null, -13.54, 98.45, -91.35, 0]);
  });

  it('should leave the net change null around a missing extent', () => {
    expect(mangroveNetChange(BRAZIL.extent)).toEqual([null, 5, null, null, -10]);
  });

  it('should never use gain minus loss for the net change', () => {
    // 1986 in the real data: gain and loss are nulled and the extent still gives the net.
    expect(WORLD.gain[1]).toBeNull();
    expect(mangroveNetChange(WORLD.extent)[1]).toBe(-13.54);
  });

  it('should print signed values with the real minus sign', () => {
    expect(formatSignedSquareKm(-13.54)).toBe('−13.5');
    expect(formatSignedSquareKm(98.45)).toBe('+98.5');
    expect(formatSignedSquareKm(0)).toBe('0.0');
  });

  it('should format unsigned areas', () => {
    expect(formatSquareKm(146_806.44)).toBe('146,806');
    expect(formatSquareKm(58.25)).toBe('58.3');
  });

  it('should draw the loss below the axis', () => {
    expect(signedLoss([0, null, 60.5])).toEqual([0, null, -60.5]);
  });

  it('should derive the restorable card of the World', () => {
    expect(deriveRestorableFigures(MANGROVES.restoration)).toEqual({
      hectares: '818,309\u00a0ha',
      percent: '5.6%',
      score: '68',
      year: 2020,
    });
    expect(deriveRestorableFigures(null)).toBeUndefined();
  });
});
