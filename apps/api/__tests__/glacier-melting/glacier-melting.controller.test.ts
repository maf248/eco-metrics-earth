import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import supertest from 'supertest';

import type { ReferenceGlaciersData, SeaIceData } from '@eco-metrics/shared';

import { NSIDC_PUBLISHER, WGMS_PUBLISHER } from '../../src/common/publishers/publishers';
import { SNAPSHOT_STORE } from '../../src/common/snapshots/snapshot-store';
import { GLACIER_MELTING_SNAPSHOT_KEYS } from '../../src/modules/glacier-melting/glacier-melting.constants';
import { StubSnapshotStore } from '../common/snapshots/stub-snapshot-store';

import {
  NSIDC_FILES,
  NSIDC_URL,
  type Route,
  WGMS_URL,
  createApp,
  failing,
  fixture,
  okRoutes,
  silenceLogger,
} from './helpers';

const BASE = '/api/v1/glacier-melting';
const SECTIONS = ['global-mass-change', 'regions', 'reference-glaciers', 'sea-ice'] as const;
const LIVE_SECTIONS = ['reference-glaciers', 'sea-ice'] as const;

const PROVIDER_ERROR_BODY = {
  success: false,
  error: 'Data provider unavailable or returned invalid data',
  status: 502,
};

/** The Arctic series of the fixture, in the order of the payload. */
function arctic(data: SeaIceData): SeaIceData['hemispheres'][number] {
  return data.hemispheres[0];
}

async function appWith(route: Route, store = new StubSnapshotStore()) {
  const { app, fetchStub } = await createApp(route, (builder) => {
    builder.overrideProvider(SNAPSHOT_STORE).useValue(store);
  });
  return { app, fetchStub, store };
}

