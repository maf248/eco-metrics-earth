import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import supertest from 'supertest';

import {
  type AirEmissionsData,
  EU27_ENTITY_CODE,
  type Pm25Data,
  listCountryEntityCodes,
} from '@eco-metrics/shared';

import { SNAPSHOT_STORE } from '../../src/common/snapshots/snapshot-store';
import {
  AIR_EMISSIONS_SNAPSHOT_KEY,
  CEDS_ORIGIN,
  PM25_SNAPSHOT_KEY,
  SATPM_ORIGIN,
} from '../../src/modules/air-quality/air-quality.constants';
import { OWID_PUBLISHER } from '../../src/modules/providers/owid/owid.attribution';
import { StubSnapshotStore } from '../common/snapshots/stub-snapshot-store';

import { type Route, createApp, failing, okRoutes, silenceLogger } from './helpers';

const PM25 = '/api/v1/air-quality/pm25';
const EMISSIONS = '/api/v1/air-quality/emissions';
const STATIC = [
  '/api/v1/air-quality/life-expectancy',
  '/api/v1/air-quality/exposure',
  '/api/v1/air-quality/sources',
];

const PROVIDER_ERROR_BODY = {
  success: false,
  error: 'Data provider unavailable or returned invalid data',
  status: 502,
};

const down: Route = () => new Response('not found', { status: 404 });

const get = (app: INestApplication, path: string): supertest.Test =>
  supertest(app.getHttpServer()).get(path);

describe('GET /api/v1/air-quality', () => {
  let app: INestApplication;
  let fetchStub: jest.Mock;

  beforeAll(async () => {
    ({ app, fetchStub } = await createApp(okRoutes));
  });

  afterAll(async () => {
    await app.close();
  });

  it('should answer pm25 with 200, World first and the OWID envelope', async () => {
    const { status, body } = await get(app, PM25);
    const data = body.data as Pm25Data;

    expect(status).toBe(200);
    expect(data.entities[0].code).toBe('OWID_WRL');
    expect(data.origin).toEqual(SATPM_ORIGIN);
    expect(body.meta.source).toMatchObject(OWID_PUBLISHER);
    expect(body.meta.stale).toBe(false);
  });

  it('should answer emissions with 200, four pollutants and the EU27', async () => {
    const { status, body } = await get(app, EMISSIONS);
    const data = body.data as AirEmissionsData;

    expect(status).toBe(200);
    expect(data.pollutants).toHaveLength(4);
    expect(data.entities.map(({ code }) => code)).toContain(EU27_ENTITY_CODE);
    expect(data.origin).toEqual(CEDS_ORIGIN);
  });

  it('should request each chart once, on its chart tab, with every entity code', async () => {
    const urls = fetchStub.mock.calls
      .map(([url]) => new URL(String(url)))
      .filter(({ pathname }) => pathname.includes('/grapher/'));
    const year = new Date().getUTCFullYear();

    expect(urls.map(({ pathname }) => pathname).sort()).toEqual([
      '/grapher/long-run-air-pollution.csv',
      '/grapher/outdoor-air-pollution-exposure.csv',
    ]);
    for (const { pathname, searchParams } of urls) {
      const isPm25 = pathname.includes('outdoor-air-pollution-exposure');
      expect(searchParams.get('tab')).toBe('chart');
      expect(searchParams.get('time')).toBe(`${isPm25 ? 1998 : 1950}..${year}`);
      expect(searchParams.get('country')?.split('~').sort()).toEqual(
        [...listCountryEntityCodes(), ...(isPm25 ? [] : [EU27_ENTITY_CODE])].sort(),
      );
    }
  });

  it('should answer the static datasets without calling a provider', async () => {
    const calls = fetchStub.mock.calls.length;

    for (const path of STATIC) {
      const { status, body } = await get(app, path);
      expect(status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.meta.source.license).toBe('CC BY 4.0');
    }
    expect(fetchStub.mock.calls).toHaveLength(calls);
  });

  it('should list both origins and the three datasets in the catalog', async () => {
    const { body } = await get(app, '/api/v1/data-sources');
    const owid = body.data.providers.find(({ id }: { id: string }) => id === 'owid');

    expect(owid.categories).toContain('air-quality');
    for (const origin of [SATPM_ORIGIN, CEDS_ORIGIN]) {
      expect(owid.origins).toContainEqual({ ...origin, categories: ['air-quality'] });
    }
    expect(body.data.datasets.map(({ id }: { id: string }) => id)).toEqual(
      expect.arrayContaining([
        'air-quality-exposure',
        'air-quality-life-expectancy',
        'air-quality-sources',
      ]),
    );
  });

  it('should document the five endpoints, with 502 on the live ones only', () => {
    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('test').build(),
    );

    for (const path of [PM25, EMISSIONS, ...STATIC]) {
      const operation = document.paths[path]?.get;
      expect(operation?.tags).toEqual(['Air Quality']);
      expect(Object.keys(operation?.responses ?? {})).toEqual(
        STATIC.includes(path) ? ['200'] : ['200', '502'],
      );
    }
  });
});

describe('GET /api/v1/air-quality provider failures', () => {
  beforeEach(silenceLogger);

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it.each([
    ['/grapher/outdoor-air-pollution-exposure.csv', PM25, EMISSIONS],
    ['/grapher/long-run-air-pollution.csv', EMISSIONS, PM25],
  ])('should answer 502 only on the endpoint that needs %s', async (chart, failed, healthy) => {
    const { app } = await createApp(failing(chart));

    const response = await get(app, failed);
    expect(response.status).toBe(502);
    expect(response.body).toEqual(PROVIDER_ERROR_BODY);
    expect((await get(app, healthy)).status).toBe(200);
    expect((await get(app, STATIC[0])).status).toBe(200);
    await app.close();
  });

  it.each([
    [PM25_SNAPSHOT_KEY, PM25, EMISSIONS],
    [AIR_EMISSIONS_SNAPSHOT_KEY, EMISSIONS, PM25],
  ])('should serve the stored %s payload as stale, and only there', async (key, path, other) => {
    const store = new StubSnapshotStore().seed(key, {
      fetchedAt: '2026-11-26T10:00:00.000Z',
      contentHash: 'stored-hash',
      payload: { data: { marker: key }, lastUpdated: '2026-10-01T00:00:00.000Z' },
    });
    const { app } = await createApp(down, (builder) => {
      builder.overrideProvider(SNAPSHOT_STORE).useValue(store);
    });

    const { status, body } = await get(app, path);
    expect(status).toBe(200);
    expect(body.data).toEqual({ marker: key });
    expect(body.meta).toMatchObject({ stale: true, fetchedAt: '2026-11-26T10:00:00.000Z' });
    expect((await get(app, other)).status).toBe(502);
    await app.close();
  });
});
