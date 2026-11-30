import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import supertest from 'supertest';

import type {
  LivingPlanetIndexData,
  RedListData,
  ThreatenedByCountryData,
} from '@eco-metrics/shared';

import {
  GBIF_PUBLISHER,
  OWID_PUBLISHER,
  WORLD_BANK_PUBLISHER,
} from '../../src/common/publishers/publishers';
import { SNAPSHOT_STORE } from '../../src/common/snapshots/snapshot-store';
import { ENDANGERED_SPECIES_SNAPSHOT_KEYS } from '../../src/modules/endangered-species/endangered-species.constants';
import { GbifClient } from '../../src/modules/providers/gbif/gbif-client.service';
import { OwidProviderStatus } from '../../src/modules/providers/owid/owid-provider-status';
import { StubSnapshotStore } from '../common/snapshots/stub-snapshot-store';

import { type Route, createApp, failing, fixture, okRoutes, silenceLogger } from './helpers';

const BASE = '/api/v1/endangered-species';
const SECTIONS = ['red-list', 'living-planet-index', 'threatened-by-country'] as const;
const PROVIDER_ERROR_BODY = {
  success: false,
  error: 'Data provider unavailable or returned invalid data',
  status: 502,
};

const GBIF_URL = 'api.gbif.org/v1/';
const WORLD_BANK_URL = 'api.worldbank.org/v2/';
const OWID_CHART_URL = '/grapher/';

