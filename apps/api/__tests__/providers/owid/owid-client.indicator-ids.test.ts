import { Test } from '@nestjs/testing';

import { OUTBOUND_FETCH } from '../../../src/common/http/outbound-http-client.service';
import { AppConfigService } from '../../../src/config/app-config.service';
import { OwidClient } from '../../../src/modules/providers/owid/owid-client.service';
import {
  OwidInvalidParameterError,
  OwidParseError,
} from '../../../src/modules/providers/owid/owid-errors';
import { OwidModule } from '../../../src/modules/providers/owid/owid.module';

const SLUG = 'annual-area-burnt-by-wildfires';

async function buildClient(fetchStub: jest.Mock): Promise<OwidClient> {
  const moduleRef = await Test.createTestingModule({ imports: [OwidModule] })
    .overrideProvider(OUTBOUND_FETCH)
    .useValue(fetchStub)
    .overrideProvider(AppConfigService)
    .useValue({
      owidGrapherBaseUrl: 'https://ourworldindata.org/grapher',
      owidApiBaseUrl: 'https://api.ourworldindata.org/v1',
      owidHttpTimeoutMs: 10000,
      owidCacheTtlSeconds: 60,
    } as AppConfigService)
    .compile();
  return moduleRef.get(OwidClient);
}

const answering = (body: string): jest.Mock =>
  jest.fn(() => Promise.resolve(new Response(body, { status: 200 })));

describe('OwidClient.getGrapherIndicatorIds', () => {
  it('should return the indicator id of every column by short name', async () => {
    const fetchStub = answering(
      JSON.stringify({
        chart: { title: 'x' },
        columns: { area_ha: { owidVariableId: 1366795 }, other: { owidVariableId: 7 } },
      }),
    );
    const client = await buildClient(fetchStub);

    await expect(client.getGrapherIndicatorIds(SLUG)).resolves.toEqual({
      area_ha: 1366795,
      other: 7,
    });
    expect(fetchStub).toHaveBeenCalledWith(
      `https://ourworldindata.org/grapher/${SLUG}.metadata.json?v=1&useColumnShortNames=true`,
      expect.anything(),
    );
  });

  it('should cache by chart and return a copy the caller can change', async () => {
    const fetchStub = answering(JSON.stringify({ columns: { a: { owidVariableId: 1 } } }));
    const client = await buildClient(fetchStub);

    const first = await client.getGrapherIndicatorIds(SLUG);
    first.a = 99;

    await expect(client.getGrapherIndicatorIds(SLUG)).resolves.toEqual({ a: 1 });
    expect(fetchStub).toHaveBeenCalledTimes(1);
    await client.getGrapherIndicatorIds('another-chart');
    expect(fetchStub).toHaveBeenCalledTimes(2);
  });

  it('should return the new id once the cache expires after the provider republishes', async () => {
    let id = 1;
    const fetchStub = jest.fn(() =>
      Promise.resolve(new Response(JSON.stringify({ columns: { a: { owidVariableId: id } } }))),
    );
    const client = await buildClient(fetchStub);
    const start = Date.now();
    const now = jest.spyOn(Date, 'now').mockReturnValue(start);

    try {
      await expect(client.getGrapherIndicatorIds(SLUG)).resolves.toEqual({ a: 1 });
      id = 2;
      now.mockReturnValue(start + 61_000);
      await expect(client.getGrapherIndicatorIds(SLUG)).resolves.toEqual({ a: 2 });
    } finally {
      now.mockRestore();
    }
  });

  it('should reject an invalid slug before fetching', async () => {
    const fetchStub = jest.fn();
    const client = await buildClient(fetchStub);

    await expect(client.getGrapherIndicatorIds('../secret')).rejects.toBeInstanceOf(
      OwidInvalidParameterError,
    );
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it.each([
    ['a body that is not JSON', '<html></html>'],
    ['a missing columns object', '{}'],
    ['an empty columns object', '{"columns":{}}'],
    ['a column without an id', '{"columns":{"a":{}}}'],
    ['a column with an invalid id', '{"columns":{"a":{"owidVariableId":0}}}'],
  ])('should throw OwidParseError naming the chart for %s', async (_, body) => {
    const client = await buildClient(answering(body));

    const promise = client.getGrapherIndicatorIds(SLUG);

    await expect(promise).rejects.toBeInstanceOf(OwidParseError);
    await expect(promise).rejects.toThrow(`OWID chart "${SLUG}"`);
  });
});
