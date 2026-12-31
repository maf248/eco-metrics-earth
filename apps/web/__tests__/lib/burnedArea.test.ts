import {
  areaScale,
  BURNED_CLASS_BREAKS,
  BURNED_CLASS_LABELS,
  burnedAreaMapTitle,
  burnedClassPieces,
  burnedIn,
  burnedPlaceSentence,
  formatBurnedShare,
  formatHectares,
  rankBurnedPlaces,
  scaleValues,
} from '@/lib/burnedArea';

import { BURNED_AREA_FIXTURE, placeIn } from '../fixtures/wildfires';

describe('burned area formats', () => {
  it.each([
    [443_511_650, '444 million hectares'],
    [99_960_000, '100 million hectares'],
    [35_686_836, '35.7 million hectares'],
    [1_000_000, '1.0 million hectares'],
    [396_985, '396,985 hectares'],
    [1, '1 hectare'],
    [0, '0 hectares'],
  ])('should print %d hectares as "%s"', (value, text) => {
    expect(formatHectares(value)).toBe(text);
  });

  it('should tell a share that rounds to zero from a year without fires', () => {
    expect(formatBurnedShare(0, 12)).toBe('< 0.01%');
    expect(formatBurnedShare(0, 0)).toBe('0.00%');
    expect(formatBurnedShare(0, null)).toBe('0.00%');
    expect(formatBurnedShare(23.12, 14_954_086)).toBe('23.12%');
  });

  it('should pick the unit of an axis from the largest value', () => {
    expect(areaScale([null, 265e6]).unit).toBe('million hectares');
    expect(areaScale([397_253]).unit).toBe('thousand hectares');
    expect(areaScale([0, null]).unit).toBe('hectares');
    expect(scaleValues([2_000, null], areaScale([2_000]))).toEqual([2, null]);
  });

  it('should name the measure and the year in the title of the map', () => {
    expect(burnedAreaMapTitle('share', 2025)).toBe('Share of land burned, 2025');
    expect(burnedAreaMapTitle('area', 2012)).toBe('Hectares burned, 2012');
  });
});

describe('burned area classes', () => {
  it.each(['share', 'area'] as const)('should cover every %s value once', (measure) => {
    const pieces = burnedClassPieces(measure);
    const breaks = BURNED_CLASS_BREAKS[measure];

    expect(pieces).toHaveLength(BURNED_CLASS_LABELS[measure].length);
    expect(pieces[0]).toEqual({ lt: breaks[0] });
    expect(pieces.slice(1).map(({ gte }) => gte)).toEqual(breaks);
    expect(pieces.slice(1).map(({ lt }) => lt)).toEqual([...breaks.slice(1), undefined]);
  });
});

describe('burnedPlaceSentence', () => {
  const sentence = (code: string, year: number): string => {
    const place = placeIn(BURNED_AREA_FIXTURE, code);
    return burnedPlaceSentence(place.name, year, burnedIn(BURNED_AREA_FIXTURE, place, year));
  };

  it('should state both measures of a place', () => {
    expect(sentence('ESP', 2025)).toBe('Spain, 2025: 397,253 hectares burned, 0.79% of its land.');
  });

  it('should leave out a share that is not reported', () => {
    expect(sentence('ALA', 2025)).toBe('Aland Islands, 2025: 0 hectares burned.');
  });

  it('should say so when a year has no data', () => {
    expect(sentence('ESP', 1999)).toBe('Spain, 1999: no data.');
  });
});

describe('rankBurnedPlaces', () => {
  const names = (...args: Parameters<typeof rankBurnedPlaces>): string[] =>
    rankBurnedPlaces(...args).map(({ entity }) => entity.name);

  it('should rank by share without the World nor places without a value', () => {
    expect(names(BURNED_AREA_FIXTURE, 'share', 2025, 'descending')).toEqual([
      'South Sudan',
      'Spain',
      'Canada',
      'American Samoa',
    ]);
  });

  it('should rank by hectares in the year asked for', () => {
    expect(names(BURNED_AREA_FIXTURE, 'area', 2012, 'descending').slice(0, 3)).toEqual([
      'South Sudan',
      'Canada',
      'Spain',
    ]);
  });

  it('should share the rank of equal values and keep ranks when the order is reversed', () => {
    const rows = rankBurnedPlaces(BURNED_AREA_FIXTURE, 'area', 2025, 'ascending');

    expect(rows.map(({ entity, rank, text }) => [entity.name, rank, text])).toEqual([
      ['Aland Islands', 4, '0'],
      ['American Samoa', 4, '0'],
      ['Spain', 3, '397,253'],
      ['Canada', 2, '7,365,768'],
      ['South Sudan', 1, '14,954,086'],
    ]);
  });
});
