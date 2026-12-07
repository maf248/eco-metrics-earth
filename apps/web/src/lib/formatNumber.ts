// A fixed locale, so server and client render identical text (no hydration mismatch).
const LOCALE = 'en-US';

const compactFormatter = new Intl.NumberFormat(LOCALE, {
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** Used for per-capita values that are zero or round to 0.00 in the payload. */
export const TINY_PER_CAPITA_LABEL = '< 0.01';

function fractionDigitsForTotal(value: number): number {
  const magnitude = Math.abs(value);
  if (magnitude >= 100) return 0;
  if (magnitude >= 1) return 1;
  return 3;
}

/** Million tonnes of CO2: fewer decimals as the value grows, e.g. `37,800`, `29.9`, `0.004`. */
export function formatTotal(value: number): string {
  return new Intl.NumberFormat(LOCALE, {
    maximumFractionDigits: fractionDigitsForTotal(value),
  }).format(value);
}

/** Tonnes of CO2 per person with two decimals; never shows "0.00" for a positive or zero value. */
export function formatPerCapita(value: number): string {
  if (value < 0.01) {
    return TINY_PER_CAPITA_LABEL;
  }
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/** Short axis labels such as `1.5K`. */
export function formatCompact(value: number): string {
  return compactFormatter.format(value);
}

const shareFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Label of a positive share that rounds to zero at one decimal. */
const TINY_SHARE_LABEL = '< 0.1';

/** A share of a total with one decimal: `33.0`, `8.5`; `< 0.1` below 0.05 and `0.0` for zero. */
export function formatShare(value: number): string {
  if (value > 0 && value < 0.05) {
    return TINY_SHARE_LABEL;
  }
  return shareFormatter.format(value);
}

function fractionDigitsForTwh(value: number): number {
  const magnitude = Math.abs(value);
  if (magnitude >= 100) return 0;
  if (magnitude >= 1) return 1;
  return 2;
}

/** Rounds to the precision its own magnitude calls for; may cross into the next band (99.96 -> 100). */
function roundTwh(value: number): number {
  const factor = 10 ** fractionDigitsForTwh(value);
  return Math.round(value * factor) / factor;
}

/** Terawatt-hours: no decimals from 100 up, one from 1, two below: `10,539`, `62.2`, `0.01`. */
export function formatTwh(value: number): string {
  // Decimals follow the rounded value, so 99.96 reads `100` and not `100.0`.
  const digits = fractionDigitsForTwh(roundTwh(value));
  return new Intl.NumberFormat(LOCALE, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

// Real minus sign (U+2212): never read, or wrapped, as a hyphen separator.
/** The real minus sign (U+2212) used for negative numbers in text, tooltips and tables. */
export const MINUS_SIGN = '−';

const anomalyFormatter = new Intl.NumberFormat(LOCALE, {
  signDisplay: 'exceptZero',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const anomalyAxisFormatter = new Intl.NumberFormat(LOCALE, {
  signDisplay: 'exceptZero',
  maximumFractionDigits: 1,
});

/** Temperature anomaly with two decimals and an explicit sign: `+0.59`, `−0.45`, `0.00`. */
export function formatAnomaly(value: number): string {
  return anomalyFormatter.format(value).replace('-', MINUS_SIGN);
}

const signedWholeFormatter = new Intl.NumberFormat(LOCALE, {
  signDisplay: 'exceptZero',
  maximumFractionDigits: 0,
});

/** Signed whole number with the real minus sign, for headline changes: `+10`, `−3`, `0`. */
export function formatSignedWhole(value: number): string {
  return signedWholeFormatter.format(value).replace('-', MINUS_SIGN);
}

/** Short signed axis label with at most one decimal: `+0.5`, `−1`, `0`. */
export function formatAnomalyAxis(value: number): string {
  return anomalyAxisFormatter.format(value).replace('-', MINUS_SIGN);
}

const heatContentFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

/** Ocean heat content in 10²² J, one or two decimals, with the real minus sign: `12.5`, `−7.57`. */
export function formatHeatContent(value: number): string {
  return heatContentFormatter.format(value).replace('-', MINUS_SIGN);
}

const signedPercentFormatter = new Intl.NumberFormat(LOCALE, {
  signDisplay: 'exceptZero',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** A percentage change with one decimal and an explicit sign: `+45.0%`, `−21.4%`, `0.0%`. */
export function formatSignedPercent(value: number): string {
  return `${signedPercentFormatter.format(value).replace('-', MINUS_SIGN)}%`;
}

const wholeFormatter = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 0 });

/** Whole number with thousands separators: `4,140,214`. */
export function formatWhole(value: number): string {
  return wholeFormatter.format(value);
}

const oneDecimalFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** One decimal with separators: `4,343.5`. */
export function formatOneDecimal(value: number): string {
  return oneDecimalFormatter.format(value);
}

const twoDecimalFormatter = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Two decimals with separators: `9.28`, `22.08`. */
export function formatTwoDecimals(value: number): string {
  return twoDecimalFormatter.format(value);
}

/**
 * A value in thousand hectares: one decimal when above zero and below 10 (`0.4`), whole otherwise
 * (`1,250`), and a reported zero stays `0`. The threshold is checked on the unrounded value.
 */
export function formatThousandHectaresValue(thousands: number): string {
  const magnitude = Math.abs(thousands);
  return magnitude > 0 && magnitude < 10 ? formatOneDecimal(thousands) : formatWhole(thousands);
}