describe('GET /api/v1/endangered-species healthy providers', () => {
  let app: INestApplication;
  let fetchStub: jest.Mock;

  beforeAll(async () => {
    ({ app, fetchStub } = await createApp(okRoutes));
  });

  afterAll(async () => {
    await app.close();
  });

  const get = (path: string) => supertest(app.getHttpServer()).get(`${BASE}/${path}`);

  it('should answer 200 with the envelope for each of the three sections', async () => {
    for (const section of SECTIONS) {
      const response = await get(section);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.status).toBe(200);
      expect(response.body.meta.stale).toBe(false);
      expect(new Date(response.body.meta.fetchedAt).toISOString()).toBe(
        response.body.meta.fetchedAt,
      );
    }
  });

  it('should name the provider of each section in meta.source with its own lastUpdated', async () => {
    expect((await get('red-list')).body.meta.source).toEqual({
      ...GBIF_PUBLISHER,
      lastUpdated: '2026-07-30T02:30:35.334Z',
    });
    expect((await get('living-planet-index')).body.meta.source).toEqual({
      ...OWID_PUBLISHER,
      lastUpdated: '2026-10-08T05:38:48.000Z',
    });
    expect((await get('threatened-by-country')).body.meta.source).toEqual({
      ...WORLD_BANK_PUBLISHER,
      lastUpdated: '2026-11-11T00:00:00.000Z',
    });
  });

  it('should serve the red list counts in the fixed code and group order', async () => {
    const { body } = await get('red-list');
    const data = body.data as RedListData;

    expect(Object.keys(data.counts)).toEqual(['LC', 'NT', 'VU', 'EN', 'CR', 'EW', 'EX', 'DD']);
    expect(data.counts).toEqual({
      LC: 91517,
      NT: 10701,
      VU: 18186,
      EN: 20372,
      CR: 10947,
      EW: 83,
      EX: 951,
      DD: 23037,
    });
    expect(data.groups.map(({ id }) => id)).toEqual([
      'mammals',
      'birds',
      'amphibians',
      'reptiles',
      'fishes',
      'insects',
      'plants',
      'fungi',
    ]);
    expect(data.groups.map(({ name }) => name)).toEqual([
      'Mammals',
      'Birds',
      'Amphibians',
      'Reptiles',
      'Fishes',
      'Insects',
      'Plants',
      'Fungi',
    ]);
    expect(data.dataset).toEqual({
      title: 'The IUCN Red List of Threatened Species',
      doi: '10.15468/0qnb58',
      url: 'https://www.gbif.org/dataset/19491596-35ae-4a91-9a98-85cf505f1bd3',
      publishedAt: '2026-07-28',
    });
    expect(data.origin.producer).toBe('International Union for Conservation of Nature (IUCN)');
    expect(data.origin.license.name).toBe('CC BY 4.0');
  });

  it('should serve counts only, with no total and no percentage', async () => {
    const { body } = await get('red-list');
    const data = body.data as RedListData;

    expect(Object.keys(data).sort()).toEqual(['counts', 'dataset', 'groups', 'origin']);
    expect(Object.keys(data.groups[0]).sort()).toEqual(['counts', 'id', 'name']);
  });

  it('should serve the Living Planet Index of six aligned regions, the World first', async () => {
    const { body } = await get('living-planet-index');
    const data = body.data as LivingPlanetIndexData;

    expect(data.regions.map(({ name }) => name)).toEqual([
      'World',
      'Africa',
      'Asia and Pacific',
      'Europe and Central Asia',
      'Latin America and the Caribbean',
      'North America',
    ]);
    expect(data.startYear).toBe(1970);
    expect(data.origin.license.name).toBe('CC BY-SA 4.0');
    expect(data.endYear).toBe(2022);
    expect(data.baseYear).toBe(1970);
    for (const region of data.regions) {
      for (const series of [region.central, region.lower, region.upper]) {
        expect(series).toHaveLength(data.endYear - data.startYear + 1);
      }
    }
    const [world, , , , latinAmerica] = data.regions;
    expect(world.central[0]).toBe(1);
    expect(world.lower[0]).toBe(1);
    expect(world.upper[0]).toBe(1);
    expect(world.central.at(-1)).toBeCloseTo(0.268, 2);
    expect(latinAmerica.central.at(-1)).toBeCloseTo(0.051, 2);
    expect(data.origin.citation).toBe(
      'WWF (2026) Living Planet Report 2026 - The Science of Hope. WWF, Gland, Switzerland.',
    );
    expect(data.origin.disclaimer).toContain('trademark of WWF');
  });

  it('should request the Living Planet Index chart tab with the six entity names', async () => {
    await get('living-planet-index');

    const url = fetchStub.mock.calls
      .map(([input]) => String(input))
      .find((input) => input.includes('/grapher/global-living-planet-index.csv'));
    const query = new URL(url ?? '').searchParams;
    expect(query.get('tab')).toBe('chart');
    expect(query.get('country')).toBe(
      'World~Africa~Asia and Pacific~Europe and Central Asia~Latin America and the Caribbean~North America',
    );
  });

  it('should serve the threatened species of the countries only, sorted by name, with no total', async () => {
    const { body } = await get('threatened-by-country');
    const data = body.data as ThreatenedByCountryData;

    expect(data.year).toBe(2022);
    const names = data.countries.map(({ name }) => name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'en')));
    const codes = data.countries.map(({ code }) => code);
    expect(codes).not.toContain('WLD');
    expect(codes.every((code) => /^[A-Z]{3}$/.test(code))).toBe(true);
    expect(data.countries.find(({ code }) => code === 'BRA')).toEqual({
      code: 'BRA',
      name: 'Brazil',
      mammals: 97,
      birds: 155,
      fish: 360,
      plants: 1346,
    });
    expect(Object.keys(data.countries[0]).sort()).toEqual([
      'birds',
      'code',
      'fish',
      'mammals',
      'name',
      'plants',
    ]);
    expect(data.origins.map(({ producer }) => producer)).toEqual([
      'International Union for Conservation of Nature (IUCN) and UNEP-WCMC',
      'FishBase',
    ]);
  });

  it('should ignore the query string', async () => {
    for (const section of SECTIONS) {
      const plain = await get(section);
      const withQuery = await get(`${section}?country=ARG&year=2018`);

      expect(withQuery.status).toBe(200);
      expect(withQuery.body.data).toEqual(plain.body.data);
    }
  });

  it('should list one OWID entry with the Living Planet Index origin and the two new providers', async () => {
    const response = await supertest(app.getHttpServer()).get('/api/v1/data-sources');

    const providers = response.body.data.providers as {
      id: string;
      categories: string[];
      origins: { producer: string; title: string; categories: string[] }[];
    }[];
    const ids = [...providers, ...response.body.data.datasets].map(({ id }: { id: string }) => id);
    expect(new Set(ids).size).toBe(ids.length);

    const owid = providers.filter(({ id }) => id === 'owid');
    expect(owid).toHaveLength(1);
    expect(owid[0].categories).toContain('endangered-species');
    expect(
      owid[0].origins.find(({ title }) => title === 'Living Planet Index')?.categories,
    ).toEqual(['endangered-species']);
    const producers = owid[0].origins.map(({ producer, title }) => `${producer}\u0000${title}`);
    expect(producers).toEqual(
      [...producers].sort((a, b) => {
        const [pa, ta] = a.split('\u0000');
        const [pb, tb] = b.split('\u0000');
        return pa.localeCompare(pb, 'en') || ta.localeCompare(tb, 'en');
      }),
    );

    const gbif = providers.find(({ id }) => id === 'gbif');
    const worldBank = providers.find(({ id }) => id === 'world-bank');
    expect(gbif?.categories).toEqual(['endangered-species']);
    expect(gbif?.origins.map(({ title }) => title)).toEqual([
      'The IUCN Red List of Threatened Species',
    ]);
    expect(worldBank?.categories).toEqual(['endangered-species']);
    expect(worldBank?.origins).toHaveLength(2);
  });

  it('should document the three routes in Swagger with their 200 and 502 responses', () => {
    const document: OpenAPIObject = SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle('test').build(),
    );

    for (const section of SECTIONS) {
      const operation = document.paths[`${BASE}/${section}`]?.get;
      expect(operation?.tags).toEqual(['Endangered Species']);
      expect(operation?.summary).toBeTruthy();
      expect(Object.keys(operation?.responses ?? {})).toEqual(
        expect.arrayContaining(['200', '502']),
      );
    }
  });
});

