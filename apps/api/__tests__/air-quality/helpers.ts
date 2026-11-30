import { readFileSync } from 'fs';
import { join } from 'path';

import { HttpService } from '@nestjs/axios';
import { Logger } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test, TestingModuleBuilder } from '@nestjs/testing';
import { of } from 'rxjs';

import {
  AIR_POLLUTANT_IDS,
  type AirPollutantId,
  EU27_ENTITY_CODE,
  type MetricSeries,
  listCountryEntityCodes,
} from '@eco-metrics/shared';

import { AppModule } from '../../src/app/app.module';
import { applyGlobalPipeline } from '../../src/app/global-pipeline';
import { OUTBOUND_FETCH } from '../../src/common/http/outbound-http-client.service';
import type { BuildAirEmissionsInput } from '../../src/modules/air-quality/air-emissions.service';
import { AIR_POLLUTANT_COLUMNS } from '../../src/modules/air-quality/air-quality.constants';
import type { BuildPm25Input } from '../../src/modules/air-quality/pm25.service';
import type { OwidIndicatorMetadata } from '../../src/modules/providers/owid/owid.types';
import {
  parseGrapherTable,
  selectGrapherColumn,
} from '../../src/modules/providers/owid/parseGrapherCsv';

const FIXTURES = join(__dirname, 'fixtures');

export function fixture(name: string): string {
  return readFileSync(join(FIXTURES, name), 'utf-8');
}

export type Route = (url: string) => Response;

/** The two charts and two indicators, answering with the committed fixtures. */
export const okRoutes: Route = (url) => {
  for (const slug of ['outdoor-air-pollution-exposure', 'long-run-air-pollution']) {
    if (url.includes(`/grapher/${slug}.csv`)) {
      return new Response(fixture(`${slug}.csv`), { status: 200 });
    }
  }
  for (const id of [1229362, 1013701]) {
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

export async function createApp(
  route: Route,
  override?: (builder: TestingModuleBuilder) => void,
): Promise<{ app: INestApplication; fetchStub: jest.Mock }> {
  const fetchStub = jest.fn((input: string | URL) => Promise.resolve(route(String(input))));
  const builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(OUTBOUND_FETCH)
    .useValue(fetchStub)
    .overrideProvider(HttpService)
    .useValue({ request: () => of({ status: 200, data: {} }) });
  override?.(builder);
  const app = (await builder.compile()).createNestApplication({ logger: false });
  app.setGlobalPrefix('api/v1');
  applyGlobalPipeline(app);
  await app.init();
  return { app, fetchStub };
}

/** Silences the expected error and warning logs of provider failures in a test. */
export function silenceLogger(): void {
  jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
}

function fixtureMetadata(id: number): OwidIndicatorMetadata {
  const raw = JSON.parse(fixture(`indicator-${id}-metadata.json`)) as OwidIndicatorMetadata & {
    dimensions: { entities: { values: OwidIndicatorMetadata['entities'] } };
  };
  return { ...raw, entities: raw.dimensions.entities.values };
}

export function pm25Input(): BuildPm25Input {
  return {
    pm25: selectGrapherColumn(
      parseGrapherTable(fixture('outdoor-air-pollution-exposure.csv')),
      'population_weighted_pm25',
    ),
    metadata: fixtureMetadata(1229362),
    allowedCodes: new Set(listCountryEntityCodes()),
  };
}

export function airEmissionsInput(): BuildAirEmissionsInput {
  const table = parseGrapherTable(fixture('long-run-air-pollution.csv'));
  return {
    pollutants: Object.fromEntries(
      AIR_POLLUTANT_IDS.map((id) => [id, selectGrapherColumn(table, AIR_POLLUTANT_COLUMNS[id])]),
    ) as Record<AirPollutantId, MetricSeries[]>,
    metadata: fixtureMetadata(1013701),
    allowedCodes: new Set([...listCountryEntityCodes(), EU27_ENTITY_CODE]),
  };
}
