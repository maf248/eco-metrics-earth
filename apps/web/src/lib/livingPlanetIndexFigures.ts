import { formatSignedWhole } from '@/lib/formatNumber';
import type { LivingPlanetIndexData, LivingPlanetIndexRegion } from '@eco-metrics/shared';

export interface IndexChange {
  /** Latest year with a central estimate. */
  year: number;
  /** Rounded percent change of the central estimate since the base year (negative = decline). */
  percent: number;
  /** The change with its sign and the real minus sign: `−73%`. */
  signedText: string;
  /** The size of the change without a sign: `73%`. */
  magnitudeText: string;
  /** `lower` or `higher`. */
  direction: 'lower' | 'higher';
}

/**
 * Change of a region's central estimate between the base year and the latest year that has one,
 * as a rounded percentage. `undefined` when the base year or every later year has no value, so
 * the page says nothing rather than a guess.
 */
export function changeSinceBase(
  region: Pick<LivingPlanetIndexRegion, 'central'>,
  { startYear, baseYear }: Pick<LivingPlanetIndexData, 'startYear' | 'baseYear'>,
): IndexChange | undefined {
  const base = region.central[baseYear - startYear];
  if (base === null || base === undefined || base === 0) {
    return undefined;
  }
  let lastIndex = region.central.length - 1;
  while (lastIndex >= 0 && region.central[lastIndex] === null) {
    lastIndex -= 1;
  }
  const last = region.central[lastIndex];
  if (last === null || last === undefined || lastIndex <= baseYear - startYear) {
    return undefined;
  }
  const percent = Math.round(((last - base) / base) * 100);
  return {
    year: startYear + lastIndex,
    percent,
    signedText: `${formatSignedWhole(percent)}%`,
    magnitudeText: `${Math.abs(percent)}%`,
    direction: percent < 0 ? 'lower' : 'higher',
  };
}
