import supertest from 'supertest';

import type { ApiResponse } from '@eco-metrics/shared';

import { SNAPSHOT_STORE } from '../../src/common/snapshots/snapshot-store';
import { PlasticPollutionDatasetsService } from '../../src/modules/plastic-pollution/plastic-pollution-datasets.service';
import { PLASTIC_COUNTRIES_SNAPSHOT_KEY } from '../../src/modules/plastic-pollution/plastic-pollution.constants';
import { pastWarmStart, StubSnapshotStore } from '../common/snapshots/stub-snapshot-store';

import { createApp, fixture, okRoutes, silenceLogger } from './helpers';

function served<T>(response: ApiResponse<T>) {
  if (!response.success) throw new Error(response.error);
  return response;
}

const round = (value: number, digits = 1): number => Number(value.toFixed(digits));

describe('PlasticPollutionDatasetsService served figures', () => {
  const service = new PlasticPollutionDatasetsService();

  it('should serve plastics use with 30 values per array and the 2019 figures', () => {
    const { data } = served(service.getPlasticsUse());

    expect([data.startYear, data.endYear]).toEqual([1990, 2019]);
    for (const series of [data.world.use, data.world.primary, data.world.secondary]) {
      expect(series).toHaveLength(30);
    }
    data.applications.forEach(({ values }) => expect(values).toHaveLength(30));
    expect(round(data.world.use[29])).toBe(459.7);
    expect(round(data.world.primary[29])).toBe(430.6);
    expect(round(data.world.secondary[29])).toBe(29.1);
    const largest = [...data.applications].sort((a, b) => b.values[29] - a.values[29])[0];
    expect(largest.id).toBe('packaging');
    expect(round(largest.values[29])).toBe(142.6);
  });

  it('should serve the four world waste fates of 2019 adding up to 353.3', () => {
    const { data } = served(service.getWaste());
    const [world, ...regions] = data.regions;

    expect([data.startYear, data.endYear]).toEqual([2000, 2019]);
    expect(world.id).toBe('world');
    expect(regions).toHaveLength(15);
    expect(world.recycled).toHaveLength(20);
    const fates = [world.recycled, world.incinerated, world.landfilled, world.mismanaged].map(
      (series) => series[19],
    );
    expect(fates.map((value) => round(value))).toEqual([32.8, 67.3, 173.8, 79.3]);
    expect(round(fates.reduce((sum, value) => sum + value, 0))).toBe(353.3);
  });

  it('should serve the leakage chain of 2019 and the cited figures', () => {
    const { data } = served(service.getLeakage());
    const world = data.regions[0];
    const environment = data.environment.regions[0];

    expect(round(world.toWater[19])).toBe(6.1);
    expect(round(world.toOcean[19])).toBe(1.7);
    expect(round(world.riversStock[19])).toBe(109.4);
    expect(round(world.oceanStock[19])).toBe(30.4);
    expect(round(environment.macro + environment.micro)).toBe(22.1);
    expect(data.garbagePatch).toMatchObject({
      massTonnes: 79000,
      rangeTonnes: [45000, 129000],
      areaKm2: 1600000,
      fishingNetShare: 0.46,
      microplasticPieceShare: 0.94,
      microplasticMassShare: 0.08,
    });
    expect(data.garbagePatch.origin.citation).toMatch(/Lebreton.*2018/);
    expect(data.floatingPlastic).toMatchObject({ massTonnes: 3200000, year: 2020 });
    expect(data.floatingPlastic.origin.citation).toMatch(/Kaandorp.*2023/);
  });

  it('should keep the floating plastic out of every other payload', () => {
    for (const payload of [
      served(service.getPlasticsUse()).data,
      served(service.getWaste()).data,
      served(service.getOutlook()).data,
    ]) {
      expect(JSON.stringify(payload)).not.toContain('floatingPlastic');
      expect(JSON.stringify(payload)).not.toContain('Kaandorp');
    }
  });

  it('should serve the outlook in order with 42 values and the 2060 figures', () => {
    const { data } = served(service.getOutlook());
    const last = (key: 'leakage' | 'waste' | 'oceanStock') =>
      data.scenarios.map((scenario) => round(scenario[key][41]));

    expect(data.scenarios.map(({ id }) => id)).toEqual([
      'baseline',
      'regional-action',
      'global-ambition',
    ]);
    data.scenarios.forEach((scenario) => {
      expect(scenario.waste).toHaveLength(42);
      expect(scenario.use).toHaveLength(42);
      expect(Math.abs(scenario.waste[0] - 353.3)).toBeLessThanOrEqual(0.1);
    });
    expect(last('leakage')).toEqual([44.2, 20.1, 6.4]);
    expect(last('waste')).toEqual([1014.1, 836.7, 679.5]);
    expect(last('oceanStock')).toEqual([145.0, 123.2, 103.2]);
  });
});

