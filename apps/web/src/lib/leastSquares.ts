/** The value of a series in one year. */
export interface YearValue {
  year: number;
  value: number;
}

/** Arithmetic mean. Needs at least one value. */
export function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** Sums a term over the points, with `x` and `y` centred on their means to simplify the fits. */
function centredSum(
  points: readonly YearValue[],
): (term: (x: number, y: number) => number) => number {
  const meanYear = mean(points.map(({ year }) => year));
  const meanValue = mean(points.map(({ value }) => value));
  return (term) =>
    points.reduce((sum, { year, value }) => sum + term(year - meanYear, value - meanValue), 0);
}

/** Slope of the least-squares line, in units per year. Needs two different years. */
export function linearSlope(points: readonly YearValue[]): number {
  const sum = centredSum(points);
  return sum((x, y) => x * y) / sum((x) => x ** 2);
}

/** Twice the quadratic coefficient of the least-squares parabola. Needs three different years. */
export function quadraticAcceleration(points: readonly YearValue[]): number {
  const sum = centredSum(points);
  const x2 = sum((x) => x ** 2);
  const x3 = sum((x) => x ** 3);
  const x4 = sum((x) => x ** 4);
  const xy = sum((x, y) => x * y);
  const x2y = sum((x, y) => x ** 2 * y);
  const quadratic = (x2y - (x3 * xy) / x2) / (x4 - x2 ** 2 / points.length - x3 ** 2 / x2);
  return 2 * quadratic;
}
