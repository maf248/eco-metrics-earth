import { formatWhole, MINUS_SIGN } from '@/lib/formatNumber';
import type { MangroveRestoration } from '@eco-metrics/shared';

const LOCALE = 'en-US';
const NBSP = '\u00a0';

/**
 * The yearly net change of the extent in square kilometres: the difference with the previous
 * year, `null` for the first year and wherever either extent is missing. The published gain and
 * loss do not always add up to it, so the extent is authoritative and `gain - loss` is never used.
 */
export function mangroveNetChange(extent: readonly (number | null)[]): (number | null)[] {
  return extent.map((value, index) => {
    const previous = extent[index - 1];
    if (index === 0 || value === null || previous === null || previous === undefined) {
      return null;
    }
    // Two decimals: the extents carry two, and the subtraction must not leak float noise.
    return Math.round((value - previous) * 100) / 100;
  });
}

const signedFormatter = new Intl.NumberFormat(LOCALE, {
  signDisplay: 'exceptZero',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** A signed area in km2 with one decimal and the real minus sign: `+158.9`, `−13.5`, `0.0`. */
export function formatSignedSquareKm(value: number): string {
  return signedFormatter.format(value).replace('-', MINUS_SIGN);
}

/** An unsigned area (extent, gain or loss) in km2: whole numbers from 1,000, else one decimal. */
export function formatSquareKm(value: number): string {
  if (Math.abs(value) >= 1_000) {
    return formatWhole(value);
  }
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value);
}

/** Loss drawn below the zero axis: the payload's loss is a positive area. */
export function signedLoss(loss: readonly (number | null)[]): (number | null)[] {
  return loss.map((value) => (value === null ? null : value === 0 ? 0 : -value));
}

export interface RestorableFigures {
  /** `818,309 ha`. */
  hectares: string;
  /** `5.6%`. */
  percent: string;
  /** `68` (of 100). */
  score: string;
  year: number;
}

/** The text of the World restorable-area card. */
export function deriveRestorableFigures(
  restoration: MangroveRestoration | null,
): RestorableFigures | undefined {
  if (!restoration) {
    return undefined;
  }
  return {
    hectares: `${formatWhole(restoration.restorableHectares)}${NBSP}ha`,
    percent: `${new Intl.NumberFormat(LOCALE, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(restoration.restorablePercent)}%`,
    score: formatWhole(restoration.potentialScore),
    year: restoration.year,
  };
}
