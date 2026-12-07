import { readFileSync } from 'fs';
import { join } from 'path';

import { Test } from '@nestjs/testing';
import { zipSync } from 'fflate';

import { WORLD_ENTITY_CODE } from '@eco-metrics/shared';

import { ProviderDataError, ProviderError } from '../../../src/common/errors/provider-error';
import { OUTBOUND_FETCH } from '../../../src/common/http/outbound-http-client.service';
import { FAOSTAT_PUBLISHER } from '../../../src/common/publishers/publishers';
import { AppConfigService } from '../../../src/config/app-config.service';
import {
  FAOSTAT_ZIP_LIMITS,
  FaostatClient,
} from '../../../src/modules/providers/faostat/faostat-client.service';
import { FaostatStatus } from '../../../src/modules/providers/faostat/faostat-status';
import { readFaostatZip } from '../../../src/modules/providers/faostat/faostat-zip';
import {
  FAOSTAT_AREA_CODES_FILE,
  FAOSTAT_DATA_FILE,
  FAOSTAT_HEADER,
  FAOSTAT_ORIGIN,
} from '../../../src/modules/providers/faostat/faostat.constants';
import { FaostatModule } from '../../../src/modules/providers/faostat/faostat.module';

const ZIP = new Uint8Array(
  readFileSync(join(__dirname, 'fixtures', 'Inputs_LandUse_E_All_Data_(Normalized).zip')),
);
const LAST_MODIFIED = 'Fri, 02 Oct 2026 08:15:20 GMT';
/** The trimmed fixture has fewer than the 100 countries the real file must have. */
const FIXTURE_LIMITS = { minCountries: 5 };

function zipOf(files: Record<string, string>): Uint8Array {
  return zipSync(
    Object.fromEntries(
      Object.entries(files).map(([name, text]) => [name, new TextEncoder().encode(text)]),
    ),
  );
}

const HEADER = FAOSTAT_HEADER;
const AREA_CODES = "Area Code,M49 Code,Area\n5000,'001,World\n";

function zipResponse(body: Uint8Array = ZIP, headers: Record<string, string> = {}): Response {
  return new Response(body, {
    status: 200,
    headers: { 'last-modified': LAST_MODIFIED, ...headers },
  });
}

