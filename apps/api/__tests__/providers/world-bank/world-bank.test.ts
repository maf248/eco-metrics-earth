import { Test } from '@nestjs/testing';

import { ProviderDataError, ProviderError } from '../../../src/common/errors/provider-error';
import { OUTBOUND_FETCH } from '../../../src/common/http/outbound-http-client.service';
import { WORLD_BANK_PUBLISHER } from '../../../src/common/publishers/publishers';
import { AppConfigService } from '../../../src/config/app-config.service';
import { WorldBankClient } from '../../../src/modules/providers/world-bank/world-bank-client.service';
import { WorldBankStatus } from '../../../src/modules/providers/world-bank/world-bank-status';
import {
  FISHBASE_ORIGIN,
  IUCN_UNEP_WCMC_ORIGIN,
} from '../../../src/modules/providers/world-bank/world-bank.constants';
import { WorldBankModule } from '../../../src/modules/providers/world-bank/world-bank.module';
import {
  combineWorldBankIndicators,
  parseWorldBankIndicator,
} from '../../../src/modules/providers/world-bank/world-bank.parser';
import { failing, jsonFixture, okRoutes } from '../../endangered-species/helpers';

const BASE = 'https://api.worldbank.org/v2';
const META = { page: 1, pages: 1, per_page: 500, total: 3, lastupdated: '2026-11-11' };

function row(code: string, name: string, value: number | null, date = '2022'): unknown {
  return {
    indicator: { id: 'EN.MAM.THRD.NO', value: 'Mammal species, threatened' },
    country: { id: 'XX', value: name },
    countryiso3code: code,
    date,
    value,
  };
}

function routing(route: (url: string) => Response = okRoutes): jest.Mock {
  return jest.fn((input: string | URL) => Promise.resolve(route(String(input))));
}

async function buildClient(fetchStub: jest.Mock): Promise<WorldBankClient> {
  const moduleRef = await Test.createTestingModule({ imports: [WorldBankModule] })
    .overrideProvider(OUTBOUND_FETCH)
    .useValue(fetchStub)
    .overrideProvider(AppConfigService)
    .useValue({
      worldBankBaseUrl: BASE,
      worldBankCacheTtlSeconds: 3600,
      owidHttpTimeoutMs: 10000,
    } as AppConfigService)
    .compile();

  return moduleRef.get(WorldBankClient);
}

describe('parseWorldBankIndicator', () => {
  it('should keep countries and drop aggregates', () => {
    const parsed = parseWorldBankIndicator(
      [
        META,
        [
          row('WLD', 'World', null),
          row('LAC', 'Latin America & Caribbean', 500),
          row('HIC', 'High income', 900),
          row('BRA', 'Brazil', 97),
        ],
      ],
      'test',
    );

    expect([...parsed.countries.keys()]).toEqual(['BRA']);
    expect(parsed.countries.get('BRA')).toEqual({ name: 'Brazil', value: 97 });
  });

  it('should map Kosovo to the map geometry code', () => {
    const parsed = parseWorldBankIndicator([META, [row('XKX', 'Kosovo', 12)]], 'test');

    expect([...parsed.countries.keys()]).toEqual(['OWID_KOS']);
  });

  it('should keep a null value as null', () => {
    const parsed = parseWorldBankIndicator([META, [row('ARG', 'Argentina', null)]], 'test');

    expect(parsed.countries.get('ARG')?.value).toBeNull();
  });

  it('should read the update date as an ISO timestamp', () => {
    const parsed = parseWorldBankIndicator([META, []], 'test');

    expect(parsed.lastUpdated).toBe('2026-11-11T00:00:00.000Z');
  });

  it('should refuse a row of another year', () => {
    expect(() =>
      parseWorldBankIndicator([META, [row('BRA', 'Brazil', 97, '2018')]], 'test'),
    ).toThrow(ProviderDataError);
  });

  it.each([
    ['a string', 'many'],
    ['a negative number', -1],
    ['NaN', Number.NaN],
  ])('should refuse a value that is %s', (_label, value) => {
    expect(() =>
      parseWorldBankIndicator([META, [row('BRA', 'Brazil', value as number)]], 'test'),
    ).toThrow(ProviderDataError);
  });

  it.each([
    ['an error message object', [{ message: [{ id: '120', value: 'Invalid format' }] }]],
    ['an object', { page: 1 }],
    ['a pair whose rows are not an array', [META, 'rows']],
    ['a pair without a valid update date', [{ ...META, lastupdated: 'never' }, []]],
    ['a pair without meta', [null, []]],
    ['a row that is not an object', [META, ['row']]],
    ['a country row without a name', [META, [{ ...(row('BRA', '', 1) as object), country: {} }]]],
  ])('should throw ProviderDataError for %s', (_label, json) => {
    expect(() => parseWorldBankIndicator(json, 'test')).toThrow(ProviderDataError);
  });
});

