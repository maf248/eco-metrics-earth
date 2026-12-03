import { formatSignedWhole, formatWhole, MINUS_SIGN } from '@/lib/formatNumber';
import { GLACIER_GT_PER_MM_SEA_LEVEL, ICE_TO_WATER_RATIO } from '@eco-metrics/shared';
import type {
  GlacierGlobalMassChangeData,
  ReferenceGlaciersData,
  SeaIceData,
} from '@eco-metrics/shared';

/**
 * How many Septembers each end of the sea ice comparison averages. One unusual September cannot
 * drive a change over a record, so each end is the mean of ten monthly means.
 */
export const SEA_ICE_COMPARISON_WINDOW_YEARS = 10;

/** The real minus sign, never the ASCII hyphen. */

/** The confidence level of GlaMBIE's uncertainty (the Nature paper reports results at 1.96 sigma). */
export const GLAMBIE_CONFIDENCE_PERCENT = 95;

/** Short label of that level, for column headers and tooltips. */
export const GLAMBIE_UNCERTAINTY_LEVEL = `${GLAMBIE_CONFIDENCE_PERCENT}% CI`;

/** Rounds to two significant figures: `6542.49` becomes `6500`. */
export function roundToTwoSignificantFigures(value: number): number {
  if (value === 0) {
    return 0;
  }
  const magnitude = 10 ** (Math.floor(Math.log10(Math.abs(value))) - 1);
  return Math.round(value / magnitude) * magnitude;
}

/** Running sum of a series: index `i` is the total of the values up to and including `i`. */
export function cumulativeSum(values: readonly number[]): number[] {
  let total = 0;
  return values.map((value) => {
    total += value;
    return total;
  });
}

/** Millimetres of global mean sea level a mass of ice (Gt, negative or positive) stands for. */
export function seaLevelMillimetres(gigatonnes: number): number {
  return gigatonnes / GLACIER_GT_PER_MM_SEA_LEVEL;
}

/** Metres of ice for metres of water equivalent: ice is 0.9 times as dense as water. */
export function iceMetresFromWater(waterMetres: number): number {
  return waterMetres / ICE_TO_WATER_RATIO;
}

/** `2000–2023`, with the en dash the site uses for ranges. */
export function yearRange(start: number, end: number): string {
  return `${start}–${end}`;
}

const metresFormatters = new Map<number, Intl.NumberFormat>();

/** One formatter per number of decimals, created on first use. */
function metresFormatter(decimals: number): Intl.NumberFormat {
  let formatter = metresFormatters.get(decimals);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    metresFormatters.set(decimals, formatter);
  }
  return formatter;
}

/** A number with a real minus sign and `decimals` decimals, thousands separated: `−1.2`. */
export function formatMetres(value: number, decimals = 1): string {
  return metresFormatter(decimals).format(value).replace('-', MINUS_SIGN);
}

/** The first key figure: ice the reference glaciers lost since the reference year. */
export interface ReferenceGlacierFigure {
  /** Whole metres of ice (the headline). */
  iceMetres: number;
  /** Whole metres of water equivalent. */
  waterMetres: number;
  /** First and last year of the period, `1970` and `2025`. */
  referenceYear: number;
  endYear: number;
  /** Reference glaciers behind the last year. */
  glaciers: number;
  /** The most negative year of the record and its balance in m w.e. (one decimal, signed text). */
  record: { year: number; text: string };
}

export function deriveReferenceGlacierFigure(
  data: ReferenceGlaciersData,
): ReferenceGlacierFigure | undefined {
  const last = data.cumulative.length - 1;
  if (last < 0) {
    return undefined;
  }
  const water = -data.cumulative[last] / 1000;
  const lowest = data.annual.indexOf(Math.min(...data.annual));
  return {
    iceMetres: Math.round(iceMetresFromWater(water)),
    waterMetres: Math.round(water),
    referenceYear: data.referenceYear,
    endYear: data.endYear,
    glaciers: data.count[last],
    record: {
      year: data.startYear + lowest,
      text: formatMetres(data.annual[lowest] / 1000),
    },
  };
}

/** The second key figure: ice lost by the world's glaciers over the whole period. */
export interface GlobalLossFigure {
  /** Whole gigatonnes lost (a positive number). */
  gigatonnes: number;
  /** Unrounded total lost, for the intro sentence. */
  totalGigatonnes: number;
  startYear: number;
  endYear: number;
  /** Whole millimetres of sea level rise. */
  seaLevelMillimetres: number;
  /** Mean annual loss of the first and the second half of the period, in whole Gt a year. */
  halves?: {
    first: { startYear: number; endYear: number; gigatonnesPerYear: number };
    second: { startYear: number; endYear: number; gigatonnesPerYear: number };
  };
}

