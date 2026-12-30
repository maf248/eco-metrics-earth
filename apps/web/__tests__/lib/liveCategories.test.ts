import { CATEGORY_SKELETONS } from '@/lib/categorySkeletons';
import {
  LIVE_CATEGORIES,
  LIVE_CATEGORY_SUMMARIES,
  SUMMARY_MAX_LENGTH,
  isLiveCategory,
} from '@/lib/liveCategories';
import { ECO_CATEGORIES } from '@eco-metrics/shared';

import { PLACEHOLDER_CATEGORY, withoutCategory } from '../fixtures/withoutCategory';

describe('isLiveCategory', () => {
  it('should be true for a category with live data', () => {
    expect(isLiveCategory('co2-emissions')).toBe(true);
    expect(isLiveCategory('ocean-health')).toBe(true);
  });

  it('should be true for every category, since none is a placeholder any more', () => {
    for (const category of Object.values(ECO_CATEGORIES)) {
      expect(isLiveCategory(category)).toBe(true);
    }
  });

  it('should be false for a category the skeleton record leaves out', () => {
    // The placeholder is a test double: the record of a category with live data loses one entry.
    jest.isolateModules(() => {
      jest.doMock('@/lib/categorySkeletons', () => ({
        CATEGORY_SKELETONS: withoutCategory(CATEGORY_SKELETONS),
      }));
      const isolated =
        jest.requireActual<typeof import('@/lib/liveCategories')>('@/lib/liveCategories');

      expect(isolated.isLiveCategory(PLACEHOLDER_CATEGORY)).toBe(false);
      expect(isolated.isLiveCategory('co2-emissions')).toBe(true);
      expect(isolated.LIVE_CATEGORIES).not.toContain(PLACEHOLDER_CATEGORY);
    });
    jest.dontMock('@/lib/categorySkeletons');
  });
});

describe('LIVE_CATEGORIES', () => {
  it('should list the categories with live data in navigation order', () => {
    expect(LIVE_CATEGORIES).toEqual([
      'waste-recycling',
      'air-quality',
      'endangered-species',
      'global-temperature',
      'deforestation',
      'wildfires',
      'ocean-health',
      'co2-emissions',
      'reforestation',
      'glacier-melting',
      'plastic-pollution',
      'energy-sources',
      'water-footprint',
    ]);
  });

  it('should keep the order of ECO_CATEGORIES', () => {
    const navigationOrder = Object.values(ECO_CATEGORIES);
    const positions = LIVE_CATEGORIES.map((category) => navigationOrder.indexOf(category));

    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });
});

describe('LIVE_CATEGORY_SUMMARIES', () => {
  it('should hold a summary for every live category and for no other', () => {
    expect(Object.keys(LIVE_CATEGORY_SUMMARIES).sort()).toEqual([...LIVE_CATEGORIES].sort());
  });

  it('should hold a summary for exactly the categories that have a skeleton', () => {
    expect(Object.keys(LIVE_CATEGORY_SUMMARIES).sort()).toEqual(
      Object.keys(CATEGORY_SKELETONS).sort(),
    );
  });

  it('should keep every summary short enough for a card', () => {
    for (const summary of Object.values(LIVE_CATEGORY_SUMMARIES)) {
      expect(summary.length).toBeGreaterThan(0);
      expect(summary.length).toBeLessThanOrEqual(SUMMARY_MAX_LENGTH);
    }
  });
});
