import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import supertest from 'supertest';

import { type DataSourceOrigin, listCountryEntityCodes } from '@eco-metrics/shared';

import { SNAPSHOT_STORE } from '../../src/common/snapshots/snapshot-store';
import { FAOSTAT_ORIGIN } from '../../src/modules/providers/faostat/faostat.constants';
import { OWID_PUBLISHER } from '../../src/modules/providers/owid/owid.attribution';
import { BurnedAreaService } from '../../src/modules/wildfires/burned-area.service';
import {
  BURNED_AREA_SNAPSHOT_KEY,
  EMISSIONS_SNAPSHOT_KEY,
  GWIS_LAND_COVER_ORIGIN,
  GWIS_TRENDS_ORIGIN,
  LAND_COVER_SNAPSHOT_KEY,
  YEAR_TO_DATE_SNAPSHOT_KEY,
} from '../../src/modules/wildfires/wildfires.constants';
import { StubSnapshotStore } from '../common/snapshots/stub-snapshot-store';

import {
  AREA_SLUG,
  EMISSIONS_SLUG,
  LAND_COVER_SLUG,
  Route,
  SHARE_SLUG,
  WEEKLY_SLUG,
  createApp,
  failing,
  fixture,
  okRoutes,
  replacing,
  silenceLogger,
} from './helpers';

const BASE = '/api/v1/wildfires';
const ENDPOINTS = [
  {
    path: `${BASE}/burned-area`,
    slug: AREA_SLUG,
    key: BURNED_AREA_SNAPSHOT_KEY,
    origin: GWIS_TRENDS_ORIGIN,
  },
  {
    path: `${BASE}/year-to-date`,
    slug: WEEKLY_SLUG,
    key: YEAR_TO_DATE_SNAPSHOT_KEY,
    origin: GWIS_TRENDS_ORIGIN,
  },
  {
    path: `${BASE}/land-cover`,
    slug: LAND_COVER_SLUG,
    key: LAND_COVER_SNAPSHOT_KEY,
    origin: GWIS_LAND_COVER_ORIGIN,
  },
  {
    path: `${BASE}/emissions`,
    slug: EMISSIONS_SLUG,
    key: EMISSIONS_SNAPSHOT_KEY,
    origin: GWIS_TRENDS_ORIGIN,
  },
];

const PROVIDER_ERROR_BODY = {
  success: false,
  error: 'Data provider unavailable or returned invalid data',
  status: 502,
};

const notFound: Route = () => new Response('not found', { status: 404 });

describe('GET /api/v1/wildfires', () => {
  let app: INestApplication;
  let fetchStub: jest.Mock;

  beforeAll(async () => {
    ({ app, fetchStub } = await createApp(okRoutes));
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(ENDPOINTS)(
    'should answer $path with 200, its GWIS dataset and the OWID envelope',
    async ({ path, origin }) => {
      const response = await supertest(app.getHttpServer()).get(path);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.origin).toEqual(origin);
      expect(response.body.meta.source).toMatchObject(OWID_PUBLISHER);
      expect(response.body.meta.stale).toBe(false);
    },
  );

  it('should credit FAO for the land area behind the share', async () => {
    const response = await supertest(app.getHttpServer()).get(`${BASE}/burned-area`);

    expect(response.body.data.landAreaOrigin).toEqual(FAOSTAT_ORIGIN);
    expect(response.body.data.entities[0].code).toBe('OWID_WRL');
  });

  it('should list every origin under one OWID entry in the catalog', async () => {
    const response = await supertest(app.getHttpServer()).get('/api/v1/data-sources');

    const owid = (
      response.body.data.providers as { id: string; origins: DataSourceOrigin[] }[]
    ).filter(({ id }) => id === 'owid');
    expect(owid).toHaveLength(1);
    for (const origin of [GWIS_TRENDS_ORIGIN, GWIS_LAND_COVER_ORIGIN, FAOSTAT_ORIGIN]) {
      expect(owid[0].origins).toContainEqual({ ...origin, categories: ['wildfires'] });
    }
  });

  it('should credit each GWIS dataset under the title and link the provider records', () => {
    for (const [origin, id] of [
      [GWIS_TRENDS_ORIGIN, 1366795],
      [GWIS_TRENDS_ORIGIN, 1366906],
      [GWIS_TRENDS_ORIGIN, 1366799],
      [GWIS_LAND_COVER_ORIGIN, 1366730],
    ] as const) {
      const { origins } = JSON.parse(fixture(`indicator-${id}-metadata.json`));

      expect(origins[0]).toMatchObject({
        title: origin.title,
        urlMain: origin.url,
        license: origin.license,
      });
    }
  });

  it('should request each chart once, on its chart tab, for the allowed entities', () => {
    const charts = fetchStub.mock.calls
      .map(([url]) => new URL(String(url)))
      .filter(({ pathname }) => pathname.endsWith('.csv'));

    expect(charts).toHaveLength(5);
    const times = Object.fromEntries(
      charts.map(({ pathname, searchParams }) => {
        expect(searchParams.get('tab')).toBe('chart');
        const slug = pathname.slice('/grapher/'.length, -'.csv'.length);
        expect(searchParams.get('country')?.split('~')).toEqual(
          slug === LAND_COVER_SLUG ? ['OWID_WRL'] : listCountryEntityCodes(),
        );
        return [slug, searchParams.get('time')];
      }),
    );
    const thisYear = new Date().getUTCFullYear();
    expect(times).toEqual({
      [AREA_SLUG]: `2012..${thisYear}`,
      [SHARE_SLUG]: `2012..${thisYear}`,
      [WEEKLY_SLUG]: null,
      [LAND_COVER_SLUG]: `2002..${thisYear}`,
      [EMISSIONS_SLUG]: `2003..${thisYear}`,
    });
  });

  it('should document every endpoint in Swagger with its 200 and 502 responses', () => {
    const document: OpenAPIObject = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('test').build(),
    );

    for (const { path } of ENDPOINTS) {
      const operation = document.paths[path]?.get;
      expect(operation?.tags).toEqual(['Wildfires']);
      expect(Object.keys(operation?.responses ?? {})).toEqual(
        expect.arrayContaining(['200', '502']),
      );
    }
  });
});

