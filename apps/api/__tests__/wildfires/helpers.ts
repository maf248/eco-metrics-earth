import { readFileSync } from 'fs';
import { join } from 'path';

import { HttpService } from '@nestjs/axios';
import { Logger } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test, TestingModule, TestingModuleBuilder } from '@nestjs/testing';
import { of } from 'rxjs';

import { type MetricSeries, listCountryEntityCodes } from '@eco-metrics/shared';

import { AppModule } from '../../src/app/app.module';
import { applyGlobalPipeline } from '../../src/app/global-pipeline';
import { OUTBOUND_FETCH } from '../../src/common/http/outbound-http-client.service';
import type { OwidIndicatorMetadata } from '../../src/modules/providers/owid/owid.types';
import {
  parseGrapherTable,
  selectGrapherColumn,
} from '../../src/modules/providers/owid/parseGrapherCsv';

export const AREA_SLUG = 'annual-area-burnt-by-wildfires';
export const SHARE_SLUG = 'share-of-the-total-land-area-burnt-by-wildfires-each-year';
export const WEEKLY_SLUG = 'cumulative-area-burnt-by-wildfires-by-week';
export const LAND_COVER_SLUG = 'annual-burned-area-by-landcover';
export const EMISSIONS_SLUG = 'annual-carbon-dioxide-emissions';

/** The indicator each service resolves from its chart, in the captured version of the data. */
export const INDICATOR_IDS = {
  [AREA_SLUG]: 1366795,
  [SHARE_SLUG]: 1366800,
  [WEEKLY_SLUG]: 1366906,
  [LAND_COVER_SLUG]: 1366730,
  [EMISSIONS_SLUG]: 1366799,
} as const;

export const ALLOWED_CODES: ReadonlySet<string> = new Set(listCountryEntityCodes());

export function fixture(name: string): string {
  return readFileSync(join(__dirname, 'fixtures', name), 'utf-8');
}

export type Route = (url: string) => Response;

/** Every chart, chart metadata and indicator of the module, answering with the fixtures. */
export const okRoutes: Route = (url) => {
  for (const [slug, id] of Object.entries(INDICATOR_IDS)) {
    if (url.includes(`/grapher/${slug}.csv`)) {
      return new Response(fixture(`${slug}.csv`), { status: 200 });
    }
    if (url.includes(`/grapher/${slug}.metadata.json`)) {
      return new Response(fixture(`${slug}.metadata.json`), { status: 200 });
    }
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

/** Answers like `okRoutes`, except for the URLs containing `urlPart`, which get `body`. */
export function replacing(urlPart: string, body: string): Route {
  return (url) => (url.includes(urlPart) ? new Response(body, { status: 200 }) : okRoutes(url));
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
  const moduleRef: TestingModule = await builder.compile();
  const app = moduleRef.createNestApplication({ logger: false });
  app.setGlobalPrefix('api/v1');
  applyGlobalPipeline(app);
  await app.init();
  return { app, fetchStub };
}

/** Silences the expected error and warning logs of provider failures in a test. */
export function silenceLogger(): jest.SpyInstance[] {
  return [
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined),
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined),
  ];
}

/** Metadata of a captured indicator, with the fields a test wants to change. */
export function metadata(
  slug: keyof typeof INDICATOR_IDS,
  changes: Partial<OwidIndicatorMetadata> = {},
): OwidIndicatorMetadata {
  const { dimensions, ...raw } = JSON.parse(
    fixture(`indicator-${INDICATOR_IDS[slug]}-metadata.json`),
  ) as OwidIndicatorMetadata & {
    dimensions: { entities: { values: OwidIndicatorMetadata['entities'] } };
  };
  return { ...raw, entities: dimensions.entities.values, ...changes };
}

/** One column of a captured chart, as the client returns it. */
export function chartSeries(slug: string, column: string): MetricSeries[] {
  return selectGrapherColumn(parseGrapherTable(fixture(`${slug}.csv`)), column);
}

/** A one-entity synthetic series, one point per `[year, value]` pair. */
export function syntheticSeries(
  code: string,
  name: string,
  points: [number, number | null][],
): MetricSeries {
  return {
    entityCode: code,
    entityName: name,
    points: points.map(([year, value]) => ({ year, value })),
  };
}
