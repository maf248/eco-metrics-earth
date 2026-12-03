import { readFileSync } from 'fs';
import { join } from 'path';

import { Test } from '@nestjs/testing';

import { ProviderDataError, ProviderError } from '../../../src/common/errors/provider-error';
import { OUTBOUND_FETCH } from '../../../src/common/http/outbound-http-client.service';
import { NSIDC_PUBLISHER } from '../../../src/common/publishers/publishers';
import { AppConfigService } from '../../../src/config/app-config.service';
import { NsidcClient } from '../../../src/modules/providers/nsidc/nsidc-client.service';
import { NsidcStatus } from '../../../src/modules/providers/nsidc/nsidc-status';
import { NSIDC_ORIGIN } from '../../../src/modules/providers/nsidc/nsidc.constants';
import { NsidcModule } from '../../../src/modules/providers/nsidc/nsidc.module';
import {
  parseNsidcClimatologyCsv,
  parseNsidcDailyCsv,
} from '../../../src/modules/providers/nsidc/nsidc.parser';

const FIXTURES = join(__dirname, '../../glacier-melting/fixtures');
const fixture = (name: string): string => readFileSync(join(FIXTURES, name), 'utf-8');

/** The four files the client must read, under the base URL. */
const NSIDC_FILES = [
  'north/daily/data/N_seaice_extent_daily_v4.0.csv',
  'south/daily/data/S_seaice_extent_daily_v4.0.csv',
  'north/daily/data/N_seaice_extent_climatology_1981-2010_v4.0.csv',
  'south/daily/data/S_seaice_extent_climatology_1981-2010_v4.0.csv',
] as const;

const DAILY_HEADER = [
  'Year, Month, Day,     Extent,    Missing, Source Data',
  'YYYY,    MM,  DD, 10^6 sq km, 10^6 sq km, Source data product web sites: http://nsidc.org/',
];
const SOURCES = `"['/a/b.nc', '/a/c.nc', '/a/d.nc']"`;

function daily(rows: string[], header = DAILY_HEADER): string {
  return [...header, ...rows].join('\n');
}

const row = (date: string, extent = '10.000', missing = '0.000'): string => {
  const [year, month, day] = date.split('-');
  return `${year},    ${month},  ${day},     ${extent},      ${missing},${SOURCES}`;
};

describe('parseNsidcDailyCsv', () => {
  it('should read the quoted source list with commas without parsing it', () => {
    const rows = parseNsidcDailyCsv(daily([`2026,    11,  29,      9.678,      0.000,${SOURCES}`]));

    expect(rows).toEqual([{ date: '2026-11-29', extent: 9.678 }]);
  });

  it('should read the padded cells and the every-other-day rows of 1978', () => {
    const rows = parseNsidcDailyCsv(fixture('N_seaice_extent_daily_v4.0.csv'));

    expect(rows.slice(0, 3)).toEqual([
      { date: '1978-10-26', extent: 10.231 },
      { date: '1978-10-28', extent: 10.42 },
      { date: '1978-10-30', extent: 10.557 },
    ]);
  });

  it('should accept the gap between the rows of 1987-12-02 and 1988-01-13', () => {
    const dates = parseNsidcDailyCsv(fixture('N_seaice_extent_daily_v4.0.csv')).map(
      ({ date }) => date,
    );

    const last = dates.indexOf('1987-12-02');
    expect(dates.slice(last, last + 2)).toEqual(['1987-12-02', '1988-01-13']);
  });

  it('should keep a row whose Missing is above zero', () => {
    const rows = parseNsidcDailyCsv(daily([row('2026-10-17', '16.204', '0.382')]));

    expect(rows).toEqual([{ date: '2026-10-17', extent: 16.204 }]);
  });

  it('should leave out a row marked -9999', () => {
    const rows = parseNsidcDailyCsv(
      daily([row('2026-01-01'), row('2026-01-02', '-9999.000'), row('2026-01-03')]),
    );

    expect(rows.map(({ date }) => date)).toEqual(['2026-01-01', '2026-01-03']);
  });

  it('should end on the last row of the file', () => {
    const rows = parseNsidcDailyCsv(fixture('N_seaice_extent_daily_v4.0.csv'));

    expect(rows.at(-1)).toMatchObject({ date: '2026-12-01' });
  });

  it('should tolerate CRLF line endings, blank lines and a trailing newline', () => {
    const body = `${daily(['', row('2026-01-01'), '', row('2026-01-02')]).replace(/\n/g, '\r\n')}\r\n`;

    expect(parseNsidcDailyCsv(body)).toHaveLength(2);
  });

  it('should accept a line without a source list', () => {
    expect(parseNsidcDailyCsv(daily(['2026, 1, 1, 10.5, 0.000,']))).toEqual([
      { date: '2026-01-01', extent: 10.5 },
    ]);
  });

  it.each([
    ['a changed header', daily([row('2026-01-01')], ['Year, Month, Day, Area', 'units'])],
    ['no rows', daily([])],
    ['only -9999 rows', daily([row('2026-01-01', '-9999')])],
    ['an impossible date', daily([row('2026-02-30')])],
    ['a date that is not numeric', daily(['2026, ab, 01, 10.0, 0.000,x'])],
    ['a repeated date', daily([row('2026-01-01'), row('2026-01-01')])],
    ['dates that do not ascend', daily([row('2026-01-02'), row('2026-01-01')])],
    ['an extent that is not a number', daily([row('2026-01-01', 'abc')])],
    ['a blank extent', daily([row('2026-01-01', '')])],
    ['a negative extent', daily([row('2026-01-01', '-1.500')])],
    ['a Missing that is not a number', daily([row('2026-01-01', '10.0', 'abc')])],
    ['a line with too few columns', daily(['2026, 01, 01, 10.0'])],
  ])('should throw ProviderDataError for %s', (_, body) => {
    expect(() => parseNsidcDailyCsv(body)).toThrow(ProviderDataError);
  });
});

