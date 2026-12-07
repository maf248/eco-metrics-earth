import { derivePlantedGrowth, findCompositionWorld } from '@/lib/forestComposition';
import { formatOneDecimal, formatWhole } from '@/lib/formatNumber';
import type {
  DataSourceOrigin,
  ForestCompositionData,
  FraGlobalFigures,
  FraGlobalValue,
  RestorationData,
} from '@eco-metrics/shared';

const NBSP = '\u00a0';

/** One headline figure: a label, a value, up to two lines, how it is derived and where from. */
export interface ReforestationKeyFigure {
  id: 'expansion' | 'planted' | 'restoration' | 'carbon';
  label: string;
  value: string;
  lines: string[];
  method: string;
  source: string;
  /** The credit of a cited figure (producer, license, notice, disclaimer), shown next to it. */
  origin?: DataSourceOrigin;
}

function fraValue(
  figures: FraGlobalFigures,
  measure: FraGlobalValue['measure'],
  period: string,
): number | undefined {
  return figures.values.find((item) => item.measure === measure && item.period === period)
    ?.millionHectaresPerYear;
}

/** The latest period for which the assessment states both an expansion and a deforestation. */
function latestFraPeriod(figures: FraGlobalFigures): string | undefined {
  const periods = figures.values
    .filter(({ measure }) => measure === 'expansion')
    .map(({ period }) => period)
    .filter((period) => fraValue(figures, 'deforestation', period) !== undefined);
  const endYear = (period: string): number => Number(period.split('-')[1]) || 0;
  return periods.sort((a, b) => endYear(b) - endYear(a))[0];
}

/** Forest expansion against deforestation in the latest period of the FAO assessment (cited). */
export function deriveExpansionFigure(
  restoration: Pick<RestorationData, 'fra'>,
): ReforestationKeyFigure | undefined {
  const { fra } = restoration;
  const period = latestFraPeriod(fra);
  if (period === undefined) {
    return undefined;
  }
  const expansion = fraValue(fra, 'expansion', period) as number;
  const deforestation = fraValue(fra, 'deforestation', period) as number;
  const netLoss = fraValue(fra, 'netLoss', period);
  return {
    id: 'expansion',
    label: `Forest expansion vs deforestation, ${period}`,
    value: `${expansion} vs ${deforestation}${NBSP}Mha`,
    lines: [netLoss === undefined ? 'A year' : `A year; a net loss of ${netLoss}${NBSP}Mha a year`],
    method: 'Global figures of the FAO assessment, cited as published; averages per year.',
    source: 'FAO, Global Forest Resources Assessment 2025',
    origin: fra.origin,
  };
}

/** The growth of the planted forest of the World since the first year with a value. */
export function derivePlantedFigure(
  composition: Pick<ForestCompositionData, 'entities' | 'startYear'>,
): ReforestationKeyFigure | undefined {
  const growth = derivePlantedGrowth(findCompositionWorld(composition), composition.startYear);
  if (!growth) {
    return undefined;
  }
  return {
    id: 'planted',
    label: `Planted forest since ${growth.firstYear}`,
    value: growth.percentText,
    lines: [
      `From ${formatOneDecimal(growth.firstHectares / 1_000_000)} to ${formatOneDecimal(growth.lastHectares / 1_000_000)}${NBSP}million hectares, ${growth.firstYear} to ${growth.lastYear}`,
    ],
    method: 'Change of the World planted forest area between the first and the last year.',
    source: 'FAOSTAT, Land Use',
  };
}

/** Restoration documented against pledged (cited). */
export function deriveRestorationFigure(
  restoration: Pick<RestorationData, 'pledges'>,
): ReforestationKeyFigure {
  const { pledges } = restoration;
  return {
    id: 'restoration',
    label: 'Restoration documented vs pledged',
    value: `${Math.round(pledges.documentedShare * 100)}%`,
    lines: [
      `${formatWhole(pledges.documentedMillionHectares)} of about ${formatWhole(pledges.pledgedMillionHectares)}${NBSP}Mha pledged is documented`,
      `In ${formatWhole(pledges.documentedCountries)} countries`,
    ],
    method: 'Areas from the UNEP, FAO and CBD report; the share is computed here.',
    source: `UNEP, FAO and the CBD Secretariat, ${pledges.reportDate.slice(0, 4)}`,
  };
}

/** The net carbon sink of the world's forests (cited), naming the uncertainty of the removals. */
export function deriveCarbonFigure(
  restoration: Pick<RestorationData, 'carbon'>,
): ReforestationKeyFigure {
  const { carbon } = restoration;
  return {
    id: 'carbon',
    label: `Forests' net carbon sink, ${carbon.startYear}-${carbon.endYear}`,
    value: `${formatOneDecimal(carbon.netSink)}${NBSP}GtCO2e a year`,
    lines: [
      `Gross removals ${formatOneDecimal(carbon.grossRemovals)} and gross emissions ${formatOneDecimal(carbon.grossEmissions)}${NBSP}GtCO2e a year`,
    ],
    method: `Average of the period; the gross removals are uncertain (plus or minus ${carbon.removalsUncertainty}%).`,
    source: 'Harris et al. 2021, Nature Climate Change',
  };
}

interface KeyFigureInput {
  composition?: Pick<ForestCompositionData, 'entities' | 'startYear'>;
  restoration?: Pick<RestorationData, 'fra' | 'pledges' | 'carbon'>;
}

/**
 * The strip of figures, in the page order. Each figure comes from its own section's payload and
 * is left out when that section has none (or too little); with none the list is empty.
 */
export function deriveReforestationKeyFigures({
  composition,
  restoration,
}: KeyFigureInput): ReforestationKeyFigure[] {
  return [
    restoration ? deriveExpansionFigure(restoration) : undefined,
    composition ? derivePlantedFigure(composition) : undefined,
    restoration ? deriveRestorationFigure(restoration) : undefined,
    restoration ? deriveCarbonFigure(restoration) : undefined,
  ].filter((figure): figure is ReforestationKeyFigure => figure !== undefined);
}
