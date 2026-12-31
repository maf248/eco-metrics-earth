import { segmentsText } from '@/lib/textSegments';
import { buildWildfiresKeyFigures } from '@/lib/wildfiresKeyFigures';
import type { BurnedAreaData } from '@eco-metrics/shared';

import { BURNED_AREA_FIXTURE } from '../fixtures/wildfires';

const world = (startYear: number, area: (number | null)[]): BurnedAreaData => ({
  ...BURNED_AREA_FIXTURE,
  startYear,
  endYear: startYear + area.length - 1,
  entities: [{ ...BURNED_AREA_FIXTURE.entities[0], area, share: area.map(() => null) }],
});

const texts = (data: BurnedAreaData): string[] => {
  const figures = buildWildfiresKeyFigures(data);
  return figures ? [segmentsText(figures.latest), segmentsText(figures.highest)] : [];
};

describe('buildWildfiresKeyFigures', () => {
  it('should state the last year, the one before and the highest one', () => {
    expect(texts(BURNED_AREA_FIXTURE)).toEqual([
      'In 2025, 265 million hectares burned worldwide. In 2024, it was 351 million.',
      'The highest year since 2012 was 2015, with 444 million hectares.',
    ]);
  });

  it('should highlight the value of the last year', () => {
    expect(buildWildfiresKeyFigures(BURNED_AREA_FIXTURE)?.latest).toContainEqual({
      text: '265 million hectares',
      strong: true,
    });
  });

  it('should use the same words for a rise and for a fall', () => {
    const words = (data: BurnedAreaData): string[] =>
      texts(data).map((text) => text.replace(/\d+/g, '#'));

    expect(words(world(2012, [444e6, 300e6, 350e6]))).toEqual(
      words(world(2012, [444e6, 350e6, 300e6])),
    );
  });

  it('should follow a payload with one more year', () => {
    expect(texts(world(2012, [...BURNED_AREA_FIXTURE.entities[0].area, 240e6]))[0]).toBe(
      'In 2026, 240 million hectares burned worldwide. In 2025, it was 265 million.',
    );
  });

  it('should not repeat the value when the last year is the highest', () => {
    expect(texts(world(2012, [300e6, 350e6, 400e6]))[1]).toBe(
      '2014 is the highest year since 2012.',
    );
  });

  it('should leave out the previous year without a value', () => {
    expect(texts(world(2012, [444e6, null, 300e6]))[0]).toBe(
      'In 2014, 300 million hectares burned worldwide.',
    );
  });

  it('should give no figures without the last value or without the World', () => {
    expect(buildWildfiresKeyFigures(world(2012, [444e6, null]))).toBeUndefined();
    expect(buildWildfiresKeyFigures({ ...BURNED_AREA_FIXTURE, entities: [] })).toBeUndefined();
  });
});
