import { Test } from '@nestjs/testing';

import { ProviderDataError, ProviderError } from '../../../src/common/errors/provider-error';
import { OUTBOUND_FETCH } from '../../../src/common/http/outbound-http-client.service';
import { GBIF_PUBLISHER } from '../../../src/common/publishers/publishers';
import { AppConfigService } from '../../../src/config/app-config.service';
import { GbifClient } from '../../../src/modules/providers/gbif/gbif-client.service';
import { GbifStatus } from '../../../src/modules/providers/gbif/gbif-status';
import {
  GBIF_DATASET_KEY,
  GBIF_GROUPS,
  IUCN_RED_LIST_ORIGIN,
} from '../../../src/modules/providers/gbif/gbif.constants';
import { GbifModule } from '../../../src/modules/providers/gbif/gbif.module';
import {
  assertGroupsConsistent,
  parseGbifDataset,
  parseGbifThreatCounts,
} from '../../../src/modules/providers/gbif/gbif.parser';
import { jsonFixture, okRoutes } from '../../endangered-species/helpers';

const BASE = 'https://api.gbif.org/v1';

function routing(route: (url: string) => Response = okRoutes): jest.Mock {
  return jest.fn((input: string | URL) => Promise.resolve(route(String(input))));
}

async function buildClient(fetchStub: jest.Mock): Promise<GbifClient> {
  const moduleRef = await Test.createTestingModule({ imports: [GbifModule] })
    .overrideProvider(OUTBOUND_FETCH)
    .useValue(fetchStub)
    .overrideProvider(AppConfigService)
    .useValue({
      gbifBaseUrl: BASE,
      gbifCacheTtlSeconds: 3600,
      owidHttpTimeoutMs: 10000,
    } as AppConfigService)
    .compile();

  return moduleRef.get(GbifClient);
}

function threat(count: number, counts: Record<string, number>): unknown {
  return {
    count,
    facets: [
      { field: 'THREAT', counts: Object.entries(counts).map(([name, n]) => ({ name, count: n })) },
    ],
  };
}

describe('parseGbifDataset', () => {
  const dataset = jsonFixture<Record<string, unknown>>('gbif/dataset.json');

  it('should read the title, DOI, release date and modification time', () => {
    expect(parseGbifDataset(dataset)).toEqual({
      title: 'The IUCN Red List of Threatened Species',
      doi: '10.15468/0qnb58',
      publishedAt: '2026-07-28',
      modified: '2026-07-30T02:30:35.334Z',
    });
  });

  it('should refuse a license other than CC BY 4.0', () => {
    const changed = {
      ...dataset,
      license: 'http://creativecommons.org/licenses/by-nc/4.0/legalcode',
    };

    expect(() => parseGbifDataset(changed)).toThrow(ProviderDataError);
    expect(() => parseGbifDataset(changed)).toThrow(/license/);
  });

  it.each([
    ['not an object', 'text'],
    ['an array', []],
    ['a record without a title', { ...dataset, title: undefined }],
    ['a record without a DOI', { ...dataset, doi: '' }],
    ['a release date that is not a date', { ...dataset, pubDate: 'soon' }],
    ['a modification time that is not a date', { ...dataset, modified: 'recently' }],
  ])('should throw ProviderDataError for %s', (_label, json) => {
    expect(() => parseGbifDataset(json)).toThrow(ProviderDataError);
  });
});