describe('GET /api/v1/glacier-melting healthy providers', () => {
  let app: INestApplication;
  beforeAll(async () => {
    ({ app } = await appWith(okRoutes));
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (section: string) => supertest(app.getHttpServer()).get(`${BASE}/${section}`);

  it('should answer 200 with the envelope for each of the four sections', async () => {
    for (const section of SECTIONS) {
      const response = await get(section);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ success: true, status: 200 });
      expect(new Date(response.body.meta.fetchedAt).toISOString()).toBe(
        response.body.meta.fetchedAt,
      );
    }
  });

  it('should answer the static sections without a stale field and the live ones with false', async () => {
    for (const section of SECTIONS) {
      const { meta } = (await get(section)).body;

      if (LIVE_SECTIONS.includes(section as (typeof LIVE_SECTIONS)[number])) {
        expect(meta.stale).toBe(false);
      } else {
        expect(meta).not.toHaveProperty('stale');
      }
    }
  });

  it('should serve the global mass change from the bundled dataset', async () => {
    const { data, meta } = (await get('global-mass-change')).body;

    expect(data).toMatchObject({ startYear: 2000, endYear: 2023 });
    expect(data.gt).toHaveLength(24);
    expect(Math.round(data.gt.reduce((sum: number, value: number) => sum + value, 0))).toBe(-6542);
    expect(data.dataset.citation).toContain('doi.org/10.5904/wgms-glambie-2024-07');
    expect(meta.source).toEqual({
      ...WGMS_PUBLISHER,
      sourceUrl: 'https://doi.org/10.5904/wgms-glambie-2024-07',
      lastUpdated: '2024-07-16',
    });
  });

  it('should serve the 19 regions', async () => {
    const { data } = (await get('regions')).body;

    expect(data.regions).toHaveLength(19);
    expect(data.regions[18].name).toBe('Antarctic and subantarctic');
  });

  it('should serve the reference glaciers from 1970 to 2025', async () => {
    const { data, meta } = (await get('reference-glaciers')).body as {
      data: ReferenceGlaciersData;
      meta: { source: unknown };
    };

    expect(data).toMatchObject({ startYear: 1970, endYear: 2025, referenceYear: 1970 });
    expect(data.annual).toHaveLength(56);
    expect(data.count).toHaveLength(56);
    expect(data.cumulative[0]).toBe(0);
    expect(data.cumulative.at(-1)).toBe(-28109);
    expect(data.count.at(-1)).toBe(59);
    expect(Math.min(...data.annual)).toBe(-1218);
    expect(data.startYear + data.annual.indexOf(-1218)).toBe(2023);
    expect(data.origin.citation).toContain('doi:10.5904/wgms-fog-2026-02-10');
    expect(meta.source).toMatchObject({ ...WGMS_PUBLISHER });
  });

  it('should serve both hemispheres of the sea ice, Arctic first, in 366 slots', async () => {
    const { data, meta } = (await get('sea-ice')).body as {
      data: SeaIceData;
      meta: { source: unknown };
    };

    expect(data.hemispheres.map(({ id }) => id)).toEqual(['arctic', 'antarctic']);
    expect(data).toMatchObject({
      unit: 'million km²',
      baseline: { startYear: 1981, endYear: 2010 },
      startYear: 1978,
      endYear: 2026,
      latestDate: '2026-12-01',
    });
    for (const hemisphere of data.hemispheres) {
      expect(hemisphere.climatology).toHaveLength(366);
      expect(hemisphere.years).toHaveLength(49);
      expect(hemisphere.years.every(({ values }) => values.length === 366)).toBe(true);
      expect(hemisphere.latest.date).toBe('2026-12-01');
    }
    expect(arctic(data).climatology[0]).toBe(13.778);
    expect(data.origin.citation).toContain('doi.org/10.7265/a98x-0f50');
    expect(meta.source).toMatchObject({ ...NSIDC_PUBLISHER });
  });

  it('should leave the days without an observation null: the every-other-day years and the gap', async () => {
    const { data } = (await get('sea-ice')).body as { data: SeaIceData };
    const values = (year: number) =>
      arctic(data).years.find((entry) => entry.year === year)?.values;

    // 1979 has an observation every other day, starting on 2 January.
    expect(values(1979)?.slice(0, 4)).toEqual([null, expect.any(Number), null, expect.any(Number)]);
    // 1987-12-02 and 1988-01-13 are observed, the days between are not.
    const slot = (month: number, day: number) =>
      [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335][month - 1] + day - 1;
    expect(values(1987)?.[slot(12, 2)]).toEqual(expect.any(Number));
    expect(values(1987)?.slice(slot(12, 3))).toEqual(new Array(366 - slot(12, 3)).fill(null));
    expect(values(1988)?.slice(slot(1, 1), slot(1, 13))).toEqual(new Array(12).fill(null));
    expect(values(1988)?.[slot(1, 13)]).toEqual(expect.any(Number));
  });

  it('should cover the complete years only: 1979 to 2025', async () => {
    const { data } = (await get('sea-ice')).body as { data: SeaIceData };
    const { annual } = arctic(data);

    expect(annual.startYear).toBe(1979);
    expect(annual.endYear).toBe(2025);
    expect(annual.minimum).toHaveLength(47);
    expect(annual.minimum[2012 - 1979]).toBe(3.34);
    expect(annual.minimum[0]).not.toBeNull();
    expect(annual.maximum.at(-1)).not.toBeNull();
    // The fixture holds only some years, the others are not complete.
    expect(annual.minimum[1980 - 1979]).toBeNull();
  });

  it('should average the September of 1979 and 2026 as the monthly file does', async () => {
    const { data } = (await get('sea-ice')).body as { data: SeaIceData };
    const { september } = arctic(data);

    expect(september).toMatchObject({ startYear: 1978, endYear: 2026 });
    expect(september.mean[1979 - 1978]).toBeCloseTo(7.05, 2);
    expect(september.mean[2026 - 1978]).toBeCloseTo(4.81, 2);
    expect(september.mean[0]).toBeNull();
  });

  it('should name the record low of each hemisphere', async () => {
    const { data } = (await get('sea-ice')).body as { data: SeaIceData };

    expect(arctic(data).record).toMatchObject({ date: '2012-09-16', extent: 3.34 });
    expect(data.hemispheres[1].record.date.slice(0, 4)).toBe('2023');
  });

  it('should list the last 90 days with the climatology of each day', async () => {
    const { data } = (await get('sea-ice')).body as { data: SeaIceData };
    const { recent, latest } = arctic(data);

    expect(recent).toHaveLength(90);
    expect(recent.at(-1)).toEqual(latest);
    expect(latest).toEqual({
      date: '2026-12-01',
      extent: 10.042,
      climatology: expect.any(Number),
    });
  });

  it('should download the five files once and cache them, with no query string', async () => {
    const { app: fresh, fetchStub: freshStub } = await appWith(okRoutes);

    for (let request = 0; request < 2; request++) {
      await supertest(fresh.getHttpServer()).get(`${BASE}/sea-ice`);
      await supertest(fresh.getHttpServer()).get(`${BASE}/reference-glaciers`);
    }

    const urls = freshStub.mock.calls.map(([url]) => String(url)).sort();
    expect(urls).toEqual(
      [
        'https://wgms.ch/data/faq/mb_ref.csv',
        ...NSIDC_FILES.map((path) => `https://${NSIDC_URL}${path}`),
      ].sort(),
    );
    await fresh.close();
  });

  it('should ignore a query string', async () => {
    for (const section of SECTIONS) {
      const plain = await get(section);
      const withQuery = await supertest(app.getHttpServer()).get(`${BASE}/${section}?country=ARG`);

      expect(withQuery.status).toBe(200);
      expect(withQuery.body.data).toEqual(plain.body.data);
    }
  });

  it('should list the glacier providers and dataset in the data sources catalog', async () => {
    const response = await supertest(app.getHttpServer()).get('/api/v1/data-sources');

    const { providers, datasets } = response.body.data as {
      providers: {
        id: string;
        categories: string[];
        lastUpdatedBasis: string;
        origins: { citation: string; license: { name: string; url: string } }[];
      }[];
      datasets: { id: string; categories: string[]; publications: { entryCount: number }[] }[];
    };
    const wgms = providers.find(({ id }) => id === 'wgms');
    const nsidc = providers.find(({ id }) => id === 'nsidc');

    expect(wgms).toMatchObject({ categories: ['glacier-melting'], lastUpdatedBasis: 'retrieval' });
    expect(wgms?.origins[0].citation).toContain('doi:10.5904/wgms-fog-2026-02-10');
    expect(nsidc).toMatchObject({ categories: ['glacier-melting'], lastUpdatedBasis: 'retrieval' });
    expect(nsidc?.origins[0].citation).toContain('10.7265/a98x-0f50');
    expect(datasets.find(({ id }) => id === 'glacier-melting-glambie')).toMatchObject({
      categories: ['glacier-melting'],
      publications: [{ entryCount: 19 }],
    });
  });

  it('should document the four routes in Swagger, the live ones with a 502', () => {
    const document: OpenAPIObject = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('test').build(),
    );

    for (const section of SECTIONS) {
      const operation = document.paths[`${BASE}/${section}`]?.get;
      const codes = Object.keys(operation?.responses ?? {});

      expect(operation?.tags).toEqual(['Glacier Melting']);
      expect(operation?.summary).toBeTruthy();
      expect(codes).toContain('200');
      expect(codes.includes('502')).toBe(LIVE_SECTIONS.includes(section as 'sea-ice'));
    }
  });
});

