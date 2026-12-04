import { readFileSync } from 'fs';
import { join } from 'path';

import { type MetricSeries, listCountryEntityCodes } from '@eco-metrics/shared';

import type { BuildPlasticCountriesInput } from '../../src/modules/plastic-pollution/plastic-countries.service';
import {
  PLASTIC_PER_PERSON_CHART,
  PLASTIC_TOTAL_CHART,
} from '../../src/modules/plastic-pollution/plastic-pollution.constants';
import type { OwidIndicatorMetadata } from '../../src/modules/providers/owid/owid.types';
import {
  parseGrapherTable,
  selectGrapherColumn,
} from '../../src/modules/providers/owid/parseGrapherCsv';
import { type Route, createApp, silenceLogger } from '../air-quality/helpers';

export { createApp, silenceLogger };
export type { Route };

const FIXTURES = join(__dirname, '..', 'fixtures', 'plastic-pollution');

export function fixture(name: string): string {
  return readFileSync(join(FIXTURES, name), 'utf-8');
}

const INDICATORS = [1134064, 1134067, 1134053];

/** The two charts and three indicators, answering with the committed fixtures. */
export const okRoutes: Route = (url) => {
  for (const slug of [PLASTIC_TOTAL_CHART.slug, PLASTIC_PER_PERSON_CHART.slug]) {
    if (url.includes(`/grapher/${slug}.csv`)) {
      return new Response(fixture(`${slug}.csv`), { status: 200 });
    }
  }
  for (const id of INDICATORS) {
    if (url.includes(`/indicators/${id}.metadata.json`)) {
      return new Response(fixture(`indicator-${id}-metadata.json`), { status: 200 });
    }
  }
  return new Response('not found', { status: 404 });
};

/** Answers like `okRoutes`, except for the URLs containing `urlPart`, which fail with a 404. */
export function failing(urlPart: string): Route {
  return (url) =>
    url.includes(urlPart) ? new Response('not found', { status: 404 }) : okRoutes(url);
}

export function fixtureMetadata(id: number): OwidIndicatorMetadata {
  const raw = JSON.parse(fixture(`indicator-${id}-metadata.json`)) as OwidIndicatorMetadata & {
    dimensions: { entities: { values: OwidIndicatorMetadata['entities'] } };
  };
  return { ...raw, entities: raw.dimensions.entities.values };
}

export function countriesInput(): BuildPlasticCountriesInput {
  const total = parseGrapherTable(fixture('plastic-pollution.csv'));
  const perPerson = parseGrapherTable(fixture('plastic-waste-vs-pollution.csv'));
  const series = (column: string, table: typeof total): MetricSeries[] =>
    selectGrapherColumn(table, column);

  return {
    total: series(PLASTIC_TOTAL_CHART.column, total),
    perCapita: series(PLASTIC_PER_PERSON_CHART.perCapitaColumn, perPerson),
    waste: series(PLASTIC_PER_PERSON_CHART.wasteColumn, perPerson),
    metadata: {
      total: fixtureMetadata(1134064),
      perCapita: fixtureMetadata(1134067),
      waste: fixtureMetadata(1134053),
    },
    allowedCodes: new Set(listCountryEntityCodes()),
    openBurningShare: 0.57,
  };
}
