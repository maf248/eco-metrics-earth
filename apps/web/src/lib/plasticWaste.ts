import { formatOneDecimal, formatWhole } from '@/lib/formatNumber';
import { PLASTIC_FATE_IDS, PLASTIC_WORLD_REGION_ID } from '@eco-metrics/shared';
import type {
  PlasticFateId,
  PlasticLeakageData,
  PlasticLeakageRegion,
  PlasticWasteData,
  PlasticWasteRegion,
} from '@eco-metrics/shared';

/** Readable names of the four fates, in stacking order (bottom to top). */
export const PLASTIC_FATE_LABELS: Record<PlasticFateId, string> = {
  recycled: 'Recycled',
  incinerated: 'Incinerated',
  landfilled: 'Landfilled',
  mismanaged: 'Mismanaged or littered',
};

/** Below this recycled share the intro says "less than 1 tonne in 10" instead of a number. */
export const PLASTIC_INTRO_SHARE_THRESHOLD = 10;

/** The region of the payload with this id (World by default), or `undefined`. */
export function findWasteRegion(
  data: Pick<PlasticWasteData, 'regions'>,
  id: string = PLASTIC_WORLD_REGION_ID,
): PlasticWasteRegion | undefined {
  return data.regions.find((region) => region.id === id);
}

export function findLeakageRegion(
  data: Pick<PlasticLeakageData, 'regions'>,
  id: string = PLASTIC_WORLD_REGION_ID,
): PlasticLeakageRegion | undefined {
  return data.regions.find((region) => region.id === id);
}

/** Total waste of the year at `index`: the four fates added. */
export function wasteTotalAt(region: PlasticWasteRegion, index: number): number {
  return PLASTIC_FATE_IDS.reduce((sum, fate) => sum + region[fate][index], 0);
}

/** Percent (0 to 100) of the total each fate is in the year at `index`; all 0 for an empty year. */
export function fateSharesAt(
  region: PlasticWasteRegion,
  index: number,
): Record<PlasticFateId, number> {
  const total = wasteTotalAt(region, index);
  return Object.fromEntries(
    PLASTIC_FATE_IDS.map((fate) => [fate, total === 0 ? 0 : (region[fate][index] / total) * 100]),
  ) as Record<PlasticFateId, number>;
}

/** Percent (0 to 100) of the waste of the year at `index` that is recycled. */
export function recycledShareAt(region: PlasticWasteRegion, index: number): number {
  return fateSharesAt(region, index).recycled;
}

/**
 * The four fates of a year as whole percents, each rounded on its own (the labels of the last bar:
 * 9, 19, 49 and 22 for the world in 2019, which add up to 99, within rounding of 100).
 */
export function wholePercentsAt(
  region: PlasticWasteRegion,
  index: number,
): Record<PlasticFateId, number> {
  const shares = fateSharesAt(region, index);
  return Object.fromEntries(
    PLASTIC_FATE_IDS.map((fate) => [fate, Math.round(shares[fate])]),
  ) as Record<PlasticFateId, number>;
}

/**
 * Mt with the precision its size needs: whole from 10 Mt, one decimal from 1 to 10 Mt and two
 * significant figures below 1 Mt (small regions leak 0.002 Mt, which one decimal would print as 0.0).
 */
export function formatMt(value: number): string {
  const magnitude = Math.abs(value);
  if (magnitude >= 10) {
    return formatWhole(value);
  }
  if (magnitude >= 1) {
    return formatOneDecimal(value);
  }
  if (magnitude === 0) {
    return '0';
  }
  return Number(value.toPrecision(2)).toString();
}

/**
 * The intro of the page, from the world recycled share of the last year: below 10% "less than 1
 * tonne in 10 is recycled", otherwise the whole percent.
 */
export function buildPlasticIntro(waste: PlasticWasteData): string | undefined {
  const world = findWasteRegion(waste);
  if (!world) {
    return undefined;
  }
  const last = waste.endYear - waste.startYear;
  if (wasteTotalAt(world, last) <= 0) {
    return undefined;
  }
  const share = recycledShareAt(world, last);
  const recycled =
    share < PLASTIC_INTRO_SHARE_THRESHOLD
      ? 'less than 1 tonne in 10 is recycled'
      : `${Math.round(share)}% is recycled`;
  return `Of the plastic we throw away, ${recycled}. The rest is buried, burned or ends up in nature, and some of it ends up in the ocean.`;
}
