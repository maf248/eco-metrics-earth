import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import supertest from 'supertest';

import { SNAPSHOT_STORE } from '../../src/common/snapshots/snapshot-store';
import { REFORESTATION_SNAPSHOT_KEYS } from '../../src/modules/reforestation/reforestation.constants';
import { pastWarmStart, StubSnapshotStore } from '../common/snapshots/stub-snapshot-store';

import {
  FAOSTAT_ZIP_LIMITS,
  FIXTURE_ZIP_LIMITS,
  type Route,
  createApp,
  failing,
  okRoutes,
  silenceLogger,
} from './helpers';

const BASE = '/api/v1/reforestation';
const SECTIONS = ['forest-composition', 'forest-expansion', 'restoration', 'mangroves'] as const;
const LIVE = ['forest-composition', 'forest-expansion'];
const PROVIDER_ERROR_BODY = {
  success: false,
  error: 'Data provider unavailable or returned invalid data',
  status: 502,
};

async function appWith(route: Route, store = new StubSnapshotStore()) {
  const { app, fetchStub } = await createApp(route, (builder) => {
    builder.overrideProvider(SNAPSHOT_STORE).useValue(store);
    builder.overrideProvider(FAOSTAT_ZIP_LIMITS).useValue(FIXTURE_ZIP_LIMITS);
  });
  return { app, fetchStub, store };
}

describe('GET /api/v1/reforestation healthy', () => {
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

  it('should mark only the two live sections as fresh from their provider', async () => {
    const providers: Record<string, string> = {
      'forest-composition': 'FAOSTAT (Food and Agriculture Organization of the United Nations)',
      'forest-expansion': 'Our World in Data',
      mangroves: 'Global Mangrove Watch',
    };
    for (const section of SECTIONS) {
      const { meta } = (await get(section)).body;

      if (LIVE.includes(section)) {
        expect(meta.stale).toBe(false);
      } else {
        expect(meta).not.toHaveProperty('stale');
      }
      if (providers[section]) {
        expect(meta.source.provider).toBe(providers[section]);
      }
    }
  });

  it('should serve the composition with World first and the Last-Modified date', async () => {
    const { data, meta } = (await get('forest-composition')).body;

    expect(data.entities[0].code).toBe('OWID_WRL');
    expect(data.entities[0].planted).toHaveLength(data.endYear - data.startYear + 1);
    expect(data.entities[0].planted.at(-1)).toBe(314351610);
    expect(meta.source.lastUpdated).toBe('2026-10-02T08:15:20.000Z');
  });

  it('should serve the expansion by period with no World', async () => {
    const { data } = (await get('forest-expansion')).body;

    expect(data.periods.map(({ id }: { id: string }) => id)).toEqual([
      '1990-2000',
      '2000-2010',
      '2010-2015',
      '2015-2020',
      '2020-2025',
    ]);
    expect(data.entities.some(({ code }: { code: string }) => code === 'OWID_WRL')).toBe(false);
  });

  it('should serve restoration and mangroves with the retrieval date, never stale', async () => {
    const restoration = (await get('restoration')).body;
    const mangroves = (await get('mangroves')).body;

    expect(restoration.data.treeCoverChange.countries.length).toBeGreaterThan(100);
    expect(restoration.data.fra.values).toHaveLength(6);
    expect(restoration.meta.source.lastUpdated).toBe('2026-12-06');
    expect(restoration.meta).not.toHaveProperty('stale');
    expect(mangroves.data.entities[0].code).toBe('OWID_WRL');
    expect(mangroves.meta.source.lastUpdated).toBe('2026-12-06');
  });

  it('should ignore a query string', async () => {
    for (const section of SECTIONS) {
      const plain = await get(section);
      const withQuery = await supertest(app.getHttpServer()).get(`${BASE}/${section}?country=ARG`);

      expect(withQuery.status).toBe(200);
      expect(withQuery.body.data).toEqual(plain.body.data);
    }
  });

  it('should list one owid and the faostat providers and the three datasets in the catalog', async () => {
    const { data } = (await supertest(app.getHttpServer()).get('/api/v1/data-sources')).body as {
      data: {
        providers: {
          id: string;
          categories: string[];
          origins: { title: string; categories: string[] }[];
        }[];
        datasets: { id: string }[];
      };
    };
    const owid = data.providers.filter(({ id }) => id === 'owid');
    const faostat = data.providers.find(({ id }) => id === 'faostat');

    expect(owid).toHaveLength(1);
    expect(owid[0].categories).toContain('reforestation');
    expect(
      owid[0].origins.find(({ title }) => title === 'Global Forest Resources Assessment 2025')
        ?.categories,
    ).toContain('reforestation');
    expect(faostat?.categories).toEqual(['reforestation']);
    expect(data.providers.map(({ id }) => id)).not.toContain('global-mangrove-watch');
    expect(data.datasets.filter(({ id }) => id.startsWith('reforestation'))).toHaveLength(3);
  });

  it('should document the four routes in Swagger, only the two live ones with a 502', () => {
    const document: OpenAPIObject = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('test').build(),
    );

    for (const section of SECTIONS) {
      const operation = document.paths[`${BASE}/${section}`]?.get;
      const codes = Object.keys(operation?.responses ?? {});

      expect(operation?.tags).toEqual(['Reforestation']);
      expect(codes).toContain('200');
      expect(codes.includes('502')).toBe(LIVE.includes(section));
    }
  });
});

