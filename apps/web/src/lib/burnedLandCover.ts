import { BURNED_LAND_COVER_IDS } from '@eco-metrics/shared';
import type { BurnedLandCoverData, BurnedLandCoverId } from '@eco-metrics/shared';

/** Names of the types of land, as the page prints them. */
export const LAND_COVER_NAMES: Record<BurnedLandCoverId, string> = {
  savannas: 'Savannas',
  shrublandsGrasslands: 'Shrublands and grasslands',
  forests: 'Forests',
  croplands: 'Croplands',
  other: 'Other land',
};

export interface LandCoverShare {
  id: BurnedLandCoverId;
  name: string;
  /** Percentage of everything that burned in the year, `other` included in the total. */
  percent: number;
}

export interface LandCoverYear {
  year: number;
  shares: LandCoverShare[];
}

/**
 * How the burned area of the world splits by type of land in the latest year that has a value
 * for every type. `undefined` when there is none, or when nothing burned.
 */
export function latestLandCoverShares({
  startYear,
  endYear,
  world,
}: Pick<BurnedLandCoverData, 'startYear' | 'endYear' | 'world'>): LandCoverYear | undefined {
  for (let year = endYear; year >= startYear; year -= 1) {
    const values = BURNED_LAND_COVER_IDS.map((id) => ({ id, value: world[id][year - startYear] }));
    const total = values.reduce((sum, { value }) => sum + (value ?? 0), 0);
    if (total > 0 && values.every(({ value }) => value !== null)) {
      return {
        year,
        shares: values.map(({ id, value }) => ({
          id,
          name: LAND_COVER_NAMES[id],
          percent: ((value ?? 0) / total) * 100,
        })),
      };
    }
  }
  return undefined;
}
