import { formatOneDecimal, formatWhole } from '@/lib/formatNumber';
import {
  findLeakageRegion,
  findWasteRegion,
  recycledShareAt,
  wasteTotalAt,
} from '@/lib/plasticWaste';
import { PLASTIC_WORLD_REGION_ID } from '@eco-metrics/shared';
import type { PlasticLeakageData, PlasticWasteData, PlasticsUseData } from '@eco-metrics/shared';

export interface RecycledFigure {
  /** Whole percent of the last year, `9%`. */
  value: string;
  year: number;
  /** The label with its year, `Plastic waste that gets recycled, 2019`. */
  label: string;
  /** `32.8 Mt of 353 Mt of plastic waste in 2019`. */
  amount: string;
  /** `4% in 2000`. */
  first: string;
}

export function deriveRecycledFigure(waste: PlasticWasteData): RecycledFigure | undefined {
  const world = findWasteRegion(waste);
  if (!world) {
    return undefined;
  }
  const last = waste.endYear - waste.startYear;
  const total = wasteTotalAt(world, last);
  if (total <= 0 || wasteTotalAt(world, 0) <= 0) {
    return undefined;
  }
  return {
    value: `${Math.round(recycledShareAt(world, last))}%`,
    year: waste.endYear,
    label: `Plastic waste that gets recycled, ${waste.endYear}`,
    amount: `${formatOneDecimal(world.recycled[last])}\u00a0Mt of ${formatWhole(total)}\u00a0Mt of plastic waste in ${waste.endYear}`,
    first: `It was ${Math.round(recycledShareAt(world, 0))}% in ${waste.startYear}`,
  };
}

export interface LeakageFigure {
  /** Whole Mt, `22`. */
  value: string;
  year: number;
  /** `19.4 Mt larger pieces and 2.7 Mt microplastics`. */
  parts: string;
  /** `6.1 Mt of it reaches rivers, lakes and the ocean`. */
  aquatic: string;
}

export function deriveLeakageFigure(leakage: PlasticLeakageData): LeakageFigure | undefined {
  const environment = leakage.environment.regions.find(({ id }) => id === PLASTIC_WORLD_REGION_ID);
  const world = findLeakageRegion(leakage);
  const index = leakage.environment.year - leakage.startYear;
  if (!environment || !world || index < 0 || index >= world.toWater.length) {
    return undefined;
  }
  return {
    value: formatWhole(environment.macro + environment.micro),
    year: leakage.environment.year,
    parts: `${formatOneDecimal(environment.macro)}\u00a0Mt larger pieces and ${formatOneDecimal(environment.micro)}\u00a0Mt microplastics`,
    aquatic: `${formatOneDecimal(world.toWater[index])}\u00a0Mt of it reaches rivers, lakes and the ocean`,
  };
}

export interface OceanStockFigure {
  /** Whole Mt, `30`. */
  value: string;
  year: number;
  /** `109 Mt more in rivers and lakes`. */
  rivers: string;
  /** `1.7 Mt more reached the ocean in 2019`. */
  flow: string;
}

export function deriveOceanStockFigure(leakage: PlasticLeakageData): OceanStockFigure | undefined {
  const world = findLeakageRegion(leakage);
  if (!world || world.oceanStock.length === 0) {
    return undefined;
  }
  const last = world.oceanStock.length - 1;
  return {
    value: formatWhole(world.oceanStock[last]),
    year: leakage.endYear,
    rivers: `${formatWhole(world.riversStock[last])}\u00a0Mt more in rivers and lakes`,
    flow: `${formatOneDecimal(world.toOcean[last])}\u00a0Mt more reached the ocean in ${leakage.endYear}`,
  };
}

export interface SecondaryUse {
  primary: string;
  secondary: string;
  total: string;
  /** Whole percent. */
  share: string;
  year: number;
}

/** The last year's recycled (secondary) plastic as a share of the world use. */
export function deriveSecondaryUse(use: PlasticsUseData): SecondaryUse | undefined {
  const last = use.world.use.length - 1;
  if (last < 0 || use.world.use[last] <= 0) {
    return undefined;
  }
  return {
    primary: formatWhole(use.world.primary[last]),
    secondary: formatWhole(use.world.secondary[last]),
    total: formatWhole(use.world.use[last]),
    share: `${Math.round((use.world.secondary[last] / use.world.use[last]) * 100)}%`,
    year: use.endYear,
  };
}