const CLIMATOLOGY_HEADER = 'DOY,   Average Extent,   Std Deviation,      10th';

function climatology(rows = 366, first = 'std Years = 1981-2010', header = CLIMATOLOGY_HEADER) {
  const lines = Array.from(
    { length: rows },
    (_, index) =>
      `${String(index + 1).padStart(3, '0')},           ${13 + index / 100},  0.4,  13.1`,
  );
  return [first, header, ...lines].join('\n');
}

describe('parseNsidcClimatologyCsv', () => {
  it('should read the baseline and the 366 averages of the Arctic fixture', () => {
    const { baseline, averages } = parseNsidcClimatologyCsv(
      fixture('N_seaice_extent_climatology_1981-2010_v4.0.csv'),
    );

    expect(baseline).toEqual({ startYear: 1981, endYear: 2010 });
    expect(averages).toHaveLength(366);
    expect(averages[0]).toBe(13.778);
  });

  it('should read the Antarctic fixture', () => {
    const { baseline, averages } = parseNsidcClimatologyCsv(
      fixture('S_seaice_extent_climatology_1981-2010_v4.0.csv'),
    );

    expect(baseline).toEqual({ startYear: 1981, endYear: 2010 });
    expect(averages).toHaveLength(366);
  });

  it('should keep only the average and tolerate CRLF', () => {
    const { averages } = parseNsidcClimatologyCsv(`${climatology().replace(/\n/g, '\r\n')}\r\n`);

    expect(averages.slice(0, 2)).toEqual([13, 13.01]);
  });

  it.each([
    ['365 rows', climatology(365)],
    ['367 rows', climatology(367)],
    ['another first line', climatology(366, '# something else')],
    ['a baseline that ends before it starts', climatology(366, 'std Years = 2010-1981')],
    ['another header', climatology(366, 'std Years = 1981-2010', 'Day, Mean')],
    ['a first line only', 'std Years = 1981-2010'],
    ['an empty file', ''],
    ['a DOY out of order', climatology().replace('\n002,', '\n003,')],
    [
      'an average that is not a number',
      climatology().replace('\n002,           13.01', '\n002,           x'),
    ],
    [
      'an average that is not positive',
      climatology().replace('\n002,           13.01', '\n002,           0'),
    ],
    [
      'a row without an average',
      climatology().replace('\n002,           13.01,  0.4,  13.1', '\n002'),
    ],
  ])('should throw ProviderDataError for %s', (_, body) => {
    expect(() => parseNsidcClimatologyCsv(body)).toThrow(ProviderDataError);
  });
});

