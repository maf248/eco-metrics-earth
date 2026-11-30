import {
  airQualityChanges,
  guidelineSentence,
  lifeLostSentence,
  peakOf,
  sincePeakSentence,
} from '@/lib/airQualityFigures';
import { segmentsText, type TextSegment } from '@/lib/textSegments';

import { EXPOSURE_FIXTURE, LIFE_EXPECTANCY_FIXTURE, PM25_FIXTURE } from '../fixtures/airQuality';

const text = (segments: TextSegment[] | undefined): string | undefined =>
  segments && segmentsText(segments);

const withWorld = (pm25: (number | null)[]) => ({
  ...PM25_FIXTURE,
  entities: [{ ...PM25_FIXTURE.entities[0], pm25 }, ...PM25_FIXTURE.entities.slice(1)],
});

describe('lifeLostSentence', () => {
  it('should say what dirty air takes off the average life', () => {
    expect(text(lifeLostSentence(LIFE_EXPECTANCY_FIXTURE))).toBe(
      'Dirty air takes 1.9 years off the average life.',
    );
  });

  it('should be absent without a World value', () => {
    expect(
      lifeLostSentence({
        ...LIFE_EXPECTANCY_FIXTURE,
        entities: LIFE_EXPECTANCY_FIXTURE.entities.slice(1),
      }),
    ).toBeUndefined();
  });
});

describe('guidelineSentence', () => {
  it('should give the share of people and the places that meet the guideline', () => {
    expect(text(guidelineSentence(PM25_FIXTURE, EXPOSURE_FIXTURE))).toBe(
      'In 2024, 99.5% of people breathed air above the level recommended by the World Health Organization (WHO). Only 2 of 6 places met it, and all of them are islands.',
    );
  });

  it('should not say islands when a mainland place meets the guideline', () => {
    const entities = PM25_FIXTURE.entities.map((entity) =>
      entity.code === 'HUN' ? { ...entity, pm25: [20, 15, 4.9] } : entity,
    );

    expect(text(guidelineSentence({ ...PM25_FIXTURE, entities }, EXPOSURE_FIXTURE))).toMatch(
      /Only 3 of 6 places met it\.$/,
    );
  });

  it('should stand alone without exposure data or without its year', () => {
    const expected =
      'In 2024, only 2 of 6 places met the level recommended by the World Health Organization (WHO), and all of them are islands.';

    expect(text(guidelineSentence(PM25_FIXTURE))).toBe(expected);
    expect(
      text(
        guidelineSentence(PM25_FIXTURE, {
          ...EXPOSURE_FIXTURE,
          endYear: 2023,
          aboveGuideline: [99.7, 99.6],
        }),
      ),
    ).toBe(expected);
  });

  it('should be absent without any place', () => {
    expect(
      guidelineSentence({ ...PM25_FIXTURE, entities: PM25_FIXTURE.entities.slice(0, 1) }),
    ).toBeUndefined();
  });
});

describe('sincePeakSentence', () => {
  it('should compare the latest year with the worst one', () => {
    expect(text(sincePeakSentence(PM25_FIXTURE))).toBe(
      'There is progress: the air the average person breathes is 17% cleaner than at its worst, in 2022.',
    );
  });

  it('should be absent when the latest year is the worst or has no value', () => {
    expect(sincePeakSentence(withWorld([30, 33, 36]))).toBeUndefined();
    expect(sincePeakSentence(withWorld([30, 33, null]))).toBeUndefined();
  });
});

describe('peakOf', () => {
  it('should find the first highest value and skip blanks', () => {
    expect(peakOf([null, 3, 5, 5, 1], 2000)).toEqual({ year: 2002, value: 5 });
    expect(peakOf([null], 2000)).toBeUndefined();
  });
});

describe('airQualityChanges', () => {
  it('should list falls and rises among the larger places', () => {
    const changes = airQualityChanges(PM25_FIXTURE, LIFE_EXPECTANCY_FIXTURE);

    expect(changes).toMatchObject({ startYear: 2022, endYear: 2024, places: 3, cleaner: 1 });
    expect(changes.falls).toEqual([
      { code: 'HUN', iso2: 'HU', name: 'Hungary', from: 20, to: 10, percent: -50 },
    ]);
    expect(changes.rises.map(({ code, percent }) => [code, Math.round(percent)])).toEqual([
      ['IND', 25],
      ['ARG', 4],
    ]);
  });

  it('should leave out a place without both values', () => {
    const entities = PM25_FIXTURE.entities.map((entity) =>
      entity.code === 'HUN' ? { ...entity, pm25: [null, 15, 10] } : entity,
    );

    expect(airQualityChanges({ ...PM25_FIXTURE, entities }, LIFE_EXPECTANCY_FIXTURE)).toMatchObject(
      { places: 2, falls: [] },
    );
  });
});