describe('GET /api/v1/reforestation provider failure', () => {
  beforeEach(() => {
    silenceLogger();
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should answer 502 only for the failing live section and 200 for the other three', async () => {
    const { app } = await appWith(failing('bulks-faostat'));

    for (const section of SECTIONS) {
      const response = await supertest(app.getHttpServer()).get(`${BASE}/${section}`);

      expect(response.status).toBe(section === 'forest-composition' ? 502 : 200);
      if (section === 'forest-composition') {
        expect(response.body).toEqual(PROVIDER_ERROR_BODY);
      }
    }
    await app.close();
  }, 30_000);

  it('should answer the bundled sections with every provider down', async () => {
    const { app } = await appWith(() => new Response('unavailable', { status: 503 }));

    for (const section of SECTIONS) {
      const response = await supertest(app.getHttpServer()).get(`${BASE}/${section}`);

      expect(response.status).toBe(LIVE.includes(section) ? 502 : 200);
      if (!LIVE.includes(section)) {
        expect(response.body.meta).not.toHaveProperty('stale');
      }
    }
    await app.close();
  }, 30_000);

  it('should answer 502 when the FAOSTAT zip has an unusable layout and no snapshot', async () => {
    const { app } = await appWith((url) =>
      url.includes('bulks-faostat')
        ? new Response(new Uint8Array([1, 2, 3]), { status: 200 })
        : okRoutes(url),
    );

    const response = await supertest(app.getHttpServer()).get(`${BASE}/forest-composition`);

    expect(response.status).toBe(502);
    await app.close();
  }, 30_000);

  it('should answer 502 when one of the indicator metadata files fails', async () => {
    const { app } = await appWith(failing('indicators/1129224'));

    const response = await supertest(app.getHttpServer()).get(`${BASE}/forest-expansion`);

    expect(response.status).toBe(502);
    await app.close();
  }, 30_000);

  it.each([
    ['forest-composition', REFORESTATION_SNAPSHOT_KEYS.forestComposition, 'bulks-faostat'],
    ['forest-expansion', REFORESTATION_SNAPSHOT_KEYS.forestExpansion, 'ourworldindata'],
  ])(
    'should serve the stored %s payload as stale when its provider fails',
    async (section, key, urlPart) => {
      const healthy = await appWith(okRoutes);
      const first = await supertest(healthy.app.getHttpServer()).get(`${BASE}/${section}`);
      const stored = healthy.store.stored(key);
      await healthy.app.close();

      expect(first.status).toBe(200);
      expect(stored).toBeDefined();

      const store = new StubSnapshotStore().seed(key, pastWarmStart(stored!));
      const { app } = await appWith(failing(urlPart), store);
      const response = await supertest(app.getHttpServer()).get(`${BASE}/${section}`);
      const bundled = await supertest(app.getHttpServer()).get(`${BASE}/mangroves`);

      expect(response.status).toBe(200);
      expect(response.body.meta.stale).toBe(true);
      expect(response.body.data).toEqual(first.body.data);
      expect(bundled.body.meta).not.toHaveProperty('stale');
      await app.close();
    },
    30_000,
  );

  it('should use snapshot keys that match the key pattern and none for mangroves', () => {
    const keys = Object.values(REFORESTATION_SNAPSHOT_KEYS);

    expect(keys).toEqual(['reforestation-forest-composition', 'reforestation-forest-expansion']);
    for (const key of keys) {
      expect(key).toMatch(/^[a-z0-9-]+$/);
    }
  });
});