function meanLoss(values: readonly number[]): number {
  return -values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function deriveGlobalLossFigure(
  data: GlacierGlobalMassChangeData,
): GlobalLossFigure | undefined {
  const { gt, startYear, endYear } = data;
  if (gt.length === 0) {
    return undefined;
  }
  const total = -gt.reduce((sum, value) => sum + value, 0);
  // Two halves of the same length: an odd period leaves its middle year out of both.
  const half = Math.floor(gt.length / 2);
  const halves =
    half >= 1
      ? {
          first: {
            startYear,
            endYear: startYear + half - 1,
            gigatonnesPerYear: Math.round(meanLoss(gt.slice(0, half))),
          },
          second: {
            startYear: endYear - half + 1,
            endYear,
            gigatonnesPerYear: Math.round(meanLoss(gt.slice(gt.length - half))),
          },
        }
      : undefined;
  return {
    gigatonnes: Math.round(total),
    totalGigatonnes: total,
    startYear,
    endYear,
    seaLevelMillimetres: Math.round(seaLevelMillimetres(total)),
    halves,
  };
}

/** The third key figure: Arctic September extent, latest ten Septembers against the first ten. */
export interface SeaIceFigure {
  /** Whole percent change (negative for a loss), from the unrounded window means. */
  percent: number;
  /** `−36%` or `+5%`, with the real minus sign. */
  percentText: string;
  /** Mean September extent of each window, million km2, two decimals. */
  firstMean: string;
  latestMean: string;
  firstWindow: { startYear: number; endYear: number };
  latestWindow: { startYear: number; endYear: number };
}

const twoDecimals = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * The change in the Arctic September extent between the first and the latest
 * `SEA_ICE_COMPARISON_WINDOW_YEARS` Septembers of the record. Only Septembers with a mean count
 * (a month that is complete); with fewer than two windows' worth the figure does not exist.
 */
export function deriveSeaIceFigure(data: SeaIceData): SeaIceFigure | undefined {
  const arctic = data.hemispheres.find(({ id }) => id === 'arctic');
  if (!arctic) {
    return undefined;
  }
  const { startYear, mean } = arctic.september;
  const septembers = mean.flatMap((value, index) =>
    value === null ? [] : [{ year: startYear + index, value }],
  );
  const size = SEA_ICE_COMPARISON_WINDOW_YEARS;
  if (septembers.length < 2 * size) {
    return undefined;
  }
  const first = septembers.slice(0, size);
  const latest = septembers.slice(-size);
  const average = (window: typeof first): number =>
    window.reduce((sum, { value }) => sum + value, 0) / window.length;
  const firstMean = average(first);
  const latestMean = average(latest);
  const percent = Math.round((latestMean / firstMean - 1) * 100);
  return {
    percent,
    percentText: `${percent > 0 ? '+' : percent < 0 ? MINUS_SIGN : ''}${Math.abs(percent)}%`,
    firstMean: twoDecimals.format(firstMean),
    latestMean: twoDecimals.format(latestMean),
    firstWindow: { startYear: first[0].year, endYear: first[size - 1].year },
    latestWindow: { startYear: latest[0].year, endYear: latest[size - 1].year },
  };
}

/** The glacier clause of the intro: the total rounded to two significant figures. */
function glacierClause({ totalGigatonnes, startYear, endYear }: GlobalLossFigure): string {
  const rounded = formatWhole(Math.abs(roundToTwoSignificantFigures(totalGigatonnes)));
  const verb = totalGigatonnes >= 0 ? 'lost' : 'gained';
  return `Glaciers worldwide ${verb} ${rounded} billion tonnes of ice from ${startYear} to ${endYear}`;
}

/** The sea ice clause of the intro, from the same figure as the third key figure. */
function seaIceClause({ percent, firstWindow }: SeaIceFigure): string {
  const window = yearRange(firstWindow.startYear, firstWindow.endYear);
  if (percent === 0) {
    return `Arctic summer sea ice is about the same as in ${window}`;
  }
  const direction = percent < 0 ? 'smaller' : 'larger';
  return `Arctic summer sea ice is ${Math.abs(percent)}% ${direction} than in ${window}`;
}

/**
 * The one-sentence intro of the page, built from the payloads: glaciers from the global
 * payload, sea ice from the same figure as the third key figure. A clause without its payload is
 * left out; with neither there is no intro.
 */
export function buildGlacierIntro(
  loss: GlobalLossFigure | undefined,
  seaIce: SeaIceFigure | undefined,
): string | undefined {
  if (loss && seaIce) {
    return `${glacierClause(loss)}, and ${seaIceClause(seaIce)}.`;
  }
  if (loss) {
    return `${glacierClause(loss)}.`;
  }
  return seaIce ? `${seaIceClause(seaIce)}.` : undefined;
}

/** Signed whole number for tooltips and tables: `−1,474`. */
export function formatSignedGigatonnes(value: number): string {
  return formatSignedWhole(Math.round(value));
}
