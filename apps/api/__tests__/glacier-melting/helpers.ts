import { readFileSync } from 'fs';
import { join } from 'path';

import { type Route, createApp, silenceLogger } from '../ocean-health/helpers';

export { createApp, silenceLogger };
export type { Route };

const FIXTURES = join(__dirname, 'fixtures');

export function fixture(name: string): string {
  return readFileSync(join(FIXTURES, name), 'utf-8');
}

export const WGMS_URL = 'wgms.ch/data/faq/mb_ref.csv';
export const NSIDC_URL = 'noaadata.apps.nsidc.org/NOAA/G02135/';

/** The four NSIDC files by the end of their URL. */
export const NSIDC_FILES = [
  'north/daily/data/N_seaice_extent_daily_v4.0.csv',
  'south/daily/data/S_seaice_extent_daily_v4.0.csv',
  'north/daily/data/N_seaice_extent_climatology_1981-2010_v4.0.csv',
  'south/daily/data/S_seaice_extent_climatology_1981-2010_v4.0.csv',
] as const;

/** The routes of both live providers, answering with the committed fixtures. */
export const okRoutes: Route = (url) => {
  if (url.includes(WGMS_URL)) {
    return new Response(fixture('mb_ref.csv'), { status: 200 });
  }
  const file = NSIDC_FILES.find((path) => url.endsWith(path));
  if (file !== undefined) {
    return new Response(fixture(file.slice(file.lastIndexOf('/') + 1)), { status: 200 });
  }
  return new Response('not found', { status: 404 });
};

/** Routes that fail the URLs containing `urlPart` and serve the fixtures for the rest. */
export function failing(urlPart: string): Route {
  return (url) =>
    url.includes(urlPart) ? new Response('unavailable', { status: 503 }) : okRoutes(url);
}