describe('combineWorldBankIndicators', () => {
  const indicator = (entries: [string, string, number | null][], lastUpdated: string) => ({
    lastUpdated,
    countries: new Map(entries.map(([code, name, value]) => [code, { name, value }])),
  });

  it('should drop a country with no value in any group and keep partial ones', () => {
    const result = combineWorldBankIndicators({
      mammals: indicator(
        [
          ['BRA', 'Brazil', 97],
          ['ARG', 'Argentina', null],
          ['XXX', 'Nowhere', null],
        ],
        '2026-11-01T00:00:00.000Z',
      ),
      birds: indicator([['BRA', 'Brazil', 155]], '2026-11-11T00:00:00.000Z'),
      fish: indicator([['ARG', 'Argentina', 83]], '2026-11-02T00:00:00.000Z'),
      plants: indicator([], '2026-11-03T00:00:00.000Z'),
    });

    expect(result.year).toBe(2022);
    expect(result.lastUpdated).toBe('2026-11-11T00:00:00.000Z');
    expect(result.countries).toEqual([
      { code: 'BRA', name: 'Brazil', mammals: 97, birds: 155, fish: null, plants: null },
      { code: 'ARG', name: 'Argentina', mammals: null, birds: null, fish: 83, plants: null },
    ]);
  });

  it('should throw ProviderDataError when no country has a value', () => {
    const empty = indicator([['BRA', 'Brazil', null]], '2026-11-01T00:00:00.000Z');

    expect(() =>
      combineWorldBankIndicators({ mammals: empty, birds: empty, fish: empty, plants: empty }),
    ).toThrow(ProviderDataError);
  });
});

