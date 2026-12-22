import {
  fail,
  requireDate,
  requireList,
  requireRecord,
} from '../../../src/common/validation/assertions';

describe('fail', () => {
  it('should throw an error with the message', () => {
    expect(() => fail('years is empty')).toThrow(new Error('years is empty'));
  });
});

describe('requireRecord, requireList and requireDate', () => {
  it('should return a valid value as is', () => {
    const record = { a: 1 };
    const list = [1, 2];

    expect(requireRecord(record, 'waste')).toBe(record);
    expect(requireList(list, 'regions')).toBe(list);
    expect(requireDate('2026-11-23', 'retrieved')).toBe('2026-11-23');
  });

  it('should throw naming the value that is wrong', () => {
    expect(() => requireRecord([], 'waste')).toThrow('waste is not an object');
    expect(() => requireList({}, 'regions')).toThrow('regions is not a list');
    expect(() => requireDate('23/11/2026', 'retrieved')).toThrow(
      'retrieved is not a YYYY-MM-DD date',
    );
  });
});
