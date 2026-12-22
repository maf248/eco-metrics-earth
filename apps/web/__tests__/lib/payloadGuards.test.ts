import {
  hasNumbers,
  hasStrings,
  isBaseline,
  isCreditedOrigin,
  isDataSourceOrigin,
  isFiniteNumber,
  isIsoDate,
  isIsoDateArray,
  isNonEmptyArray,
  isNumberArray,
  isNumberOrNullArray,
  isPublication,
  isRecord,
  isYearAlignedCountryData,
  yearLength,
} from '@/lib/payloadGuards';
import { listYears } from '@/lib/yearRange';

const world = { code: 'OWID_WRL', iso2: null, name: 'World', anomaly: [0.1, null, 0.3] };
const argentina = { code: 'ARG', iso2: 'AR', name: 'Argentina', anomaly: [-0.1, 0, null] };

const valid = { startYear: 2000, endYear: 2002, entities: [world, argentina] };

describe('isRecord', () => {
  it('should accept an object only', () => {
    expect(isRecord({})).toBe(true);
    expect([null, undefined, 'text', 1].some(isRecord)).toBe(false);
  });

  it('should reject an array', () => {
    expect(isRecord([])).toBe(false);
  });
});

describe('isFiniteNumber', () => {
  it('should accept finite numbers only', () => {
    expect([0, -1, 2.5].every(isFiniteNumber)).toBe(true);
    expect([Number.NaN, Number.POSITIVE_INFINITY, '1', null].some(isFiniteNumber)).toBe(false);
  });
});

describe('isNonEmptyArray', () => {
  it('should accept an array with items only', () => {
    expect(isNonEmptyArray([null])).toBe(true);
    expect(isNonEmptyArray([])).toBe(false);
    expect(isNonEmptyArray({ length: 1 })).toBe(false);
  });
});

describe('isNumberArray', () => {
  it('should accept only finite numbers of the right length', () => {
    expect(isNumberArray([1, 2], 2)).toBe(true);
    expect(isNumberArray([1, 2], 3)).toBe(false);
    expect(isNumberArray([1, null], 2)).toBe(false);
  });
});

describe('hasNumbers', () => {
  it('should require a finite number under every key', () => {
    expect(hasNumbers({ a: 1, b: 0 }, ['a', 'b'])).toBe(true);
    expect(hasNumbers({ a: 1 }, ['a', 'b'])).toBe(false);
    expect(hasNumbers(null, ['a'])).toBe(false);
  });
});

describe('isPublication', () => {
  it('should require a title and a citation', () => {
    expect(isPublication({ title: 'Outlook', citation: 'OECD (2022)' })).toBe(true);
    expect(isPublication({ title: 'Outlook' })).toBe(false);
  });
});

describe('yearLength', () => {
  it('should count both ends of the range', () => {
    expect(yearLength({ startYear: 2000, endYear: 2002 })).toBe(3);
    expect(yearLength({ startYear: 2000, endYear: 2000 })).toBe(1);
  });

  it('should be undefined for an inverted or non-numeric range', () => {
    expect(yearLength({ startYear: 2002, endYear: 2000 })).toBeUndefined();
    expect(yearLength({ startYear: '2000', endYear: 2002 })).toBeUndefined();
    expect(yearLength({ startYear: 2000 })).toBeUndefined();
  });
});

describe('isNumberOrNullArray', () => {
  it('should accept numbers and nulls of the right length', () => {
    expect(isNumberOrNullArray([1, null, -2], 3)).toBe(true);
  });

  it.each([
    ['a wrong length', [1, 2], 3],
    ['a string element', [1, 'a', 3], 3],
    ['a non-array', 'abc', 3],
  ])('should reject %s', (_label, value, length) => {
    expect(isNumberOrNullArray(value, length)).toBe(false);
  });
});

describe('hasStrings', () => {
  it('should accept an object whose keys are strings', () => {
    expect(hasStrings({ a: 'x', b: 'y' }, ['a', 'b'])).toBe(true);
  });

  it.each([
    ['a missing key', { a: 'x' }],
    ['a non-string value', { a: 'x', b: 1 }],
    ['null', null],
    ['a primitive', 'text'],
  ])('should reject %s', (_label, value) => {
    expect(hasStrings(value, ['a', 'b'])).toBe(false);
  });
});