describe('parseGbifThreatCounts', () => {
  it('should map the facet names to the Red List codes', () => {
    const { total, counts } = parseGbifThreatCounts(
      jsonFixture('gbif/overall.json'),
      'overall query',
    );

    expect(total).toBe(175909);
    expect(counts).toEqual({
      LC: 91517,
      NT: 10701,
      VU: 18186,
      EN: 20372,
      CR: 10947,
      EW: 83,
      EX: 951,
      DD: 23037,
    });
  });

  it('should read an absent facet entry as zero', () => {
    const { counts } = parseGbifThreatCounts(jsonFixture('gbif/fungi.json'), 'fungi');

    expect(counts.EX).toBe(0);
    expect(counts.EW).toBe(0);
    expect(counts.CR).toBe(48);
  });

  it('should accept species the checklist lists without a Red List category', () => {
    const { total, counts } = parseGbifThreatCounts(
      threat(1000, { LEAST_CONCERN: 900, VULNERABLE: 95 }),
      'query',
    );

    expect(total).toBe(1000);
    expect(counts.LC + counts.VU).toBe(995);
  });

  it('should refuse facet counts that leave over 1% of the species without a category', () => {
    const json = threat(1000, { LEAST_CONCERN: 900, VULNERABLE: 89 });

    expect(() => parseGbifThreatCounts(json, 'query')).toThrow(ProviderDataError);
    expect(() => parseGbifThreatCounts(json, 'query')).toThrow(/too few/);
  });

  it('should refuse facet counts that add up to more than count', () => {
    const json = threat(5, { LEAST_CONCERN: 4, VULNERABLE: 3 });

    expect(() => parseGbifThreatCounts(json, 'query')).toThrow(ProviderDataError);
    expect(() => parseGbifThreatCounts(json, 'query')).toThrow(/more than/);
  });

  it('should refuse a status that is not one of the eight', () => {
    const json = threat(5, { NOT_EVALUATED: 5 });

    expect(() => parseGbifThreatCounts(json, 'query')).toThrow(/unknown status "NOT_EVALUATED"/);
  });

  it('should refuse a repeated status', () => {
    const json = {
      count: 10,
      facets: [
        {
          field: 'THREAT',
          counts: [
            { name: 'EXTINCT', count: 1 },
            { name: 'EXTINCT', count: 1 },
          ],
        },
      ],
    };

    expect(() => parseGbifThreatCounts(json, 'query')).toThrow(/repeats/);
  });

  it.each([
    ['a body that is not an object', null],
    ['a response without count', { facets: [] }],
    ['a count that is not an integer', { count: 1.5, facets: [] }],
    ['a negative count', { count: -1, facets: [] }],
    ['a response without facets', { count: 1 }],
    ['a facet of another field', { count: 1, facets: [{ field: 'RANK', counts: [] }] }],
    [
      'a facet entry without a name',
      { count: 1, facets: [{ field: 'THREAT', counts: [{ count: 1 }] }] },
    ],
    [
      'a facet entry with a fractional count',
      { count: 2, facets: [{ field: 'THREAT', counts: [{ name: 'EXTINCT', count: 0.5 }] }] },
    ],
  ])('should throw ProviderDataError for %s', (_label, json) => {
    expect(() => parseGbifThreatCounts(json, 'query')).toThrow(ProviderDataError);
  });
});

describe('assertGroupsConsistent', () => {
  const counts = jsonFixture('gbif/mammals.json');
  const overall = parseGbifThreatCounts(jsonFixture('gbif/overall.json'), 'overall');
  const group = (id: string, total: number) => ({
    id,
    counts: { ...parseGbifThreatCounts(counts, id), total },
  });

  it('should accept groups that fit inside the overall count', () => {
    expect(() =>
      assertGroupsConsistent(overall, [group('a', 6054), group('b', 11185)]),
    ).not.toThrow();
  });

  it('should refuse a group with no species (a renumbered taxon key)', () => {
    expect(() => assertGroupsConsistent(overall, [group('a', 0)])).toThrow(/no species/);
  });

  it('should refuse a group larger than the overall count', () => {
    expect(() => assertGroupsConsistent(overall, [group('a', 175910)])).toThrow(/more than/);
  });

  it('should refuse groups that together exceed the overall count', () => {
    expect(() => assertGroupsConsistent(overall, [group('a', 100000), group('b', 100000)])).toThrow(
      /add up/,
    );
  });

  it('should refuse an overall response without one of the eight categories', () => {
    const withoutEw = { ...overall, counts: { ...overall.counts, EW: 0 } };

    expect(() => assertGroupsConsistent(withoutEw, [group('a', 6054)])).toThrow(
      /no species in category EW/,
    );
  });

  it('should refuse groups that exceed the overall count of one category', () => {
    const shrunk = { ...overall, counts: { ...overall.counts, EX: 95 } };

    expect(() => assertGroupsConsistent(shrunk, [group('a', 6054)])).toThrow(/category EX/);
  });
});

