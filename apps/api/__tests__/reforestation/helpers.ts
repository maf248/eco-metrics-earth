import { readFileSync } from 'fs';
import { join } from 'path';

import { type MetricSeries, WORLD_ENTITY_CODE, listCountryEntityCodes } from '@eco-metrics/shared';

import { FAOSTAT_ZIP_LIMITS } from '../../src/modules/providers/faostat/faostat-client.service';
import { FAOSTAT_ZIP_FILE } from '../../src/modules/providers/faostat/faostat.constants';
import type { OwidIndicatorMetadata } from '../../src/modules/providers/owid/owid.types';
import {
  parseGrapherTable,
  selectGrapherColumn,
} from '../../src/modules/providers/owid/parseGrapherCsv';
import type { BuildForestExpansionInput } from '../../src/modules/reforestation/forest-expansion.service';
import { FOREST_EXPANSION_CHARTS } from '../../src/modules/reforestation/reforestation.constants';
import { type Route, createApp, silenceLogger } from '../air-quality/helpers';

export { createApp, silenceLogger, FAOSTAT_ZIP_LIMITS };
export type { Route };

const FIXTURES = join(__dirname, '..', 'fixtures', 'reforestation');
const ZIP = readFileSync(
  join(__dirname, '..', 'providers', 'faostat', 'fixtures', FAOSTAT_ZIP_FILE),
);

/** The trimmed fixture zip has fewer than the 100 countries the real file must have. */
export const FIXTURE_ZIP_LIMITS = { minCountries: 5 };
export const FIXTURE_LAST_MODIFIED = 'Fri, 02 Oct 2026 08:15:20 GMT';

export function fixture(name: string): string {
  return readFileSync(join(FIXTURES, name), 'utf-8');
}

const CHARTS = Object.values(FOREST_EXPANSION_CHARTS);

/** The three FRA charts, three indicators and the FAOSTAT zip, answering with the fixtures. */
export const okRoutes: Route = (url) => {
  for (const { slug } of CHARTS) {
    if (url.includes(`/grapher/${slug}.csv`)) {
      return new Response(fixture(`${slug}.csv`), { status: 200 });
    }
  }
  for (const { metadataIndicatorId } of CHARTS) {
    if (url.includes(`/indicators/${metadataIndicatorId}.metadata.json`)) {
      return new Response(fixture(`indicator-${metadataIndicatorId}-metadata.json`), {
        status: 200,
      });
    }
  }
  if (url.includes(FAOSTAT_ZIP_FILE)) {
    return new Response(ZIP, { status: 200, headers: { 'last-modified': FIXTURE_LAST_MODIFIED } });
  }
  return new Response('not found', { status: 404 });
};

/** Answers like `okRoutes`, except for the URLs containing `urlPart`, which fail with a 503. */
export function failing(urlPart: string): Route {
  return (url) =>
    url.includes(urlPart) ? new Response('unavailable', { status: 503 }) : okRoutes(url);
}

export function fixtureMetadata(id: number): OwidIndicatorMetadata {
  const raw = JSON.parse(fixture(`indicator-${id}-metadata.json`)) as OwidIndicatorMetadata & {
    dimensions: { entities: { values: OwidIndicatorMetadata['entities'] } };
  };
  return { ...raw, entities: raw.dimensions.entities.values };
}

export function expansionInput(): BuildForestExpansionInput {
  const series = (key: keyof typeof FOREST_EXPANSION_CHARTS): MetricSeries[] =>
    selectGrapherColumn(
      parseGrapherTable(fixture(`${FOREST_EXPANSION_CHARTS[key].slug}.csv`)),
      FOREST_EXPANSION_CHARTS[key].column,
    );
  const metadata = (key: keyof typeof FOREST_EXPANSION_CHARTS): OwidIndicatorMetadata =>
    fixtureMetadata(FOREST_EXPANSION_CHARTS[key].metadataIndicatorId);

  return {
    expansion: series('expansion'),
    afforestation: series('afforestation'),
    deforestation: series('deforestation'),
    metadata: {
      expansion: metadata('expansion'),
      afforestation: metadata('afforestation'),
      deforestation: metadata('deforestation'),
    },
    allowedCodes: new Set(listCountryEntityCodes().filter((code) => code !== WORLD_ENTITY_CODE)),
  };
}
