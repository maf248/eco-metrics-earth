import { readFileSync } from 'fs';
import { join } from 'path';

import { Test } from '@nestjs/testing';

import { OUTBOUND_FETCH } from '../../../src/common/http/outbound-http-client.service';
import { AppConfigService } from '../../../src/config/app-config.service';
import { OwidClient } from '../../../src/modules/providers/owid/owid-client.service';
import {
  OwidInvalidParameterError,
  OwidParseError,
} from '../../../src/modules/providers/owid/owid-errors';
import { OwidModule } from '../../../src/modules/providers/owid/owid.module';

const LPI_FIXTURE = readFileSync(
  join(__dirname, '../../endangered-species/fixtures/living-planet-index.csv'),
  'utf-8',
);
const COLUMNS = ['lpi_final', 'ci_high', 'ci_low'];

function serving(body: string): jest.Mock {
  return jest.fn().mockImplementation(() => Promise.resolve(new Response(body, { status: 200 })));
}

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

describe('OwidClient.getGrapherNamedSeries', () => {
  it('should return entities without an OWID code in the requested order', async () => {
    const client = await buildClient(serving(LPI_FIXTURE));

    const series = await client.getGrapherNamedSeries('global-living-planet-index', {
      entities: ['World', 'Asia and Pacific', 'Africa'],
      columns: COLUMNS,
    });

    expect(series.map(({ entityName }) => entityName)).toEqual([
      'World',
      'Asia and Pacific',
      'Africa',
    ]);
    const asia = series[1];
    expect(asia.years[0]).toBe(1970);
    expect(asia.years.at(-1)).toBe(2022);
    expect(asia.values.lpi_final).toHaveLength(asia.years.length);
    expect(asia.values.lpi_final[0]).toBe(1);
  });

  it('should read the World values of the captured chart', async () => {
    const client = await buildClient(serving(LPI_FIXTURE));

    const [world] = await client.getGrapherNamedSeries('global-living-planet-index', {
      entities: ['World'],
      columns: COLUMNS,
    });

    expect(world.values.lpi_final.at(-1)).toBeCloseTo(0.268, 2);
    expect(world.values.ci_low[0]).toBe(1);
  });

  it('should request the filtered CSV with the entity names joined by a tilde', async () => {
    const fetchStub = serving(LPI_FIXTURE);
    const client = await buildClient(fetchStub);

    await client.getGrapherNamedSeries('global-living-planet-index', {
      tab: 'chart',
      entities: ['World', 'Asia and Pacific'],
      columns: COLUMNS,
    });

    const url = new URL(fetchStub.mock.calls[0][0] as string);
    expect(url.origin + url.pathname).toBe(
      'https://ourworldindata.org/grapher/global-living-planet-index.csv',
    );
    expect(url.searchParams.get('country')).toBe('World~Asia and Pacific');
    expect(url.searchParams.get('csvType')).toBe('filtered');
    expect(url.searchParams.get('useColumnShortNames')).toBe('true');
    expect(url.searchParams.get('tab')).toBe('chart');
  });

  it('should return null for an empty cell', async () => {
    const csv = 'entity,code,year,a,b\nWorld,OWID_WRL,2000,1,\nWorld,OWID_WRL,2001,2,3\n';
    const client = await buildClient(serving(csv));

    const [world] = await client.getGrapherNamedSeries('chart', {
      entities: ['World'],
      columns: ['a', 'b'],
    });

    expect(world.values).toEqual({ a: [1, 2], b: [null, 3] });
  });

  it('should sort rows that arrive out of order', async () => {
    const csv = 'entity,code,year,a\nWorld,,2001,2\nWorld,,2000,1\n';
    const client = await buildClient(serving(csv));

    const [world] = await client.getGrapherNamedSeries('chart', {
      entities: ['World'],
      columns: ['a'],
    });

    expect(world.years).toEqual([2000, 2001]);
    expect(world.values.a).toEqual([1, 2]);
  });

  it('should ignore entities that were not requested', async () => {
    const csv = 'entity,code,year,a\nWorld,OWID_WRL,2000,1\nFreshwater,,2000,5\n';
    const client = await buildClient(serving(csv));

    const series = await client.getGrapherNamedSeries('chart', {
      entities: ['World'],
      columns: ['a'],
    });

    expect(series.map(({ entityName }) => entityName)).toEqual(['World']);
  });

  it.each([
    ['a name with a tilde', ['World~Africa']],
    ['an empty name', ['']],
    ['a name with a trailing space', ['World ']],
    ['a name with a slash', ['World/Africa']],
    ['a duplicate', ['World', 'World']],
    ['an empty list', []],
  ])('should throw before any request for %s', async (_label, entities) => {
    const fetchStub = serving(LPI_FIXTURE);
    const client = await buildClient(fetchStub);

    await expect(
      client.getGrapherNamedSeries('global-living-planet-index', { entities, columns: COLUMNS }),
    ).rejects.toBeInstanceOf(OwidInvalidParameterError);
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it('should throw before any request for an empty column list or a bad slug or tab', async () => {
    const fetchStub = serving(LPI_FIXTURE);
    const client = await buildClient(fetchStub);

    await expect(
      client.getGrapherNamedSeries('chart', { entities: ['World'], columns: [] }),
    ).rejects.toBeInstanceOf(OwidInvalidParameterError);
    await expect(
      client.getGrapherNamedSeries('Bad Slug', { entities: ['World'], columns: ['a'] }),
    ).rejects.toBeInstanceOf(OwidInvalidParameterError);
    await expect(
      client.getGrapherNamedSeries('chart', {
        entities: ['World'],
        columns: ['a'],
        tab: 'bogus' as 'chart',
      }),
    ).rejects.toBeInstanceOf(OwidInvalidParameterError);
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it('should accept apostrophes, hyphens and periods in a name', async () => {
    const csv = "entity,code,year,a\nCôte d'Ivoire,CIV,2000,1\nSt. Kitts-Nevis,KNA,2000,2\n";
    const client = await buildClient(serving(csv));

    const series = await client.getGrapherNamedSeries('chart', {
      entities: ["Côte d'Ivoire", 'St. Kitts-Nevis'],
      columns: ['a'],
    });

    expect(series).toHaveLength(2);
  });

  it('should throw OwidParseError for an entity missing from the response', async () => {
    const client = await buildClient(serving(LPI_FIXTURE));

    await expect(
      client.getGrapherNamedSeries('global-living-planet-index', {
        entities: ['World', 'Oceania'],
        columns: COLUMNS,
      }),
    ).rejects.toBeInstanceOf(OwidParseError);
  });

  it('should throw OwidInvalidParameterError listing the columns for a missing column', async () => {
    const client = await buildClient(serving(LPI_FIXTURE));

    const attempt = client.getGrapherNamedSeries('global-living-planet-index', {
      entities: ['World'],
      columns: ['nope'],
    });

    await expect(attempt).rejects.toBeInstanceOf(OwidInvalidParameterError);
    await expect(attempt).rejects.toThrow(/lpi_final.*ci_high.*ci_low/);
  });

  it('should throw OwidParseError for a header that is not entity, code, year', async () => {
    const client = await buildClient(serving('entity,day,a\nWorld,2000-01-01,1\n'));

    await expect(
      client.getGrapherNamedSeries('chart', { entities: ['World'], columns: ['a'] }),
    ).rejects.toBeInstanceOf(OwidParseError);
  });

  it('should throw OwidParseError for an empty body, a ragged row or a bad year', async () => {
    for (const body of [
      '',
      'entity,code,year,a\nWorld,,2000\n',
      'entity,code,year,a\nWorld,,x,1\n',
    ]) {
      const client = await buildClient(serving(body));

      await expect(
        client.getGrapherNamedSeries('chart', { entities: ['World'], columns: ['a'] }),
      ).rejects.toBeInstanceOf(OwidParseError);
    }
  });

  it('should cache one download and return copies', async () => {
    const fetchStub = serving(LPI_FIXTURE);
    const client = await buildClient(fetchStub);
    const options = { entities: ['World'], columns: COLUMNS };

    const first = await client.getGrapherNamedSeries('global-living-planet-index', options);
    first[0].values.lpi_final[0] = 999;
    const second = await client.getGrapherNamedSeries('global-living-planet-index', options);

    expect(fetchStub).toHaveBeenCalledTimes(1);
    expect(second[0].values.lpi_final[0]).toBe(1);
  });

  it('should not share a cache entry with getGrapherSeries', async () => {
    const fetchStub = serving(LPI_FIXTURE);
    const client = await buildClient(fetchStub);

    await client.getGrapherSeries('global-living-planet-index', {
      country: ['OWID_WRL'],
      column: 'lpi_final',
    });
    await client.getGrapherNamedSeries('global-living-planet-index', {
      entities: ['World'],
      columns: COLUMNS,
    });

    expect(fetchStub).toHaveBeenCalledTimes(2);
  });

  it('should leave getGrapherSeries skipping the entities without a code', async () => {
    const client = await buildClient(serving(LPI_FIXTURE));

    const series = await client.getGrapherSeries('global-living-planet-index', {
      column: 'lpi_final',
    });

    expect(series.map(({ entityName }) => entityName)).not.toContain('Asia and Pacific');
    expect(series.map(({ entityName }) => entityName)).toContain('World');
  });
});