describe('GbifClient', () => {
  it('should read the overall and per-group counts of the captured responses', async () => {
    const client = await buildClient(routing());

    const checklist = await client.getChecklist();

    expect(checklist.dataset.doi).toBe('10.15468/0qnb58');
    expect(checklist.overall).toEqual({
      LC: 91517,
      NT: 10701,
      VU: 18186,
      EN: 20372,
      CR: 10947,
      EW: 83,
      EX: 951,
      DD: 23037,
    });
    expect(checklist.groups.map(({ id }) => id)).toEqual(GBIF_GROUPS.map(({ id }) => id));
    const [mammals, birds] = checklist.groups;
    expect(mammals.counts.CR + mammals.counts.EN + mammals.counts.VU).toBe(1372);
    expect(mammals.counts.EX).toBe(96);
    expect(birds.counts.CR + birds.counts.EN + birds.counts.VU).toBe(1256);
    expect(birds.counts.EX).toBe(164);
  });

  it('should count fishes from one request with five taxon keys', async () => {
    const fetchStub = routing();
    const client = await buildClient(fetchStub);

    const checklist = await client.getChecklist();

    const fishUrl = (fetchStub.mock.calls as [string][])
      .map(([url]) => new URL(url))
      .find((url) => url.searchParams.getAll('highertaxonKey').length === 5);
    expect(fishUrl?.searchParams.getAll('highertaxonKey')).toEqual([
      '342414438',
      '342421497',
      '342414232',
      '342414159',
      '342422531',
    ]);
    const fishes = checklist.groups.find(({ id }) => id === 'fishes');
    expect(Object.values(fishes?.counts ?? {}).reduce((sum, n) => sum + n, 0)).toBe(29371);
  });

  it('should query plants and fungi by their kingdom keys', async () => {
    const fetchStub = routing();
    const client = await buildClient(fetchStub);

    await client.getChecklist();

    const keys = (fetchStub.mock.calls as [string][]).flatMap(([url]) =>
      new URL(url).searchParams.getAll('highertaxonKey'),
    );
    expect(keys).toContain('342431004');
    expect(keys).toContain('342429468');
  });

  it('should make exactly ten requests, species rank only, with no keys beyond the dataset', async () => {
    const fetchStub = routing();
    const client = await buildClient(fetchStub);

    await client.getChecklist();

    const urls = (fetchStub.mock.calls as [string][]).map(([url]) => new URL(url));
    expect(urls).toHaveLength(10);
    expect(urls[0].pathname).toBe(`/v1/dataset/${GBIF_DATASET_KEY}`);
    for (const url of urls.slice(1)) {
      expect(url.pathname).toBe('/v1/species/search');
      expect(url.searchParams.get('datasetKey')).toBe(GBIF_DATASET_KEY);
      expect(url.searchParams.get('rank')).toBe('SPECIES');
      expect(url.searchParams.get('limit')).toBe('0');
      expect(url.searchParams.get('facet')).toBe('threat');
    }
  });

  it('should call the transport once within the TTL and return copies', async () => {
    const fetchStub = routing();
    const client = await buildClient(fetchStub);

    const first = await client.getChecklist();
    first.overall.LC = 0;
    first.groups.pop();
    const second = await client.getChecklist();

    expect(fetchStub).toHaveBeenCalledTimes(10);
    expect(second.overall.LC).toBe(91517);
    expect(second.groups).toHaveLength(8);
    expect(second.retrievedAt).toBe(first.retrievedAt);
  });

  it('should never have more than three requests in flight', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const fetchStub = jest.fn(async (input: string | URL) => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => {
        setImmediate(resolve);
      });
      inFlight -= 1;
      return okRoutes(String(input));
    });
    const client = await buildClient(fetchStub);

    await client.getChecklist();

    expect(fetchStub).toHaveBeenCalledTimes(10);
    expect(maxInFlight).toBeLessThanOrEqual(3);
    expect(maxInFlight).toBeGreaterThan(1);
  });

  it('should reject with a ProviderError and cache nothing when one group fails', async () => {
    const amphibians = '342414348';
    let failAmphibians = true;
    const fetchStub = routing((url) =>
      failAmphibians && url.includes(amphibians)
        ? new Response('gone', { status: 404 })
        : okRoutes(url),
    );
    const client = await buildClient(fetchStub);

    await expect(client.getChecklist()).rejects.toBeInstanceOf(ProviderError);

    failAmphibians = false;
    await expect(client.getChecklist()).resolves.toMatchObject({ groups: expect.any(Array) });
  });

  it('should map a body that is not JSON to a ProviderDataError', async () => {
    const client = await buildClient(
      routing((url) =>
        url.includes('/dataset/') ? new Response('<html>', { status: 200 }) : okRoutes(url),
      ),
    );

    await expect(client.getChecklist()).rejects.toBeInstanceOf(ProviderDataError);
  });

  it('should refuse a changed license without serving any figure', async () => {
    const dataset = jsonFixture<Record<string, unknown>>('gbif/dataset.json');
    const client = await buildClient(
      routing((url) =>
        url.includes('/dataset/')
          ? new Response(JSON.stringify({ ...dataset, license: 'http://example.org/nc' }), {
              status: 200,
            })
          : okRoutes(url),
      ),
    );

    await expect(client.getChecklist()).rejects.toThrow(/license/);
  });

  it('should refuse a group whose taxon key no longer matches', async () => {
    const client = await buildClient(
      routing((url) =>
        url.includes('342421406')
          ? new Response(JSON.stringify({ count: 0, facets: [{ field: 'THREAT', counts: [] }] }), {
              status: 200,
            })
          : okRoutes(url),
      ),
    );

    await expect(client.getChecklist()).rejects.toThrow(/no species/);
  });
});

