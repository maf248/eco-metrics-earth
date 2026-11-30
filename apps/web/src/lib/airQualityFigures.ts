import { formatOneDecimal } from '@/lib/formatNumber';
import type { TextSegment } from '@/lib/textSegments';
import { WHO_PM25_GUIDELINE, WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { LifeExpectancyData, Pm25Data, Pm25ExposureData } from '@eco-metrics/shared';

/**
 * Islands and island groups: "all of them are islands" is said only when every place that meets
 * the guideline is listed here.
 */
export const ISLAND_CODES: ReadonlySet<string> = new Set([
  'AIA',
  'ALA',
  'ASM',
  'ATG',
  'BES',
  'BHS',
  'BMU',
  'BRB',
  'CCK',
  'COK',
  'CXR',
  'CYM',
  'FJI',
  'FLK',
  'FRO',
  'FSM',
  'GRL',
  'GUM',
  'IMN',
  'ISL',
  'KIR',
  'MHL',
  'MNP',
  'MSR',
  'MUS',
  'NCL',
  'NFK',
  'NIU',
  'NRU',
  'NZL',
  'PCN',
  'PLW',
  'PYF',
  'REU',
  'SHN',
  'SLB',
  'SPM',
  'SYC',
  'TKL',
  'TON',
  'TUV',
  'VGB',
  'VIR',
  'VUT',
  'WLF',
  'WSM',
]);

/** Smallest population a place needs to enter the change lists. */
export const CHANGE_MIN_POPULATION = 5_000_000;
/** Places on each of the two change lists. */
export const CHANGE_LIST_SIZE = 5;

function worldValues<K extends string>(
  entities: readonly ({ code: string } & Record<K, (number | null)[]>)[],
  key: K,
): (number | null)[] {
  return entities.find(({ code }) => code === WORLD_ENTITY_CODE)?.[key] ?? [];
}

/** "Dirty air takes 1.9 years off the average life." */
export function lifeLostSentence({
  startYear,
  endYear,
  entities,
}: LifeExpectancyData): TextSegment[] | undefined {
  const years = worldValues(entities, 'yearsLost')[endYear - startYear] ?? null;
  return years === null
    ? undefined
    : [
        { text: 'Dirty air takes ' },
        { text: `${formatOneDecimal(years)} years`, strong: true },
        { text: ' off the average life.' },
      ];
}

/** Share of people above the guideline, when the exposure has the year. */
function exposureSegments(
  { startYear, aboveGuideline }: Pm25ExposureData,
  year: number,
): TextSegment[] | undefined {
  const share = aboveGuideline[year - startYear];
  return share === undefined
    ? undefined
    : [
        { text: `In ${year}, ` },
        { text: `${formatOneDecimal(share)}%`, strong: true },
        {
          text: ' of people breathed air above the level recommended by the World Health Organization (WHO).',
        },
      ];
}

function guidelineCountSegments(
  { startYear, endYear, entities }: Pm25Data,
  hasLead: boolean,
): TextSegment[] | undefined {
  const measured = entities.filter(
    ({ code, pm25 }) => code !== WORLD_ENTITY_CODE && (pm25[endYear - startYear] ?? null) !== null,
  );
  const meeting = measured.filter(
    ({ pm25 }) => (pm25[endYear - startYear] ?? Infinity) <= WHO_PM25_GUIDELINE,
  );
  if (measured.length === 0) {
    return undefined;
  }
  const allIslands = meeting.length > 1 && meeting.every(({ code }) => ISLAND_CODES.has(code));
  return [
    { text: hasLead ? ' Only ' : `In ${endYear}, only ` },
    { text: `${meeting.length} of ${measured.length} places`, strong: true },
    {
      text: `${hasLead ? ' met it' : ' met the level recommended by the World Health Organization (WHO)'}${allIslands ? ', and all of them are islands.' : '.'}`,
    },
  ];
}

/** The WHO sentence: who breathes air above the guideline and how many places meet it. */
export function guidelineSentence(
  pm25: Pm25Data,
  exposure?: Pm25ExposureData,
): TextSegment[] | undefined {
  const lead = exposure ? exposureSegments(exposure, pm25.endYear) : undefined;
  const count = guidelineCountSegments(pm25, lead !== undefined);
  return lead || count ? [...(lead ?? []), ...(count ?? [])] : undefined;
}

interface Peak {
  year: number;
  value: number;
}

/** The highest value of a year-aligned series and its (first) year. */
export function peakOf(values: readonly (number | null)[], startYear: number): Peak | undefined {
  return values.reduce<Peak | undefined>(
    (peak, value, index) =>
      value !== null && (peak === undefined || value > peak.value)
        ? { year: startYear + index, value }
        : peak,
    undefined,
  );
}

/** Percentage below `from`, rounded to a whole number. */
export function percentBelow(from: number, to: number): number {
  return Math.round((1 - to / from) * 100);
}

/** "The world's average has fallen 17% since its 2015 peak." */
export function sincePeakSentence({
  startYear,
  endYear,
  entities,
}: Pm25Data): TextSegment[] | undefined {
  const values = worldValues(entities, 'pm25');
  const latest = values[endYear - startYear] ?? null;
  const peak = peakOf(values, startYear);
  if (latest === null || !peak || percentBelow(peak.value, latest) < 1) {
    return undefined;
  }
  return [
    { text: 'There is progress: the air the average person breathes is ' },
    { text: `${percentBelow(peak.value, latest)}% cleaner`, strong: true },
    { text: ` than at its worst, in ${peak.year}.` },
  ];
}

export interface PlaceChange {
  code: string;
  iso2: string | null;
  name: string;
  from: number;
  to: number;
  /** Percentage change from the first to the latest year. */
  percent: number;
}

export interface AirQualityChanges {
  startYear: number;
  endYear: number;
  /** Places compared: at least `CHANGE_MIN_POPULATION` people and both values. */
  places: number;
  /** How many of them have cleaner air than in the first year. */
  cleaner: number;
  /** Largest falls first. */
  falls: PlaceChange[];
  /** Largest rises first. */
  rises: PlaceChange[];
}

/** Changes of PM2.5 between the first and the latest year among the larger places. */
export function airQualityChanges(
  { startYear, endYear, entities }: Pm25Data,
  { entities: populations }: LifeExpectancyData,
): AirQualityChanges {
  const population = new Map(populations.map(({ code, population: people }) => [code, people]));
  const changes = entities
    .filter(
      ({ code }) =>
        code !== WORLD_ENTITY_CODE && (population.get(code) ?? 0) >= CHANGE_MIN_POPULATION,
    )
    .flatMap(({ code, iso2, name, pm25 }): PlaceChange[] => {
      const from = pm25[0];
      const to = pm25[endYear - startYear];
      return typeof from === 'number' && typeof to === 'number' && from > 0
        ? [{ code, iso2, name, from, to, percent: ((to - from) / from) * 100 }]
        : [];
    })
    .sort((a, b) => a.percent - b.percent || a.name.localeCompare(b.name, 'en'));

  return {
    startYear,
    endYear,
    places: changes.length,
    cleaner: changes.filter(({ percent }) => percent < 0).length,
    falls: changes.filter(({ percent }) => percent < 0).slice(0, CHANGE_LIST_SIZE),
    rises: changes
      .filter(({ percent }) => percent > 0)
      .slice(-CHANGE_LIST_SIZE)
      .reverse(),
  };
}
