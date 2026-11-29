import { readFileSync } from 'fs';
import { join } from 'path';

import { type Route, createApp, silenceLogger, useClock } from '../ocean-health/helpers';

export { createApp, silenceLogger, useClock };
export type { Route };

const FIXTURES = join(__dirname, 'fixtures');

export function fixture(name: string): string {
  return readFileSync(join(FIXTURES, name), 'utf-8');
}

export function jsonFixture<T>(name: string): T {
  return JSON.parse(fixture(name)) as T;
}

/** The GBIF fixture of a search URL, chosen by the sorted `highertaxonKey` values (none = overall). */
const GBIF_SEARCH_FIXTURES: Record<string, string> = {
  '': 'overall',
  '342421406': 'mammals',
  '342421683': 'birds',
  '342414348': 'amphibians',
  '342414319': 'reptiles',
  '342414159,342414232,342414438,342421497,342422531': 'fishes',
  '342427201': 'insects',
  '342431004': 'plants',
  '342429468': 'fungi',
};

export function gbifFixtureName(url: string): string | undefined {
  const keys = new URL(url).searchParams.getAll('highertaxonKey').sort().join(',');
  const name = GBIF_SEARCH_FIXTURES[keys];
  return name === undefined ? undefined : `gbif/${name}.json`;
}

export const WORLD_BANK_FIXTURES: Record<string, string> = {
  'EN.MAM.THRD.NO': 'mammals',
  'EN.BIR.THRD.NO': 'birds',
  'EN.FSH.THRD.NO': 'fish',
  'EN.HPT.THRD.NO': 'plants',
};

function ok(body: string): Response {
  return new Response(body, { status: 200 });
}

/** The routes of the three providers, answering with the committed fixtures. */
export const okRoutes: Route = (url) => {
  if (url.includes('api.gbif.org/v1/dataset/')) {
    return ok(fixture('gbif/dataset.json'));
  }
  if (url.includes('api.gbif.org/v1/species/search')) {
    const name = gbifFixtureName(url);
    return name === undefined ? new Response('not found', { status: 404 }) : ok(fixture(name));
  }
  for (const [id, name] of Object.entries(WORLD_BANK_FIXTURES)) {
    if (url.includes(`api.worldbank.org/v2/country/all/indicator/${id}`)) {
      return ok(fixture(`world-bank/${name}.json`));
    }
  }
  if (url.includes('/grapher/global-living-planet-index.csv')) {
    return ok(fixture('living-planet-index.csv'));
  }
  if (url.includes('/indicators/1324884.metadata.json')) {
    return ok(fixture('indicator-1324884-metadata.json'));
  }
  return new Response('not found', { status: 404 });
};

/** `okRoutes` except that every URL containing `urlPart` answers 404 (a non-retried failure). */
export function failing(urlPart: string, status = 404): Route {
  return (url) => (url.includes(urlPart) ? new Response('down', { status }) : okRoutes(url));
}
