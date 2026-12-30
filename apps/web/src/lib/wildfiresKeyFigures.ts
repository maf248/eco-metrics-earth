import { formatMillions } from '@/lib/burnedArea';
import type { TextSegment } from '@/lib/textSegments';
import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';
import type { BurnedAreaData } from '@eco-metrics/shared';

export interface WildfiresKeyFigures {
  /** The last complete year and the one before. */
  latest: TextSegment[];
  /** The highest year of the series. */
  highest: TextSegment[];
}

/**
 * The key figures of the page: the area burned in the world in the last complete year, in the
 * year before and in the highest year. They state values and never compare them in words, so a
 * rise and a fall read the same. `undefined` when the World lacks the last value.
 */
export function buildWildfiresKeyFigures({
  startYear,
  endYear,
  entities,
}: Pick<BurnedAreaData, 'startYear' | 'endYear' | 'entities'>): WildfiresKeyFigures | undefined {
  const area = entities.find(({ code }) => code === WORLD_ENTITY_CODE)?.area ?? [];
  const last = area[endYear - startYear] ?? null;
  const previous = area[endYear - startYear - 1] ?? null;
  if (last === null) {
    return undefined;
  }

  // The most recent year wins a tie.
  const highest = area.reduce(
    (top, value, index) =>
      value !== null && value >= top.value ? { value, year: startYear + index } : top,
    { value: last, year: endYear },
  );

  return {
    latest: [
      { text: `In ${endYear}, ` },
      { text: `${formatMillions(last)} million hectares`, strong: true },
      { text: ' burned worldwide.' },
      ...(previous === null
        ? []
        : [{ text: ` In ${endYear - 1}, it was ${formatMillions(previous)} million.` }]),
    ],
    highest:
      highest.year === endYear
        ? [{ text: `${endYear} is the highest year since ${startYear}.` }]
        : [
            {
              text: `The highest year since ${startYear} was ${highest.year}, with ${formatMillions(highest.value)} million hectares.`,
            },
          ],
  };
}
