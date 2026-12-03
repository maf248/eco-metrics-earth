import { readFileSync } from 'fs';
import { join } from 'path';

import { Test } from '@nestjs/testing';

import { ProviderDataError, ProviderError } from '../../../src/common/errors/provider-error';
import { OUTBOUND_FETCH } from '../../../src/common/http/outbound-http-client.service';
import { WGMS_PUBLISHER } from '../../../src/common/publishers/publishers';
import { AppConfigService } from '../../../src/config/app-config.service';
import { WgmsClient } from '../../../src/modules/providers/wgms/wgms-client.service';
import { WgmsStatus } from '../../../src/modules/providers/wgms/wgms-status';
import { WGMS_ORIGIN } from '../../../src/modules/providers/wgms/wgms.constants';
import { WgmsModule } from '../../../src/modules/providers/wgms/wgms.module';
import { parseWgmsCsv } from '../../../src/modules/providers/wgms/wgms.parser';

const FIXTURE = readFileSync(join(__dirname, '../../glacier-melting/fixtures/mb_ref.csv'), 'utf-8');

const HEADER = 'Year,MB_REF_count,REF_regionAVG,REF_regionAVG_cum-rel-1970';

/** Two years around the reference year and one after it, consistent with each other. */
const ROWS = ['1969,30,100,300', '1970,35,-287,0', '1971,36,-100,-100', '1972,36,50,-50'];

function csv(rows: string[] = ROWS, header = HEADER): string {
  return [header, ...rows].join('\n');
}

describe('parseWgmsCsv', () => {
  it('should parse the 76 years of the fixture as integers', () => {
    const rows = parseWgmsCsv(FIXTURE);

    expect(rows).toHaveLength(76);
    expect(rows[0]).toEqual({ year: 1950, count: 5, annual: -1141, cumulative: 5384 });
    expect(rows.at(-1)).toEqual({ year: 2025, count: 59, annual: -1091, cumulative: -28109 });
    expect(rows.find(({ year }) => year === 1970)?.cumulative).toBe(0);
  });

  it('should tolerate CRLF line endings and a trailing blank line', () => {
    const body = `${csv().replace(/\n/g, '\r\n')}\r\n\r\n`;

    expect(parseWgmsCsv(body)).toHaveLength(4);
  });

  it.each([
    ['a changed header', csv(ROWS, 'Year,MB_REF_count,REF_regionAVG,other')],
    ['an empty body', ''],
    ['no data rows', csv([])],
    ['a row with the wrong column count', csv(['1969,30,100,300', '1970,35,-287'])],
    ['a cell that is not an integer', csv(['1969,30,10.5,300', '1970,35,-287,0'])],
    ['a blank cell', csv(['1969,30,,300', '1970,35,-287,0'])],
    ['a gap in the years', csv(['1969,30,100,300', '1971,36,-100,-100'])],
    ['a repeated year', csv(['1969,30,100,300', '1969,30,100,300', '1970,35,-287,0'])],
    ['years in descending order', csv(['1970,35,-287,0', '1969,30,100,300'])],
    ['a file that starts after 1970', csv(['1971,36,-100,-100', '1972,36,50,-50'])],
    ['a 1970 cumulative value that is not 0', csv(['1969,30,100,300', '1970,35,-287,5'])],
    ['a cumulative value that does not add up', csv([...ROWS.slice(0, 2), '1971,36,-100,-50'])],
    ['a glacier count of 0', csv(['1969,0,100,300', '1970,35,-287,0'])],
    ['a negative glacier count', csv(['1969,-4,100,300', '1970,35,-287,0'])],
  ])('should throw ProviderDataError for %s', (_, body) => {
    expect(() => parseWgmsCsv(body)).toThrow(ProviderDataError);
  });

  it('should accept a cumulative value within 2 mm of the sum, as the real file has', () => {
    expect(() => parseWgmsCsv(csv([...ROWS.slice(0, 2), '1971,36,-100,-102']))).not.toThrow();
    expect(() => parseWgmsCsv(csv([...ROWS.slice(0, 2), '1971,36,-100,-103']))).toThrow(
      ProviderDataError,
    );
  });

  it('should name the year whose cumulative value does not add up', () => {
    expect(() => parseWgmsCsv(csv([...ROWS.slice(0, 2), '1971,36,-100,-50']))).toThrow(/1971/);
  });
});