describe('WorldBankClient', () => {
  it('should make four requests for 2022, one per indicator', async () => {
    const fetchStub = routing();
    const client = await buildClient(fetchStub);

    await client.getThreatenedSpecies();

    const urls = (fetchStub.mock.calls as [string][]).map(([url]) => new URL(url));
    expect(urls.map(({ pathname }) => pathname).sort()).toEqual([
      '/v2/country/all/indicator/EN.BIR.THRD.NO',
      '/v2/country/all/indicator/EN.FSH.THRD.NO',
      '/v2/country/all/indicator/EN.HPT.THRD.NO',
      '/v2/country/all/indicator/EN.MAM.THRD.NO',
    ]);
    for (const url of urls) {
      expect(url.searchParams.get('date')).toBe('2022');
      expect(url.searchParams.get('format')).toBe('json');
      expect(url.searchParams.get('per_page')).toBe('500');
    }
  });

  it('should read the reported values of Brazil and Argentina from the captured responses', async () => {
    const client = await buildClient(routing());

    const { countries } = await client.getThreatenedSpecies();

    expect(countries.find(({ code }) => code === 'BRA')).toMatchObject({
      mammals: 97,
      birds: 155,
      fish: 360,
      plants: 1346,
    });
    expect(countries.find(({ code }) => code === 'ARG')).toMatchObject({
      mammals: 39,
      birds: 54,
      fish: 83,
      plants: 73,
    });
  });

  it('should drop the aggregates, the world row and the countries with no value', async () => {
    const client = await buildClient(routing());

    const { countries, lastUpdated } = await client.getThreatenedSpecies();

    const codes = countries.map(({ code }) => code);
    expect(codes).not.toContain('WLD');
    expect(codes).not.toContain('OWID_KOS');
    expect(codes.every((code) => /^[A-Z]{3}$/.test(code))).toBe(true);
    expect(countries.length).toBeGreaterThan(200);
    expect(lastUpdated).toBe('2026-11-11T00:00:00.000Z');
    const captured =
      jsonFixture<[unknown, { countryiso3code: string }[]]>('world-bank/mammals.json');
    expect(captured[1].some(({ countryiso3code }) => countryiso3code === 'WLD')).toBe(true);
  });

  it('should call the transport once within the TTL and return copies', async () => {
    const fetchStub = routing();
    const client = await buildClient(fetchStub);

    const first = await client.getThreatenedSpecies();
    first.countries.pop();
    const second = await client.getThreatenedSpecies();

    expect(fetchStub).toHaveBeenCalledTimes(4);
    expect(second.countries.length).toBe(first.countries.length + 1);
  });

  it('should reject with a ProviderError and cache nothing when one indicator fails', async () => {
    let failFish = true;
    const fetchStub = routing((url) =>
      failFish && url.includes('EN.FSH.THRD.NO')
        ? new Response('gone', { status: 404 })
        : okRoutes(url),
    );
    const client = await buildClient(fetchStub);

    await expect(client.getThreatenedSpecies()).rejects.toBeInstanceOf(ProviderError);

    failFish = false;
    await expect(client.getThreatenedSpecies()).resolves.toMatchObject({ year: 2022 });
  });

  it('should map an HTML body to a ProviderDataError', async () => {
    const client = await buildClient(
      routing((url) =>
        url.includes('EN.BIR.THRD.NO')
          ? new Response('<html></html>', { status: 200 })
          : okRoutes(url),
      ),
    );

    await expect(client.getThreatenedSpecies()).rejects.toBeInstanceOf(ProviderDataError);
  });

  it('should refuse a response of another year', async () => {
    const client = await buildClient(
      routing((url) => {
        if (!url.includes('EN.MAM.THRD.NO')) {
          return okRoutes(url);
        }
        const [meta, rows] = jsonFixture<[unknown, { date: string }[]]>('world-bank/mammals.json');
        return new Response(JSON.stringify([meta, rows.map((r) => ({ ...r, date: '2018' }))]), {
          status: 200,
        });
      }),
    );

    await expect(client.getThreatenedSpecies()).rejects.toThrow(/2018/);
  });

  it('should fail on the failing helper route too', async () => {
    const client = await buildClient(routing(failing('EN.HPT.THRD.NO')));

    await expect(client.getThreatenedSpecies()).rejects.toBeInstanceOf(ProviderError);
  });
});

describe('WorldBankStatus', () => {
  it('should contribute nothing before a category registers', () => {
    expect(new WorldBankStatus().getDataSources()).toEqual([]);
  });

  it('should declare one provider entry with both origins', () => {
    const status = new WorldBankStatus();
    status.registerCategory('endangered-species');

    const [contribution] = status.getDataSources();

    expect(contribution.source).toMatchObject({
      id: 'world-bank',
      ...WORLD_BANK_PUBLISHER,
      categories: ['endangered-species'],
      lastUpdatedBasis: 'retrieval',
    });
    expect(contribution.source).toHaveProperty('origins', [
      { ...IUCN_UNEP_WCMC_ORIGIN, categories: ['endangered-species'] },
      { ...FISHBASE_ORIGIN, categories: ['endangered-species'] },
    ]);
  });

  it('should credit both origins under the World Bank license', () => {
    for (const origin of [IUCN_UNEP_WCMC_ORIGIN, FISHBASE_ORIGIN]) {
      expect(origin.license).toEqual({
        name: 'CC BY 4.0',
        url: 'https://datacatalog.worldbank.org/public-licenses#cc-by',
      });
      expect(origin.notice).toBeDefined();
    }
  });

  it('should use the provider basis and move the timestamp only forward', () => {
    const status = new WorldBankStatus();
    status.registerCategory('endangered-species');

    status.recordUpdate('2026-11-11T00:00:00.000Z');
    status.recordUpdate('2026-10-01T00:00:00.000Z');

    expect(status.getDataSources()[0].source).toMatchObject({
      lastUpdated: '2026-11-11T00:00:00.000Z',
      lastUpdatedBasis: 'provider',
    });
  });
});