describe('NsidcClient', () => {
  const BASE = 'https://noaadata.apps.nsidc.org/NOAA/G02135';

  async function build(fetchStub: jest.Mock): Promise<NsidcClient> {
    const moduleRef = await Test.createTestingModule({ imports: [NsidcModule] })
      .overrideProvider(OUTBOUND_FETCH)
      .useValue(fetchStub)
      .overrideProvider(AppConfigService)
      .useValue({
        nsidcBaseUrl: BASE,
        nsidcCacheTtlSeconds: 3600,
        owidHttpTimeoutMs: 10000,
      } as AppConfigService)
      .compile();

    return moduleRef.get(NsidcClient);
  }

  /** Serves the fixtures; the southern climatology can be replaced by another answer. */
  const serving = (southernClimatology?: { body: string; status: number }): jest.Mock =>
    jest.fn((url: string) => {
      const file = NSIDC_FILES.find((path) => url === `${BASE}/${path}`);
      if (file === undefined) {
        return Promise.resolve(new Response('not found', { status: 404 }));
      }
      const replaced = file === NSIDC_FILES[3] ? southernClimatology : undefined;
      return Promise.resolve(
        new Response(replaced?.body ?? fixture(file.slice(file.lastIndexOf('/') + 1)), {
          status: replaced?.status ?? 200,
        }),
      );
    });

  it('should hold the daily rows and the climatology of both hemispheres', async () => {
    const client = await build(serving());

    const { baseline, hemispheres } = await client.getSeaIce();

    expect(baseline).toEqual({ startYear: 1981, endYear: 2010 });
    expect(hemispheres.arctic.daily.at(-1)).toMatchObject({ date: '2026-12-01' });
    expect(hemispheres.antarctic.daily.at(-1)).toMatchObject({ date: '2026-12-01' });
    expect(hemispheres.arctic.climatology).toHaveLength(366);
    expect(hemispheres.antarctic.climatology).toHaveLength(366);
  });

  it('should request exactly the four files, with no query string', async () => {
    const fetchStub = serving();
    const client = await build(fetchStub);

    await client.getSeaIce();

    expect(fetchStub.mock.calls.map(([url]) => url).sort()).toEqual(
      NSIDC_FILES.map((path) => `${BASE}/${path}`).sort(),
    );
  });

  it('should call the transport once per file within the TTL and return copies', async () => {
    const fetchStub = serving();
    const client = await build(fetchStub);

    const first = await client.getSeaIce();
    first.hemispheres.arctic.daily.pop();
    first.hemispheres.arctic.climatology[0] = 0;
    first.baseline.startYear = 0;
    const second = await client.getSeaIce();

    expect(fetchStub).toHaveBeenCalledTimes(4);
    expect(second.hemispheres.arctic.daily.at(-1)).toMatchObject({ date: '2026-12-01' });
    expect(second.hemispheres.arctic.climatology[0]).toBe(13.778);
    expect(second.baseline.startYear).toBe(1981);
  });

  it('should keep the retrieval time of the download behind the cached entry', async () => {
    const client = await build(serving());

    const first = await client.getSeaIce();
    const second = await client.getSeaIce();

    expect(new Date(first.retrievedAt).toISOString()).toBe(first.retrievedAt);
    expect(second.retrievedAt).toBe(first.retrievedAt);
  });

  it('should reject with a ProviderError when one file fails after the retries', async () => {
    const client = await build(serving({ body: 'down', status: 503 }));

    await expect(client.getSeaIce()).rejects.toBeInstanceOf(ProviderError);
  }, 15_000);

  it('should reject with a ProviderDataError when one file is invalid', async () => {
    const client = await build(serving({ body: 'std Years = 1981-2010\n', status: 200 }));

    await expect(client.getSeaIce()).rejects.toBeInstanceOf(ProviderDataError);
  });

  it('should reject when the two climatologies have different baselines', async () => {
    const southern = fixture('S_seaice_extent_climatology_1981-2010_v4.0.csv').replace(
      'std Years = 1981-2010',
      'std Years = 1991-2020',
    );
    const client = await build(serving({ body: southern, status: 200 }));

    await expect(client.getSeaIce()).rejects.toThrow('baselines of the two hemispheres differ');
  });
});

describe('NsidcStatus', () => {
  it('should contribute nothing before a category registers', () => {
    expect(new NsidcStatus().getDataSources()).toEqual([]);
  });

  it('should declare one provider entry with the retrieval basis and its origin', () => {
    const status = new NsidcStatus();
    status.registerCategory('glacier-melting');

    const contributions = status.getDataSources();

    expect(contributions).toHaveLength(1);
    expect(contributions[0].kind).toBe('provider');
    expect(contributions[0].source).toMatchObject({
      id: 'nsidc',
      ...NSIDC_PUBLISHER,
      provider: 'National Snow and Ice Data Center',
      license: 'Public domain',
      sourceUrl: 'https://nsidc.org/data/g02135',
      categories: ['glacier-melting'],
      lastUpdatedBasis: 'retrieval',
    });
    expect(contributions[0].source).toHaveProperty('origins', [
      { ...NSIDC_ORIGIN, categories: ['glacier-melting'] },
    ]);
  });

  it('should carry the Sea Ice Index v4 citation with its DOI', () => {
    expect(NSIDC_ORIGIN.title).toBe('Sea Ice Index, Version 4 (G02135)');
    expect(NSIDC_ORIGIN.citation).toContain('Fetterer, F.');
    expect(NSIDC_ORIGIN.citation).toContain('https://doi.org/10.7265/a98x-0f50');
  });

  it('should move the timestamp only forward with each retrieval', () => {
    const status = new NsidcStatus();
    status.registerCategory('glacier-melting');

    status.recordRetrieval('2999-01-02T00:00:00.000Z');
    status.recordRetrieval('2999-01-01T00:00:00.000Z');

    expect(status.getDataSources()[0].source).toMatchObject({
      lastUpdated: '2999-01-02T00:00:00.000Z',
      lastUpdatedBasis: 'retrieval',
    });
  });
});