describe('WgmsClient', () => {
  async function build(fetchStub: jest.Mock): Promise<WgmsClient> {
    const moduleRef = await Test.createTestingModule({ imports: [WgmsModule] })
      .overrideProvider(OUTBOUND_FETCH)
      .useValue(fetchStub)
      .overrideProvider(AppConfigService)
      .useValue({
        wgmsBaseUrl: 'https://wgms.ch/data/faq',
        wgmsCacheTtlSeconds: 3600,
        owidHttpTimeoutMs: 10000,
      } as AppConfigService)
      .compile();

    return moduleRef.get(WgmsClient);
  }

  const serving = (body: string): jest.Mock =>
    jest.fn().mockImplementation(() => Promise.resolve(new Response(body, { status: 200 })));

  it('should request the bare file URL, without any query string', async () => {
    const fetchStub = serving(FIXTURE);
    const client = await build(fetchStub);

    await client.getReferenceGlaciers();

    expect(fetchStub.mock.calls[0][0]).toBe('https://wgms.ch/data/faq/mb_ref.csv');
  });

  it('should return one row per year', async () => {
    const client = await build(serving(FIXTURE));

    const { rows } = await client.getReferenceGlaciers();

    expect(rows).toHaveLength(76);
    expect(rows[0].year).toBe(1950);
    expect(rows.at(-1)?.year).toBe(2025);
  });

  it('should call the transport once within the TTL and return copies', async () => {
    const fetchStub = serving(FIXTURE);
    const client = await build(fetchStub);

    const first = await client.getReferenceGlaciers();
    first.rows.pop();
    first.rows[0].annual = 0;
    const second = await client.getReferenceGlaciers();

    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(second.rows).toHaveLength(76);
    expect(second.rows[0].annual).toBe(-1141);
  });

  it('should keep the retrieval time of the download behind the cached entry', async () => {
    const client = await build(serving(FIXTURE));

    const first = await client.getReferenceGlaciers();
    const second = await client.getReferenceGlaciers();

    expect(new Date(first.retrievedAt).toISOString()).toBe(first.retrievedAt);
    expect(second.retrievedAt).toBe(first.retrievedAt);
  });

  it('should throw a ProviderDataError when the file changed', async () => {
    const client = await build(serving(csv(ROWS, 'Year,count')));

    await expect(client.getReferenceGlaciers()).rejects.toBeInstanceOf(ProviderDataError);
  });

  it('should throw a ProviderError when the transport answers 503 every time', async () => {
    const fetchStub = jest
      .fn()
      .mockImplementation(() => Promise.resolve(new Response('down', { status: 503 })));
    const client = await build(fetchStub);

    await expect(client.getReferenceGlaciers()).rejects.toBeInstanceOf(ProviderError);
  }, 15_000);
});

describe('WgmsStatus', () => {
  it('should contribute nothing before a category registers', () => {
    expect(new WgmsStatus().getDataSources()).toEqual([]);
  });

  it('should declare one provider entry with the retrieval basis and its origin', () => {
    const status = new WgmsStatus();
    status.registerCategory('glacier-melting');

    const contributions = status.getDataSources();

    expect(contributions).toHaveLength(1);
    expect(contributions[0].kind).toBe('provider');
    expect(contributions[0].source).toMatchObject({
      id: 'wgms',
      ...WGMS_PUBLISHER,
      provider: 'World Glacier Monitoring Service',
      license: 'Open access with citation, CC BY 4.0 per the WGMS data policy',
      sourceUrl: 'https://wgms.ch/',
      categories: ['glacier-melting'],
      lastUpdatedBasis: 'retrieval',
    });
    expect(contributions[0].source).toHaveProperty('origins', [
      { ...WGMS_ORIGIN, categories: ['glacier-melting'] },
    ]);
  });

  it('should cite the database version and link the data policy', () => {
    expect(WGMS_ORIGIN.citation).toContain('doi:10.5904/wgms-fog-2026-02-10');
    expect(WGMS_ORIGIN.license).toEqual({
      name: 'Open access with citation, CC BY 4.0 per the WGMS data policy',
      url: 'https://wgms.ch/data_policy/',
    });
    expect(WGMS_ORIGIN.notice).toContain('WGMS');
  });

  it('should move the timestamp only forward with each retrieval', () => {
    const status = new WgmsStatus();
    status.registerCategory('glacier-melting');

    status.recordRetrieval('2999-01-02T00:00:00.000Z');
    status.recordRetrieval('2999-01-01T00:00:00.000Z');

    expect(status.getDataSources()[0].source).toMatchObject({
      lastUpdated: '2999-01-02T00:00:00.000Z',
      lastUpdatedBasis: 'retrieval',
    });
  });
});
