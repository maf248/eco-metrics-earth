import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import supertest from 'supertest';

import { SNAPSHOT_STORE } from '../../src/common/snapshots/snapshot-store';
import { PLASTIC_COUNTRIES_SNAPSHOT_KEY } from '../../src/modules/plastic-pollution/plastic-pollution.constants';
import { pastWarmStart, StubSnapshotStore } from '../common/snapshots/stub-snapshot-store';

import { type Route, createApp, failing, okRoutes, silenceLogger } from './helpers';

const BASE = '/api/v1/plastic-pollution';
const SECTIONS = ['plastics-use', 'waste', 'leakage', 'countries', 'outlook'] as const;
const PROVIDER_ERROR_BODY = {
  success: false,
  error: 'Data provider unavailable or returned invalid data',
  status: 502,
};

async function appWith(route: Route, store = new StubSnapshotStore()) {
  const { app, fetchStub } = await createApp(route, (builder) => {
    builder.overrideProvider(SNAPSHOT_STORE).useValue(store);
  });
  return { app, fetchStub, store };
}

describe('GET /api/v1/plastic-pollution healthy', () => {
  let app: INestApplication;
  beforeAll(async () => {
    ({ app } = await appWith(okRoutes));
  });
  afterAll(async () => {
    await app.close();
  });

  const get = (section: string) => supertest(app.getHttpServer()).get(`${BASE}/${section}`);

  it('should answer 200 with the envelope for each of the five sections', async () => {
    for (const section of SECTIONS) {
      const response = await get(section);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ success: true, status: 200 });
      expect(new Date(response.body.meta.fetchedAt).toISOString()).toBe(
        response.body.meta.fetchedAt,
      );
    }
  });

  it('should mark only the countries section as fresh from a provider', async () => {
    for (const section of SECTIONS) {
      const { meta } = (await get(section)).body;

      if (section === 'countries') {
        expect(meta.stale).toBe(false);
        expect(meta.source.provider).toBe('Our World in Data');
      } else {
        expect(meta).not.toHaveProperty('stale');
        expect(meta.source.provider).toBe('OECD');
      }
    }
  });

  it('should serve the countries with World first and the cited share', async () => {
    const { data } = (await get('countries')).body;

    expect(data.year).toBe(2020);
    expect(data.openBurningShare).toBe(0.57);
    expect(data.entities[0].code).toBe('OWID_WRL');
    expect(data.origin.producer).toBe('Cottom et al.');
  });

  it('should ignore a query string', async () => {
    for (const section of SECTIONS) {
      const plain = await get(section);
      const withQuery = await supertest(app.getHttpServer()).get(`${BASE}/${section}?country=ARG`);

      expect(withQuery.status).toBe(200);
      expect(withQuery.body.data).toEqual(plain.body.data);
    }
  });

  it('should list the OECD datasets and the Cottom origin in the data sources catalog', async () => {
    const { data } = (await supertest(app.getHttpServer()).get('/api/v1/data-sources')).body as {
      data: {
        providers: { id: string; categories: string[]; origins: { producer: string }[] }[];
        datasets: { id: string; categories: string[] }[];
      };
    };
    const owid = data.providers.find(({ id }) => id === 'owid');

    expect(data.datasets.filter(({ id }) => id.startsWith('plastic-pollution'))).toHaveLength(3);
    expect(owid?.categories).toContain('plastic-pollution');
    expect(owid?.origins.map(({ producer }) => producer)).toContain('Cottom et al.');
  });

  it('should document the five routes in Swagger, only the countries with a 502', () => {
    const document: OpenAPIObject = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('test').build(),
    );

    for (const section of SECTIONS) {
      const operation = document.paths[`${BASE}/${section}`]?.get;
      const codes = Object.keys(operation?.responses ?? {});

      expect(operation?.tags).toEqual(['Plastic Pollution']);
      expect(codes).toContain('200');
      expect(codes.includes('502')).toBe(section === 'countries');
    }
  });
});

describe('GET /api/v1/plastic-pollution provider failure', () => {
  let spies: jest.SpyInstance[];
  beforeEach(() => {
    spies = silenceLogger() as unknown as jest.SpyInstance[];
  });
  afterEach(() => {
    jest.restoreAllMocks();
    void spies;
  });

  it('should answer the four OECD sections with the provider down and 502 only for countries', async () => {
    const { app } = await appWith(() => new Response('unavailable', { status: 503 }));

    for (const section of SECTIONS) {
      const response = await supertest(app.getHttpServer()).get(`${BASE}/${section}`);

      expect(response.status).toBe(section === 'countries' ? 502 : 200);
      if (section === 'countries') {
        expect(response.body).toEqual(PROVIDER_ERROR_BODY);
      }
    }
    await app.close();
  }, 30_000);

  it('should answer 502 when one of the indicator metadata files fails', async () => {
    const { app } = await appWith(failing('indicators/1134067'));

    const response = await supertest(app.getHttpServer()).get(`${BASE}/countries`);

    expect(response.status).toBe(502);
    await app.close();
  }, 30_000);

  it('should serve the stored payload as stale when the provider fails', async () => {
    const healthy = await appWith(okRoutes);
    const first = await supertest(healthy.app.getHttpServer()).get(`${BASE}/countries`);
    const stored = healthy.store.stored(PLASTIC_COUNTRIES_SNAPSHOT_KEY);
    await healthy.app.close();

    expect(first.status).toBe(200);
    expect(stored).toBeDefined();

    const store = new StubSnapshotStore().seed(
      PLASTIC_COUNTRIES_SNAPSHOT_KEY,
      pastWarmStart(stored!),
    );
    const { app } = await appWith(() => new Response('unavailable', { status: 503 }), store);
    const response = await supertest(app.getHttpServer()).get(`${BASE}/countries`);

    expect(response.status).toBe(200);
    expect(response.body.meta.stale).toBe(true);
    expect(response.body.data).toEqual(first.body.data);
    await app.close();
  }, 30_000);
});
