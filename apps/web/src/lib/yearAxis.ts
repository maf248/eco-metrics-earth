import { listYears } from '@/lib/yearRange';

/** An intermediate label keeps at least 1/8 of the range clear of each end (a label is about 30 px wide). */
const END_CLEARANCE_DIVISOR = 8;

/**
 * True for the first and last year of the range and for the multiples of `step` that sit at
 * least half a step (rounded up) away from both, so the ends are always labelled without
 * colliding with a neighbouring tick (1990, 2000, 2010 and 2019; 1950 to 2024 shows 2024 and not 2020). On a
 * long range the clearance grows to an eighth of it, so at 360 px the overlap guard never has to
 * choose between an end and its neighbour (1850 to 2024 keeps 2000 but not 2010).
 */
export function isLabelledYear(
  year: string,
  range: { startYear: number; endYear: number },
  step = 10,
): boolean {
  const value = Number(year);
  if (value === range.startYear || value === range.endYear) {
    return true;
  }
  const minGap = Math.max(
    Math.ceil(step / 2),
    Math.ceil((range.endYear - range.startYear) / END_CLEARANCE_DIVISOR),
  );
  return value % step === 0 && value - range.startYear >= minGap && range.endYear - value >= minGap;
}

/**
 * Category x axis for a chart of year-aligned values: every year is a category, the first and
 * last year are always labelled (and ticked) so the reader sees where the series starts and ends,
 * and so is every multiple of `step` (10 by default) that does not collide with an end. Ticks
 * align with the labels, which stays readable at 375 px; `hideOverlap` still guards collisions.
 */
export function buildYearAxis(range: { startYear: number; endYear: number }, step = 10) {
  const labelled = (_index: number, year: string) => isLabelledYear(year, range, step);
  return {
    type: 'category',
    data: listYears(range).map(String),
    boundaryGap: false,
    axisTick: { alignWithLabel: true, interval: labelled },
    // The ends are forced on: by default ECharts drops an end label that touches its
    // neighbour, and with these flags it drops the neighbour instead.
    axisLabel: { hideOverlap: true, showMinLabel: true, showMaxLabel: true, interval: labelled },
  };
}