describe('GET /api/v1/endangered-species provider independence', () => {
  let spies: jest.SpyInstance[];

  beforeEach(() => {
    spies = silenceLogger();
  });

  afterEach(() => {
    spies.forEach((spy) => spy.mockRestore());
  });

  async function statuses(route: Route, store = new StubSnapshotStore()) {
    const { app } = await createApp(route, (builder) => {
      builder.overrideProvider(SNAPSHOT_STORE).useValue(store);
    });
    const result: Record<string, { status: number; body: Record<string, unknown> }> = {};
    for (const section of SECTIONS) {
      const response = await supertest(app.getHttpServer()).get(`${BASE}/${section}`);
      result[section] = { status: response.status, body: response.body };
    }
    await app.close();
    return result;
  }

  function onlyFailing(result: Awaited<ReturnType<typeof statuses>>): string[] {
    return SECTIONS.filter((section) => result[section].status === 502);
  }

  it('should answer 502 only for the red list when GBIF is down and nothing is stored', async () => {
    const result = await statuses(failing(GBIF_URL));

    expect(onlyFailing(result)).toEqual(['red-list']);
    expect(result['red-list'].body).toEqual(PROVIDER_ERROR_BODY);
  });

  it('should answer 502 only for the red list when one GBIF group request fails', async () => {
    const result = await statuses(failing('highertaxonKey=342414348'));

    expect(onlyFailing(result)).toEqual(['red-list']);
  });

  it('should answer 502 only for the threatened species when the World Bank returns HTML', async () => {
    const result = await statuses((url) =>
      url.includes(WORLD_BANK_URL) ? new Response('<html></html>', { status: 200 }) : okRoutes(url),
    );

    expect(onlyFailing(result)).toEqual(['threatened-by-country']);
    expect(result['threatened-by-country'].body).toEqual(PROVIDER_ERROR_BODY);
  });

  it('should answer 502 only for the Living Planet Index when OWID is down', async () => {
    const result = await statuses(failing(OWID_CHART_URL));

    expect(onlyFailing(result)).toEqual(['living-planet-index']);
  });

  it('should answer 502 for the Living Planet Index when a region is missing from the chart', async () => {
    const csv = fixture('living-planet-index.csv')
      .split('\n')
      .filter((line) => !line.startsWith('Europe and Central Asia,'))
      .join('\n');
    const result = await statuses((url) =>
      url.includes('/grapher/global-living-planet-index.csv')
        ? new Response(csv, { status: 200 })
        : okRoutes(url),
    );

    expect(onlyFailing(result)).toEqual(['living-planet-index']);
  });

  it('should answer 502 for the red list when the dataset license changes', async () => {
    const dataset = JSON.parse(fixture('gbif/dataset.json')) as Record<string, unknown>;
    const result = await statuses((url) =>
      url.includes('/dataset/')
        ? new Response(JSON.stringify({ ...dataset, license: 'http://example.org/nc' }), {
            status: 200,
          })
        : okRoutes(url),
    );

    expect(onlyFailing(result)).toEqual(['red-list']);
  });
});