describe('GET /api/v1/glacier-melting provider independence', () => {
  let spies: jest.SpyInstance[];

  beforeEach(() => {
    spies = silenceLogger();
  });

  afterEach(() => {
    spies.forEach((spy) => spy.mockRestore());
  });

  async function statuses(route: Route, store = new StubSnapshotStore()) {
    const { app } = await appWith(route, store);
    const result: Record<string, { status: number; body: Record<string, unknown> }> = {};
    for (const section of SECTIONS) {
      const response = await supertest(app.getHttpServer()).get(`${BASE}/${section}`);
      result[section] = { status: response.status, body: response.body };
    }
    await app.close();
    return result;
  }

  it('should answer the static sections with every external provider failing', async () => {
    const result = await statuses(() => new Response('unavailable', { status: 503 }));

    expect(result['global-mass-change'].status).toBe(200);
    expect(result['regions'].status).toBe(200);
    expect(result['global-mass-change'].body.meta).not.toHaveProperty('stale');
    expect(result['reference-glaciers'].status).toBe(502);
    expect(result['sea-ice'].status).toBe(502);
  }, 30_000);

  it('should answer 502 only for the reference glaciers when WGMS is down and nothing is stored', async () => {
    const result = await statuses(failing(WGMS_URL));

    expect(result['reference-glaciers'].status).toBe(502);
    expect(result['reference-glaciers'].body).toEqual(PROVIDER_ERROR_BODY);
    expect(SECTIONS.filter((section) => result[section].status === 200)).toEqual([
      'global-mass-change',
      'regions',
      'sea-ice',
    ]);
  }, 20_000);

  it('should answer 502 only for the sea ice when NSIDC is down and nothing is stored', async () => {
    const result = await statuses(failing(NSIDC_URL));

    expect(result['sea-ice'].status).toBe(502);
    expect(result['sea-ice'].body).toEqual(PROVIDER_ERROR_BODY);
    expect(result['reference-glaciers'].status).toBe(200);
  }, 20_000);

  it('should answer 502 when one of the four NSIDC files fails, never a single hemisphere', async () => {
    const result = await statuses(failing(NSIDC_FILES[3]));

    expect(result['sea-ice'].status).toBe(502);
    expect(result['sea-ice'].body).toEqual(PROVIDER_ERROR_BODY);
  }, 20_000);

  it('should answer 502 when the WGMS header changes', async () => {
    const result = await statuses((url) =>
      url.includes(WGMS_URL)
        ? new Response(fixture('mb_ref.csv').replace('MB_REF_count', 'count'), { status: 200 })
        : okRoutes(url),
    );

    expect(result['reference-glaciers'].status).toBe(502);
    expect(result['sea-ice'].status).toBe(200);
  });

  it('should answer 502 when an NSIDC file changes layout', async () => {
    const result = await statuses((url) =>
      url.endsWith(NSIDC_FILES[0])
        ? new Response(fixture('N_seaice_extent_daily_v4.0.csv').replace('Extent', 'Area'), {
            status: 200,
          })
        : okRoutes(url),
    );

    expect(result['sea-ice'].status).toBe(502);
    expect(result['reference-glaciers'].status).toBe(200);
  });
});

