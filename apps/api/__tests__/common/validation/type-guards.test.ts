import { isFiniteNumber, isIsoDate, isRecord } from '../../../src/common/validation/type-guards';

describe('isRecord', () => {
  it('should accept an object, empty or not', () => {
    expect(isRecord({})).toBe(true);
    expect(isRecord({ a: 1 })).toBe(true);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an array', [1]],
    ['a primitive', 'text'],
  ])('should reject %s', (_label, value) => {
    expect(isRecord(value)).toBe(false);
  });
});

describe('isFiniteNumber', () => {
  it('should accept zero, negative and decimal numbers', () => {
    expect([0, -1, 2.5].every(isFiniteNumber)).toBe(true);
  });

  it.each([
    ['NaN', Number.NaN],
    ['an infinity', Number.POSITIVE_INFINITY],
    ['a numeric string', '1'],
    ['null', null],
  ])('should reject %s', (_label, value) => {
    expect(isFiniteNumber(value)).toBe(false);
  });
});

describe('isIsoDate', () => {
  it('should accept an existing calendar date', () => {
    expect(isIsoDate('2026-11-23')).toBe(true);
  });

  it.each([
    ['a date that does not exist', '2025-02-31'],
    ['a timestamp', '2026-11-23T00:00:00Z'],
    ['a non-string', 20261123],
  ])('should reject %s', (_label, value) => {
    expect(isIsoDate(value)).toBe(false);
  });
});