describe('readFaostatZip', () => {
  it('should read the trimmed real zip: only the three items of the area element', () => {
    const { entities } = readFaostatZip(ZIP, FIXTURE_LIMITS);

    const codes = entities.map(({ code }) => code).sort();
    expect(codes).toEqual([
      'AFG',
      'BRA',
      'CHN',
      'COK',
      'IDN',
      'IND',
      'NGA',
      'NIC',
      'OWID_WRL',
      'RUS',
      'SPM',
      'USA',
    ]);
  });

  it('should hold the real World values of 2025 in thousand hectares', () => {
    const world = readFaostatZip(ZIP, FIXTURE_LIMITS).entities.find(
      ({ code }) => code === WORLD_ENTITY_CODE,
    );

    expect(world?.planted[2025]).toBe(314351.61);
    expect(world?.natural[2025]).toBe(3823887.92);
    expect(world?.planted[1990]).toBe(191684.03);
  });

  it('should drop China, mainland, former states and aggregates', () => {
    const codes = readFaostatZip(ZIP, FIXTURE_LIMITS).entities.map(({ code }) => code);

    expect(codes.filter((code) => code === 'CHN')).toHaveLength(1);
    expect(codes).not.toContain('SDN');
    expect(codes).toHaveLength(12);
  });

  it('should leave out the years a country has no value for', () => {
    const nicaragua = readFaostatZip(ZIP, FIXTURE_LIMITS).entities.find(
      ({ code }) => code === 'NIC',
    );

    expect(nicaragua?.planted[2022]).toEqual(expect.any(Number));
    expect(nicaragua?.planted[2023]).toBeUndefined();
  });

  it('should fail with the real threshold: the fixture has fewer than 100 countries', () => {
    expect(() => readFaostatZip(ZIP)).toThrow(/fewer than 100/);
  });

  it('should throw when the normalized CSV is missing', () => {
    const zip = zipOf({ [FAOSTAT_AREA_CODES_FILE]: AREA_CODES });

    expect(() => readFaostatZip(zip)).toThrow(ProviderDataError);
    expect(() => readFaostatZip(zip)).toThrow(FAOSTAT_DATA_FILE);
  });

  it('should throw when the area codes file is missing', () => {
    const zip = zipOf({ [FAOSTAT_DATA_FILE]: HEADER });

    expect(() => readFaostatZip(zip)).toThrow(FAOSTAT_AREA_CODES_FILE);
  });

  it('should throw when the area codes file changed layout', () => {
    const zip = zipOf({ [FAOSTAT_DATA_FILE]: HEADER, [FAOSTAT_AREA_CODES_FILE]: 'Code,Name\n1,x' });

    expect(() => readFaostatZip(zip)).toThrow(/area codes header/);
  });

  it('should throw when the CSV inflates past the limit', () => {
    expect(() => readFaostatZip(ZIP, { ...FIXTURE_LIMITS, maxInflatedBytes: 100_000 })).toThrow(
      /inflates past the limit/,
    );
  });

  it('should throw a ProviderDataError for bytes that are not a zip', () => {
    expect(() => readFaostatZip(new TextEncoder().encode('not a zip at all, just text'))).toThrow(
      ProviderDataError,
    );
  });

  it('should throw when the CSV header changed', () => {
    const zip = zipOf({
      [FAOSTAT_DATA_FILE]: 'Area Code,Area\n',
      [FAOSTAT_AREA_CODES_FILE]: AREA_CODES,
    });

    expect(() => readFaostatZip(zip)).toThrow(/header/);
  });

  it('should throw when the CSV has a header but no rows', () => {
    const zip = zipOf({
      [FAOSTAT_DATA_FILE]: HEADER,
      [FAOSTAT_AREA_CODES_FILE]: AREA_CODES,
    });

    expect(() => readFaostatZip(zip)).toThrow(/no World/);
  });
});

describe('FaostatClient', () => {
  async function build(fetchStub: jest.Mock) {
    const moduleRef = await Test.createTestingModule({ imports: [FaostatModule] })
      .overrideProvider(OUTBOUND_FETCH)
      .useValue(fetchStub)
      .overrideProvider(FAOSTAT_ZIP_LIMITS)
      .useValue(FIXTURE_LIMITS)
      .overrideProvider(AppConfigService)
      .useValue({
        faostatBulkBaseUrl: 'https://bulks.example.org/production',
        faostatCacheTtlSeconds: 3600,
        owidHttpTimeoutMs: 10000,
      } as AppConfigService)
      .compile();

    return moduleRef.get(FaostatClient);
  }

  const serving = (): jest.Mock =>
    jest.fn().mockImplementation(() => Promise.resolve(zipResponse()));

  it('should request the zip URL with no query string', async () => {
    const fetchStub = serving();
    const client = await build(fetchStub);

    await client.getLandUse();

    expect(fetchStub.mock.calls[0][0]).toBe(
      'https://bulks.example.org/production/Inputs_LandUse_E_All_Data_(Normalized).zip',
    );
  });

  it('should return the rows and the Last-Modified date as an ISO time', async () => {
    const client = await build(serving());

    const file = await client.getLandUse();

    expect(file.rows.entities).toHaveLength(12);
    expect(file.lastModified).toBe('2026-10-02T08:15:20.000Z');
    expect(new Date(file.retrievedAt).toISOString()).toBe(file.retrievedAt);
  });

  it('should leave lastModified out when the server sends no header or a bad one', async () => {
    for (const response of [
      new Response(ZIP, { status: 200 }),
      zipResponse(ZIP, { 'last-modified': 'yesterday' }),
    ]) {
      const client = await build(jest.fn().mockResolvedValue(response));

      expect((await client.getLandUse()).lastModified).toBeUndefined();
    }
  });

  it('should call the transport once within the TTL and return copies', async () => {
    const fetchStub = serving();
    const client = await build(fetchStub);

    const first = await client.getLandUse();
    first.rows.entities.pop();
    first.rows.entities[0].planted[1990] = 0;
    const second = await client.getLandUse();

    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(second.rows.entities).toHaveLength(12);
    expect(second.rows.entities[0].planted[1990]).not.toBe(0);
    expect(second.retrievedAt).toBe(first.retrievedAt);
  });

  it('should throw a ProviderDataError for a download larger than 10 MB', async () => {
    const client = await build(
      jest.fn().mockResolvedValue(zipResponse(ZIP, { 'content-length': String(11 * 1024 * 1024) })),
    );

    await expect(client.getLandUse()).rejects.toBeInstanceOf(ProviderDataError);
  });

  it('should throw a ProviderDataError when the zip is unusable', async () => {
    const client = await build(
      jest.fn().mockResolvedValue(zipResponse(zipOf({ 'other.txt': 'x' }))),
    );

    await expect(client.getLandUse()).rejects.toBeInstanceOf(ProviderDataError);
  });

  it('should throw a ProviderError when the transport answers 503 every time', async () => {
    const fetchStub = jest
      .fn()
      .mockImplementation(() => Promise.resolve(new Response('down', { status: 503 })));
    const client = await build(fetchStub);

    await expect(client.getLandUse()).rejects.toBeInstanceOf(ProviderError);
  }, 15_000);
});