describe('GET /api/v1/glacier-melting snapshot fallback', () => {
  const STORED_AT = '2026-12-01T10:00:00.000Z';
  let spies: jest.SpyInstance[];

  beforeEach(() => {
    spies = silenceLogger();
  });

  afterEach(() => {
    spies.forEach((spy) => spy.mockRestore());
  });

  function seeded(key: string, marker: string): StubSnapshotStore {
    return new StubSnapshotStore().seed(key, {
      fetchedAt: STORED_AT,
      contentHash: 'stored-hash',
      payload: { data: { marker }, lastUpdated: '2026-11-01T00:00:00.000Z' },
    });
  }

  it('should serve the stored sea ice as stale while the other three stay as they are', async () => {
    const store = seeded(GLACIER_MELTING_SNAPSHOT_KEYS.seaIce, 'stored-sea-ice');
    const { app } = await appWith(failing(NSIDC_URL), store);
    const get = (section: string) => supertest(app.getHttpServer()).get(`${BASE}/${section}`);

    const seaIce = await get('sea-ice');
    const reference = await get('reference-glaciers');
    const global = await get('global-mass-change');
    const regions = await get('regions');

    expect(seaIce.status).toBe(200);
    expect(seaIce.body.data).toEqual({ marker: 'stored-sea-ice' });
    expect(seaIce.body.meta).toMatchObject({
      stale: true,
      fetchedAt: STORED_AT,
      source: { ...NSIDC_PUBLISHER, lastUpdated: '2026-11-01T00:00:00.000Z' },
    });
    expect(reference.body.meta.stale).toBe(false);
    expect(global.body.meta).not.toHaveProperty('stale');
    expect(regions.body.meta).not.toHaveProperty('stale');
    await app.close();
  }, 20_000);

  it('should serve the stored sea ice when only one of the four files fails, writing nothing', async () => {
    const store = seeded(GLACIER_MELTING_SNAPSHOT_KEYS.seaIce, 'stored-sea-ice');
    const { app } = await appWith(failing(NSIDC_FILES[2]), store);

    const response = await supertest(app.getHttpServer()).get(`${BASE}/sea-ice`);

    expect(response.status).toBe(200);
    expect(response.body.meta.stale).toBe(true);
    expect(store.count('write')).toBe(0);
    await app.close();
  }, 20_000);

  it('should serve the stored reference glaciers as stale when the WGMS file changed', async () => {
    const store = seeded(GLACIER_MELTING_SNAPSHOT_KEYS.referenceGlaciers, 'stored-reference');
    const { app } = await appWith(
      (url) =>
        url.includes(WGMS_URL)
          ? new Response(fixture('mb_ref.csv').replace('Year,', 'Date,'), { status: 200 })
          : okRoutes(url),
      store,
    );

    const response = await supertest(app.getHttpServer()).get(`${BASE}/reference-glaciers`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ marker: 'stored-reference' });
    expect(response.body.meta).toMatchObject({ stale: true, fetchedAt: STORED_AT });
    await app.close();
  });

  it('should use two fixed snapshot keys, each a lowercase slug', () => {
    expect(GLACIER_MELTING_SNAPSHOT_KEYS).toEqual({
      referenceGlaciers: 'glacier-melting-reference-glaciers',
      seaIce: 'glacier-melting-sea-ice',
    });
    for (const key of Object.values(GLACIER_MELTING_SNAPSHOT_KEYS)) {
      expect(key).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it('should persist each live section under its own key and the static ones under none', async () => {
    const store = new StubSnapshotStore();
    const { app } = await appWith(okRoutes, store);

    for (const section of SECTIONS) {
      await supertest(app.getHttpServer()).get(`${BASE}/${section}`);
    }

    expect(new Set(store.calls.map(({ key }) => key))).toEqual(
      new Set(Object.values(GLACIER_MELTING_SNAPSHOT_KEYS)),
    );
    for (const key of Object.values(GLACIER_MELTING_SNAPSHOT_KEYS)) {
      expect(store.stored(key)).toBeDefined();
    }
    await app.close();
  });

  it('should answer 200 with fresh data when the store rejects every call', async () => {
    const { app } = await appWith(okRoutes, new StubSnapshotStore().failEverything());

    const response = await supertest(app.getHttpServer()).get(`${BASE}/sea-ice`);

    expect(response.status).toBe(200);
    expect(response.body.meta.stale).toBe(false);
    await app.close();
  });
});