describe('GbifStatus', () => {
  it('should contribute nothing before a category registers', () => {
    expect(new GbifStatus().getDataSources()).toEqual([]);
  });

  it('should declare one provider entry with the IUCN origin', () => {
    const status = new GbifStatus();
    status.registerCategory('endangered-species');

    const [contribution] = status.getDataSources();

    expect(contribution.source).toMatchObject({
      id: 'gbif',
      ...GBIF_PUBLISHER,
      license: 'CC BY 4.0',
      categories: ['endangered-species'],
      lastUpdatedBasis: 'retrieval',
    });
    expect(contribution.source).toHaveProperty('origins', [
      { ...IUCN_RED_LIST_ORIGIN, categories: ['endangered-species'] },
    ]);
  });

  it('should carry the dataset DOI and a no-endorsement disclaimer in the origin', () => {
    expect(IUCN_RED_LIST_ORIGIN.url).toBe('https://doi.org/10.15468/0qnb58');
    expect(IUCN_RED_LIST_ORIGIN.license.name).toBe('CC BY 4.0');
    expect(IUCN_RED_LIST_ORIGIN.notice).toContain('10.15468/0qnb58');
    expect(IUCN_RED_LIST_ORIGIN.disclaimer).toContain('does not endorse');
  });

  it('should use the provider basis and move the timestamp only forward', () => {
    const status = new GbifStatus();
    status.registerCategory('endangered-species');

    status.recordUpdate('2026-07-30T00:00:00.000Z');
    status.recordUpdate('2026-07-01T00:00:00.000Z');

    expect(status.getDataSources()[0].source).toMatchObject({
      lastUpdated: '2026-07-30T00:00:00.000Z',
      lastUpdatedBasis: 'provider',
    });
  });
});
