import { linearSlope, quadraticAcceleration } from '@/lib/leastSquares';

const series = (years: number[], valueOf: (year: number) => number) =>
  years.map((year) => ({ year, value: valueOf(year) }));

const YEARS = [1993, 1994, 1995, 1996, 1997, 1998];

describe('linearSlope', () => {
  it('should return the slope of an exact line', () => {
    expect(linearSlope(series(YEARS, (year) => 3 * year - 5000))).toBeCloseTo(3, 10);
  });

  it('should fit points that are not on a line', () => {
    // Σxy / Σx² with x = −1, 0, 1: (4 − 0) / 2.
    const points = [
      { year: 2000, value: 0 },
      { year: 2001, value: 5 },
      { year: 2002, value: 4 },
    ];

    expect(linearSlope(points)).toBeCloseTo(2, 10);
  });
});

describe('quadraticAcceleration', () => {
  const parabola = (year: number) => 0.04 * (year - 1993) ** 2 + 2 * year;

  it('should return twice the quadratic coefficient of an exact parabola', () => {
    expect(quadraticAcceleration(series(YEARS, parabola))).toBeCloseTo(0.08, 8);
  });

  it('should hold with missing years, which leave the years unevenly spaced', () => {
    expect(quadraticAcceleration(series([1993, 1994, 1999, 2010], parabola))).toBeCloseTo(0.08, 8);
  });

  it('should be zero on a line and negative when the pace slows down', () => {
    expect(quadraticAcceleration(series(YEARS, (year) => 3 * year))).toBeCloseTo(0, 8);
    expect(quadraticAcceleration(series(YEARS, (year) => -((year - 1990) ** 2)))).toBeCloseTo(
      -2,
      8,
    );
  });
});