describe('isYearAlignedCountryData', () => {
  it('should accept aligned arrays for every measure key with World present', () => {
    expect(isYearAlignedCountryData(valid, ['anomaly'])).toBe(true);
  });

  it('should require the array of every given measure key', () => {
    expect(isYearAlignedCountryData(valid, ['anomaly', 'other'])).toBe(false);
  });

  it('should reject a misaligned array', () => {
    const data = { ...valid, entities: [world, { ...argentina, anomaly: [1, 2] }] };

    expect(isYearAlignedCountryData(data, ['anomaly'])).toBe(false);
  });

  it('should reject a payload without the World entity', () => {
    expect(isYearAlignedCountryData({ ...valid, entities: [argentina] }, ['anomaly'])).toBe(false);
  });

  it('should reject empty entities, an inverted range and non-objects', () => {
    expect(isYearAlignedCountryData({ ...valid, entities: [] }, ['anomaly'])).toBe(false);
    expect(isYearAlignedCountryData({ ...valid, endYear: 1990 }, ['anomaly'])).toBe(false);
    expect(isYearAlignedCountryData({ ...valid, startYear: '2000' }, ['anomaly'])).toBe(false);
    expect(isYearAlignedCountryData(null, ['anomaly'])).toBe(false);
  });

  it('should reject an entity with a bad iso2 or without a name', () => {
    expect(
      isYearAlignedCountryData({ ...valid, entities: [world, { ...argentina, iso2: 5 }] }, [
        'anomaly',
      ]),
    ).toBe(false);
    expect(
      isYearAlignedCountryData({ ...valid, entities: [world, { ...argentina, name: 1 }] }, [
        'anomaly',
      ]),
    ).toBe(false);
    expect(isYearAlignedCountryData({ ...valid, entities: [world, null] }, ['anomaly'])).toBe(
      false,
    );
  });
});

describe('listYears', () => {
  it('should list every year of the range', () => {
    expect(listYears({ startYear: 2020, endYear: 2022 })).toEqual([2020, 2021, 2022]);
  });
});

describe('isDataSourceOrigin', () => {
  const origin = {
    producer: 'Producer',
    title: 'Dataset',
    url: 'https://producer.example',
    license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  };

  it('should accept an origin with and without the optional texts', () => {
    expect(isDataSourceOrigin(origin)).toBe(true);
    expect(isDataSourceOrigin({ ...origin, notice: 'n', citation: 'c', disclaimer: 'd' })).toBe(
      true,
    );
  });

  it.each([
    ['no license', { ...origin, license: undefined }],
    ['a license without a url', { ...origin, license: { name: 'x' } }],
    ['a missing title', { ...origin, title: undefined }],
    ['a non-string notice', { ...origin, notice: 5 }],
    ['null', null],
  ])('should reject %s', (_label, value) => {
    expect(isDataSourceOrigin(value)).toBe(false);
  });
});

describe('isCreditedOrigin', () => {
  const origin = {
    producer: 'Producer',
    title: 'Dataset',
    url: 'https://producer.example',
    license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  };

  it('should require the notice a license asks for', () => {
    expect(isCreditedOrigin({ ...origin, notice: 'Credit' })).toBe(true);
    expect(isCreditedOrigin(origin)).toBe(false);
    expect(isCreditedOrigin(null)).toBe(false);
  });
});

describe('isBaseline', () => {
  it('should accept an ordered reference period only', () => {
    expect(isBaseline({ startYear: 1991, endYear: 2020 })).toBe(true);
    expect(isBaseline({ startYear: 2020, endYear: 1991 })).toBe(false);
    expect(isBaseline({ startYear: '1991', endYear: 2020 })).toBe(false);
    expect(isBaseline(null)).toBe(false);
  });
});

describe('isIsoDate', () => {
  it.each(['2026-11-24', '2024-02-29'])('should accept %s', (value) => {
    expect(isIsoDate(value)).toBe(true);
  });

  it.each(['2025-02-29', '2025-13-01', '2025-02-31', '2025-1-1', '24/11/2026', '', 5, null])(
    'should reject %s',
    (value) => {
      expect(isIsoDate(value)).toBe(false);
    },
  );

  it('should check every item of an array', () => {
    expect(isIsoDateArray(['2026-11-24', '2026-11-25'])).toBe(true);
    expect(isIsoDateArray(['2026-11-24', 'x'])).toBe(false);
    expect(isIsoDateArray('2026-11-24')).toBe(false);
  });
});
