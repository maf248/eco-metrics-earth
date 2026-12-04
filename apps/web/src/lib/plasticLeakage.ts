import { findLeakageRegion, formatMt, wasteTotalAt } from '@/lib/plasticWaste';
import type { PlasticLeakageData, PlasticWasteData } from '@eco-metrics/shared';

export interface FunnelStep {
  id: 'waste' | 'mismanaged' | 'macro' | 'water' | 'ocean';
  label: string;
  /** Millions of tonnes, unrounded. */
  value: number;
  /** The value as text, `Mt` not included. */
  text: string;
}

export interface Funnel {
  year: number;
  steps: FunnelStep[];
  /** Beside the third step, outside the chain: microplastics and the total leaked to nature. */
  side: { micro: number; microText: string; total: number; totalText: string };
  /** True when the two waste steps could not be built (no shown `waste` payload). */
  withoutWaste: boolean;
}

/** The plastic waste of one region in the year of the funnel, in Mt. */
export interface FunnelWasteFigures {
  total: number;
  mismanaged: number;
}

/** The waste figures of every region of the payload, by region id, in one year. */
export type FunnelWaste = Readonly<Record<string, FunnelWasteFigures>>;

/**
 * The total and the mismanaged waste of every region in `year`, which is all the first two steps
 * of the funnel need. Regions without that year are left out.
 */
export function deriveFunnelWaste(waste: PlasticWasteData, year: number): FunnelWaste {
  const index = year - waste.startYear;
  const figures: Record<string, FunnelWasteFigures> = {};
  for (const region of waste.regions) {
    if (index >= 0 && index < region.recycled.length) {
      figures[region.id] = {
        total: wasteTotalAt(region, index),
        mismanaged: region.mismanaged[index],
      };
    }
  }
  return figures;
}

const LABELS: Record<FunnelStep['id'], string> = {
  waste: 'Plastic waste',
  mismanaged: 'Mismanaged or littered',
  macro: 'Larger pieces leaked to nature',
  water: 'Reached rivers, lakes and the ocean',
  ocean: 'Reached the ocean that year',
};

function step(id: FunnelStep['id'], value: number): FunnelStep {
  return { id, label: LABELS[id], value, text: formatMt(value) };
}

/**
 * The five steps of a region in the year of the `environment` figures, every one part of the step
 * before it (the microplastics are a side note: they do not come from waste). Without the
 * region's `waste` figures the first two steps are left out. `undefined` when the region is not in the leakage payload.
 */
export function buildFunnel(
  leakage: PlasticLeakageData,
  waste: FunnelWaste | undefined,
  regionId: string,
): Funnel | undefined {
  const region = findLeakageRegion(leakage, regionId);
  const environment = leakage.environment.regions.find(({ id }) => id === regionId);
  if (!region || !environment) {
    return undefined;
  }
  const year = leakage.environment.year;
  const index = year - leakage.startYear;
  const steps: FunnelStep[] = [];

  const regionWaste = waste?.[regionId];
  if (regionWaste) {
    steps.push(step('waste', regionWaste.total));
    steps.push(step('mismanaged', regionWaste.mismanaged));
  }
  steps.push(step('macro', environment.macro));
  steps.push(step('water', region.toWater[index]));
  steps.push(step('ocean', region.toOcean[index]));

  const total = environment.macro + environment.micro;
  return {
    year,
    steps,
    side: {
      micro: environment.micro,
      microText: formatMt(environment.micro),
      total,
      totalText: formatMt(total),
    },
    withoutWaste: regionWaste === undefined,
  };
}
