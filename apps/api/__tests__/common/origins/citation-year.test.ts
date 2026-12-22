import type { DataSourceOrigin } from '@eco-metrics/shared';

import { citationYear } from '../../../src/common/origins/citation-year';

const ORIGIN: DataSourceOrigin = {
  producer: 'Example Institute',
  title: 'Example dataset',
  url: 'https://example.org',
  license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
};

describe('citationYear', () => {
  it('should read the year in parentheses', () => {
    expect(citationYear({ ...ORIGIN, citation: 'Example et al. (2024). Pages 1990-2020.' })).toBe(
      2024,
    );
  });

  it('should throw when the citation has no year in parentheses or is missing', () => {
    expect(() => citationYear({ ...ORIGIN, citation: 'Example et al. 2024' })).toThrow(
      'has no year in parentheses',
    );
    expect(() => citationYear(ORIGIN)).toThrow('has no year in parentheses');
  });
});