describe('GET /api/v1/wildfires provider failures', () => {
  let spies: jest.SpyInstance[];

  beforeEach(() => {
    spies = silenceLogger();
  });

  afterEach(() => {
    spies.forEach((spy) => spy.mockRestore());
  });

  async function statuses(route: Route): Promise<number[]> {
    const { app } = await createApp(route);
    const result: number[] = [];
    for (const { path } of ENDPOINTS) {
      const response = await supertest(app.getHttpServer()).get(path);
      if (response.status === 502) {
        expect(response.body).toEqual(PROVIDER_ERROR_BODY);
      }
      result.push(response.status);
    }
    await app.close();
    return result;
  }

  it('should answer 502 everywhere when the provider is down and nothing is stored', async () => {
    expect(await statuses(notFound)).toEqual([502, 502, 502, 502]);
  });

  it.each(ENDPOINTS)('should fail only $path when its chart fails', async ({ path, slug }) => {
    expect(await statuses(failing(`/grapher/${slug}.csv`))).toEqual(
      ENDPOINTS.map((endpoint) => (endpoint.path === path ? 502 : 200)),
    );
  });

  it('should answer 502 when the area indicator changes its unit', async () => {
    const changed = fixture('indicator-1366795-metadata.json').replace(
      '"unit": "hectares"',
      '"unit": "km²"',
    );

    expect(await statuses(replacing('/indicators/1366795', changed))).toEqual([502, 200, 200, 200]);
  });

  it('should answer 502 when a land cover column is renamed', async () => {
    const renamed = fixture(`${LAND_COVER_SLUG}.csv`).replace('forest', 'woodland');

    expect(await statuses(replacing(`${LAND_COVER_SLUG}.csv`, renamed))).toEqual([
      200, 200, 502, 200,
    ]);
  });

  it('should answer 502 when the chart metadata no longer lists the columns', async () => {
    const other = JSON.stringify({ columns: { renamed: { owidVariableId: 1 } } });

    expect(await statuses(replacing('.metadata.json?v=1', other))).toEqual([502, 502, 502, 502]);
  });

  it('should answer 500 when a service throws a plain Error', async () => {
    const { app } = await createApp(okRoutes, (builder) => {
      builder.overrideProvider(BurnedAreaService).useValue({
        getBurnedArea: () => Promise.reject(new Error('bug')),
      });
    });

    expect((await supertest(app.getHttpServer()).get(`${BASE}/burned-area`)).status).toBe(500);
    await app.close();
  });
});

describe('GET /api/v1/wildfires snapshots', () => {
  const STORED_AT = '2026-11-26T10:00:00.000Z';
  let spies: jest.SpyInstance[];

  beforeEach(() => {
    spies = silenceLogger();
  });

  afterEach(() => {
    spies.forEach((spy) => spy.mockRestore());
  });

  it.each(ENDPOINTS)(
    'should answer $path from its own snapshot, and no other, when the provider is down',
    async ({ path, key }) => {
      const store = new StubSnapshotStore().seed(key, {
        fetchedAt: STORED_AT,
        contentHash: 'stored-hash',
        payload: { data: { marker: key }, lastUpdated: '2026-12-01T00:00:00.000Z' },
      });
      const { app } = await createApp(notFound, (builder) => {
        builder.overrideProvider(SNAPSHOT_STORE).useValue(store);
      });

      for (const endpoint of ENDPOINTS) {
        const response = await supertest(app.getHttpServer()).get(endpoint.path);
        if (endpoint.path === path) {
          expect(response.status).toBe(200);
          expect(response.body.data).toEqual({ marker: key });
          expect(response.body.meta).toMatchObject({ stale: true, fetchedAt: STORED_AT });
        } else {
          expect(response.status).toBe(502);
        }
      }
      await app.close();
    },
  );

  it('should store each payload under its own key', async () => {
    const store = new StubSnapshotStore();
    const { app } = await createApp(okRoutes, (builder) => {
      builder.overrideProvider(SNAPSHOT_STORE).useValue(store);
    });

    for (const { path, key } of ENDPOINTS) {
      const response = await supertest(app.getHttpServer()).get(path);
      const stored = store.stored(key) as { payload: { data: unknown } } | undefined;
      expect(stored?.payload.data).toEqual(response.body.data);
    }
    await app.close();
  });
});