describe('plastic pollution boot failures', () => {
  afterEach(() => {
    jest.resetModules();
    jest.dontMock('node:fs');
  });

  const serviceWith = (read: (path: string) => string) => {
    jest.resetModules();
    jest.doMock('node:fs', () => {
      const actual = jest.requireActual<typeof import('node:fs')>('node:fs');
      return { ...actual, readFileSync: (path: string) => read(String(path)) };
    });
    return (
      jest.requireActual(
        '../../src/modules/plastic-pollution/plastic-pollution-datasets.service',
      ) as {
        PlasticPollutionDatasetsService: new () => unknown;
      }
    ).PlasticPollutionDatasetsService;
  };

  it('should throw, stopping the boot, when the data file is missing', () => {
    const Service = serviceWith((path) => {
      throw Object.assign(new Error(`ENOENT: no such file ${path}`), { code: 'ENOENT' });
    });

    expect(() => new Service()).toThrow(/Failed to load plastic pollution data/);
  });

  it('should throw naming the figure when a cited share is outside 0 to 1', () => {
    const actual = jest.requireActual<typeof import('node:fs')>('node:fs');
    const Service = serviceWith((path) => {
      const text = actual.readFileSync(path, 'utf8');
      if (!path.endsWith('plastic-pollution-cited-figures.json')) return text;
      const file = JSON.parse(text);
      file.garbagePatch.fishingNetShare = 1.5;
      return JSON.stringify(file);
    });

    expect(() => new Service()).toThrow(/fishingNetShare/);
  });
});

describe('GET /api/v1/plastic-pollution/countries figures', () => {
  beforeEach(() => silenceLogger());
  afterEach(() => jest.restoreAllMocks());

  it('should answer the India total 9.28 Mt and the World total 52.1 Mt, fresh', async () => {
    const { app } = await createApp(okRoutes, (builder) => {
      builder.overrideProvider(SNAPSHOT_STORE).useValue(new StubSnapshotStore());
    });

    const { status, body } = await supertest(app.getHttpServer()).get(
      '/api/v1/plastic-pollution/countries',
    );
    const total = (code: string) =>
      body.data.entities.find((entity: { code: string }) => entity.code === code).total;

    expect(status).toBe(200);
    expect(body.meta.stale).toBe(false);
    expect(round(total('IND') / 1e6, 2)).toBe(9.28);
    expect(round(total('OWID_WRL') / 1e6)).toBe(52.1);
    await app.close();
  }, 30_000);

  it('should answer 502 without a snapshot when the metadata reports another unit', async () => {
    const { app } = await createApp(
      (url) =>
        url.includes('/indicators/1134064.metadata.json')
          ? new Response(
              fixture('indicator-1134064-metadata.json').replace(
                '"unit": "tonnes"',
                '"unit": "kg"',
              ),
              { status: 200 },
            )
          : okRoutes(url),
      (builder) => {
        builder.overrideProvider(SNAPSHOT_STORE).useValue(new StubSnapshotStore());
      },
    );

    const { status } = await supertest(app.getHttpServer()).get(
      '/api/v1/plastic-pollution/countries',
    );

    expect(status).toBe(502);
    await app.close();
  }, 30_000);
});

describe('plastic pollution countries snapshot', () => {
  beforeEach(() => silenceLogger());
  afterEach(() => jest.restoreAllMocks());

  it('should use a fixed key that matches the snapshot key pattern', () => {
    expect(PLASTIC_COUNTRIES_SNAPSHOT_KEY).toBe('plastic-pollution-countries');
    expect(PLASTIC_COUNTRIES_SNAPSHOT_KEY).toMatch(/^[a-z0-9-]+$/);
  });

  it('should serve all five endpoints, only the countries one stale, with the provider down', async () => {
    const healthy = await createApp(okRoutes, (builder) => {
      builder.overrideProvider(SNAPSHOT_STORE).useValue(new StubSnapshotStore());
    });
    const store = new StubSnapshotStore();
    const warm = await createApp(okRoutes, (builder) => {
      builder.overrideProvider(SNAPSHOT_STORE).useValue(store);
    });
    await supertest(warm.app.getHttpServer()).get('/api/v1/plastic-pollution/countries');
    const stored = store.stored(PLASTIC_COUNTRIES_SNAPSHOT_KEY);
    await Promise.all([healthy.app.close(), warm.app.close()]);
    expect(stored).toBeDefined();

    const { app } = await createApp(
      () => new Response('unavailable', { status: 503 }),
      (builder) => {
        builder
          .overrideProvider(SNAPSHOT_STORE)
          .useValue(
            new StubSnapshotStore().seed(PLASTIC_COUNTRIES_SNAPSHOT_KEY, pastWarmStart(stored!)),
          );
      },
    );
    for (const section of ['plastics-use', 'waste', 'leakage', 'countries', 'outlook']) {
      const { status, body } = await supertest(app.getHttpServer()).get(
        `/api/v1/plastic-pollution/${section}`,
      );

      expect(status).toBe(200);
      expect(body.meta.stale).toBe(section === 'countries' ? true : undefined);
    }
    await app.close();
  }, 30_000);
});