describe('FaostatStatus', () => {
  it('should be empty until a category registers', () => {
    expect(new FaostatStatus().getDataSources()).toEqual([]);
  });

  it('should declare the provider with its publisher, categories and origin', () => {
    const status = new FaostatStatus();
    status.registerCategory('reforestation');

    const [contribution] = status.getDataSources();

    expect(contribution.kind).toBe('provider');
    expect(contribution.source).toMatchObject({
      id: 'faostat',
      ...FAOSTAT_PUBLISHER,
      categories: ['reforestation'],
      lastUpdatedBasis: 'retrieval',
    });
    const origins = (contribution.source as { origins: unknown[] }).origins;
    expect(origins).toEqual([{ ...FAOSTAT_ORIGIN, categories: ['reforestation'] }]);
  });

  it('should carry the license URL and the no-endorsement disclaimer', () => {
    expect(FAOSTAT_ORIGIN.license).toEqual({
      name: 'CC BY 4.0',
      url: 'https://www.fao.org/contact-us/terms/db-terms-of-use/en',
    });
    expect(FAOSTAT_ORIGIN.disclaimer).toContain(
      'not participated in, sponsored, approved or endorsed',
    );
    expect(FAOSTAT_ORIGIN.notice).toContain('Licence: CC-BY-4.0.');
  });

  it('should prefer the provider date and keep the latest of two', () => {
    const status = new FaostatStatus();
    status.registerCategory('reforestation');

    status.recordFile({ retrievedAt: '2026-12-06T10:00:00.000Z' });
    status.recordFile({
      lastModified: '2026-10-02T08:15:20.000Z',
      retrievedAt: '2026-12-01T00:00:00.000Z',
    });
    status.recordFile({
      lastModified: '2026-09-01T00:00:00.000Z',
      retrievedAt: '2026-12-02T00:00:00.000Z',
    });
    status.recordFile({ retrievedAt: '2027-01-01T00:00:00.000Z' });

    expect(status.getDataSources()[0].source).toMatchObject({
      lastUpdated: '2026-10-02T08:15:20.000Z',
      lastUpdatedBasis: 'provider',
    });
  });

  it('should use the retrieval time when no provider date was recorded', () => {
    const status = new FaostatStatus();
    status.registerCategory('reforestation');
    status.recordFile({ retrievedAt: '2026-12-06T10:00:00.000Z' });
    status.recordFile({ retrievedAt: '2026-12-05T10:00:00.000Z' });

    expect(status.getDataSources()[0].source).toMatchObject({
      lastUpdated: '2026-12-06T10:00:00.000Z',
      lastUpdatedBasis: 'retrieval',
    });
  });
});