describe('GET /api/v1/endangered-species snapshot fallback', () => {
  const STORED_AT = '2026-11-23T10:00:00.000Z';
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

  async function appWith(route: Route, store: StubSnapshotStore) {
    return createApp(route, (builder) => {
      builder.overrideProvider(SNAPSHOT_STORE).useValue(store);
    });
  }

  it('should serve the stored red list as stale while the other sections stay fresh', async () => {
    const store = seeded(ENDANGERED_SPECIES_SNAPSHOT_KEYS.redList, 'stored-red-list');
    const { app } = await appWith(failing(GBIF_URL), store);

    const stale = await supertest(app.getHttpServer()).get(`${BASE}/red-list`);
    const fresh = await supertest(app.getHttpServer()).get(`${BASE}/threatened-by-country`);
    const index = await supertest(app.getHttpServer()).get(`${BASE}/living-planet-index`);

    expect(stale.status).toBe(200);
    expect(stale.body.data).toEqual({ marker: 'stored-red-list' });
    expect(stale.body.meta).toMatchObject({
      stale: true,
      fetchedAt: STORED_AT,
      source: { ...GBIF_PUBLISHER, lastUpdated: '2026-11-01T00:00:00.000Z' },
    });
    expect(fresh.body.meta.stale).toBe(false);
    expect(index.body.meta.stale).toBe(false);
    await app.close();
  }, 15_000);

  it('should serve the stored snapshot and write nothing when one of the ten GBIF requests fails', async () => {
    const store = seeded(ENDANGERED_SPECIES_SNAPSHOT_KEYS.redList, 'stored-red-list');
    const { app } = await appWith(failing('highertaxonKey=342431004'), store);

    const response = await supertest(app.getHttpServer()).get(`${BASE}/red-list`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ marker: 'stored-red-list' });
    expect(response.body.meta.stale).toBe(true);
    expect(store.count('write')).toBe(0);
    await app.close();
  }, 15_000);

  it('should serve the stored threatened species as stale when the World Bank is down', async () => {
    const store = seeded(ENDANGERED_SPECIES_SNAPSHOT_KEYS.threatenedByCountry, 'stored-wb');
    const { app } = await appWith(failing(WORLD_BANK_URL), store);

    const response = await supertest(app.getHttpServer()).get(`${BASE}/threatened-by-country`);

    expect(response.status).toBe(200);
    expect(response.body.meta).toMatchObject({ stale: true, fetchedAt: STORED_AT });
    await app.close();
  }, 15_000);

  it('should serve the stored Living Planet Index as stale and not record an update', async () => {
    const store = seeded(ENDANGERED_SPECIES_SNAPSHOT_KEYS.livingPlanetIndex, 'stored-lpi');
    const { app } = await appWith(failing(OWID_CHART_URL), store);
    const recordUpdate = jest.spyOn(app.get(OwidProviderStatus), 'recordProviderUpdate');

    const response = await supertest(app.getHttpServer()).get(`${BASE}/living-planet-index`);

    expect(response.status).toBe(200);
    expect(response.body.meta.stale).toBe(true);
    expect(recordUpdate).not.toHaveBeenCalled();
    await app.close();
  }, 15_000);

  it('should record the update of OWID after a fresh Living Planet Index', async () => {
    const { app } = await appWith(okRoutes, new StubSnapshotStore());
    const recordUpdate = jest.spyOn(app.get(OwidProviderStatus), 'recordProviderUpdate');

    await supertest(app.getHttpServer()).get(`${BASE}/living-planet-index`);

    expect(recordUpdate).toHaveBeenCalledWith('2026-10-08T05:38:48.000Z');
    await app.close();
  });

  it('should answer 502 only for the section with no snapshot', async () => {
    const store = seeded(ENDANGERED_SPECIES_SNAPSHOT_KEYS.redList, 'stored-red-list');
    const { app } = await appWith(failing(WORLD_BANK_URL), store);

    const statuses: Record<string, number> = {};
    for (const section of SECTIONS) {
      statuses[section] = (await supertest(app.getHttpServer()).get(`${BASE}/${section}`)).status;
    }

    expect(statuses).toEqual({
      'red-list': 200,
      'living-planet-index': 200,
      'threatened-by-country': 502,
    });
    await app.close();
  }, 15_000);

  it('should use three fixed snapshot keys, each a lowercase slug', () => {
    expect(ENDANGERED_SPECIES_SNAPSHOT_KEYS).toEqual({
      redList: 'endangered-species-red-list',
      livingPlanetIndex: 'endangered-species-living-planet-index',
      threatenedByCountry: 'endangered-species-threatened-by-country',
    });
    for (const key of Object.values(ENDANGERED_SPECIES_SNAPSHOT_KEYS)) {
      expect(key).toMatch(/^[a-z0-9-]+$/);
    }
  });

  it('should persist each section under its own key', async () => {
    const store = new StubSnapshotStore();
    const { app } = await appWith(okRoutes, store);

    for (const section of SECTIONS) {
      await supertest(app.getHttpServer()).get(`${BASE}/${section}`);
    }

    for (const key of Object.values(ENDANGERED_SPECIES_SNAPSHOT_KEYS)) {
      expect(store.stored(key)).toBeDefined();
    }
    await app.close();
  });

  it('should keep a plain Error as 500 even when a snapshot is stored', async () => {
    const store = seeded(ENDANGERED_SPECIES_SNAPSHOT_KEYS.redList, 'stored-red-list');
    const { app } = await createApp(okRoutes, (builder) => {
      builder.overrideProvider(SNAPSHOT_STORE).useValue(store);
      builder.overrideProvider(GbifClient).useValue({
        getChecklist: () => Promise.reject(new TypeError('bug')),
      });
    });

    const response = await supertest(app.getHttpServer()).get(`${BASE}/red-list`);

    expect(response.status).toBe(500);
    expect(store.count('read')).toBe(0);
    await app.close();
  });

  it('should answer 200 with fresh data when the store rejects every call', async () => {
    const { app } = await appWith(okRoutes, new StubSnapshotStore().failEverything());

    const response = await supertest(app.getHttpServer()).get(`${BASE}/threatened-by-country`);

    expect(response.status).toBe(200);
    expect(response.body.meta.stale).toBe(false);
    await app.close();
  });
});
