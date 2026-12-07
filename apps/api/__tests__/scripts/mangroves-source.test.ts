import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { buildIssueBody, runCheck } from '../../../../scripts/check-mangroves-source.mjs';
import {
  fetchJson,
  generate,
  mapWithLimit,
  parseRetrieved,
} from '../../../../scripts/lib/mangroves-reader.mjs';
import {
  MANGROVES_REQUESTS,
  MANGROVES_SOURCE,
  buildLatestVersionUrl,
  buildLocationsUrl,
  buildWidgetUrl,
  detectVersionChange,
  isNewerVersion,
  parseLatestRecord,
} from '../../../../scripts/lib/mangroves-source.mjs';

import { CROSSWALK, locationsAnswer, readFixture, worldAnswers } from './mangroves-fixtures';

describe('mangroves source identity', () => {
  it('should hold the base URL, version, Zenodo record, DOI, license, citation and credit', () => {
    expect(MANGROVES_SOURCE).toMatchObject({
      baseUrl: 'https://mangrove-atlas-api.herokuapp.com/api/v2',
      version: 'v4.1.12',
      zenodoRecord: '21346457',
      zenodoConceptRecord: '21346456',
      doi: '10.5281/zenodo.21346457',
      doiUrl: 'https://doi.org/10.5281/zenodo.21346457',
      license: { name: 'CC BY 4.0' },
      credit: '©Global Mangrove Watch',
    });
    expect(MANGROVES_SOURCE.citation).toContain('(2026)');
    expect(MANGROVES_SOURCE.citation).toContain(MANGROVES_SOURCE.doiUrl);
  });

  it('should request a country by its numeric id and refuse a UUID', () => {
    expect(buildWidgetUrl('habitat_extent', 1985)).toBe(
      'https://mangrove-atlas-api.herokuapp.com/api/v2/widgets/habitat_extent?location_id=1985',
    );
    expect(buildWidgetUrl('net_change', 'worldwide')).toContain('location_id=worldwide');
    expect(() => buildWidgetUrl('habitat_extent', '2381ce0a-de27-5ee6-85fe-08a57acb21f0')).toThrow(
      /numeric id/,
    );
    expect(buildLocationsUrl()).toBe('https://mangrove-atlas-api.herokuapp.com/api/v2/locations');
  });

  it('should compare versions numerically', () => {
    expect(isNewerVersion('4.1.13', '4.1.12')).toBe(true);
    expect(isNewerVersion('4.1.10', '4.1.9')).toBe(true);
    expect(isNewerVersion('4.2', '4.1.12')).toBe(true);
    expect(isNewerVersion('4.1.12', '4.1.12')).toBe(false);
    expect(isNewerVersion('4.1.11', '4.1.12')).toBe(false);
    expect(isNewerVersion('beta', '4.1.12')).toBe(false);
  });
});

describe('detectVersionChange', () => {
  it('should report nothing for the recorded version and record', () => {
    expect(detectVersionChange({ id: '21346457', version: '4.1.12' })).toEqual([]);
  });

  it('should name both versions when a newer one exists', () => {
    const [finding] = detectVersionChange({ id: '30000000', version: '4.2.0' });

    expect(finding).toContain('4.2.0');
    expect(finding).toContain('4.1.12');
  });

  it('should report a different version that is not newer, and a different record', () => {
    expect(detectVersionChange({ id: '1', version: '4.1.1' })).toHaveLength(1);
    expect(detectVersionChange({ id: '99', version: '4.1.12' })[0]).toContain('99');
  });

  it('should throw for a Zenodo answer without a version', () => {
    expect(() => parseLatestRecord({ id: 1, metadata: {} })).toThrow(/no metadata.version/);
    expect(
      parseLatestRecord({ id: 21346457, doi: 'x', metadata: { version: ' 4.1.12 ' } }),
    ).toEqual({ id: '21346457', version: '4.1.12', doi: 'x' });
  });
});

describe('runCheck', () => {
  const record = (version: string, id = 21346457): Response =>
    new Response(JSON.stringify({ id, metadata: { version } }), { status: 200 });

  it('should read the latest version of the concept record, following redirects', async () => {
    const fetchFn = jest.fn(() => Promise.resolve(record('4.1.12')));

    await expect(runCheck({ fetchFn })).resolves.toEqual([]);
    expect(fetchFn).toHaveBeenCalledWith(
      buildLatestVersionUrl(),
      expect.objectContaining({ redirect: 'follow' }),
    );
    expect(buildLatestVersionUrl()).toBe('https://zenodo.org/api/records/21346456/versions/latest');
  });

  it('should open a finding for a new version and write an issue body with the update command', async () => {
    const fetchFn = jest.fn(() => Promise.resolve(record('4.2.0', 30000000)));
    const findings = await runCheck({ fetchFn });

    expect(findings).toHaveLength(1);
    const body = buildIssueBody(findings, '2027-01-02');
    expect(body).toContain('npm run data:mangroves');
    expect(body).toContain('4.2.0');
  });

  it('should retry a server error and fail when it persists', async () => {
    const wait = jest.fn(() => Promise.resolve());
    const fetchFn = jest.fn(() => Promise.resolve(new Response('', { status: 503 })));

    await expect(runCheck({ fetchFn, wait })).rejects.toThrow(/HTTP 503/);
    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(wait).toHaveBeenCalledTimes(2);
  });

  it('should fail on a client error without retrying', async () => {
    const fetchFn = jest.fn(() => Promise.resolve(new Response('', { status: 404 })));

    await expect(runCheck({ fetchFn })).rejects.toThrow(/HTTP 404/);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});

describe('the monthly workflow', () => {
  const workflow = readFileSync(
    join(__dirname, '..', '..', '..', '..', '.github', 'workflows', 'mangrove-data-check.yml'),
    'utf8',
  );

  it('should run monthly and by hand with read-only contents and issue writing', () => {
    expect(workflow).toMatch(/cron: '\d+ \d+ \d+ \* \*'/);
    expect(workflow).toContain('workflow_dispatch:');
    expect(workflow).toContain('contents: read');
    expect(workflow).toContain('issues: write');
  });

  it('should deduplicate the issue by its exact title and never push or deploy', () => {
    expect(workflow).toContain(
      "ISSUE_TITLE: 'Mangroves dataset: new Global Mangrove Watch version available'",
    );
    expect(workflow).toContain('select(.title == env.ISSUE_TITLE)');
    expect(workflow).not.toMatch(/git push|deploy-api|contents: write/);
  });
});

describe('the generator', () => {
  const COUNTRY_IDS: Record<number, string> = {
    2441: 'AUS',
    1985: 'BRA',
    3384: 'IDN',
    3123: 'ARE',
  };

  function answer(url: string): Response {
    if (url.endsWith('/locations')) {
      return Response.json(locationsAnswer());
    }
    const [, widget, location] = /widgets\/([^?]+)\?location_id=(.+)$/.exec(url) as string[];
    const world = location === 'worldwide';
    const prefix = world ? 'world' : (COUNTRY_IDS[Number(location)] as string);
    const body = readFixture(`${prefix}-${widget}.json`);
    return Response.json(body);
  }

  it('should request every country by its numeric id and the World by its name', async () => {
    const urls: string[] = [];
    const fetchFn = jest.fn((url: string) => {
      urls.push(url);
      return Promise.resolve(answer(url));
    });

    const { dataset } = await generate({ retrieved: '2026-12-06', crosswalk: CROSSWALK, fetchFn });

    expect(dataset.entities).toHaveLength(5);
    expect(
      urls
        .filter((url) => url.includes('location_id='))
        .every((url) => /location_id=(worldwide|\d+)$/.test(url)),
    ).toBe(true);
    expect(urls).toHaveLength(1 + 3 + 4 * 2);
    expect(JSON.stringify(urls)).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}/);
  });

  it('should give the same dataset twice', async () => {
    const run = () =>
      generate({
        retrieved: '2026-12-06',
        crosswalk: CROSSWALK,
        fetchFn: (url: string) => Promise.resolve(answer(url)),
      });

    expect(await run()).toEqual(await run());
  });

  it('should keep at most the allowed number of requests in flight', async () => {
    let inFlight = 0;
    let peak = 0;
    await mapWithLimit(
      Array.from({ length: 20 }, (_, index) => index),
      MANGROVES_REQUESTS.maxConcurrency,
      async () => {
        inFlight += 1;
        peak = Math.max(peak, inFlight);
        await new Promise((done) => setTimeout(done, 1));
        inFlight -= 1;
      },
    );

    expect(MANGROVES_REQUESTS.maxConcurrency).toBeLessThanOrEqual(4);
    expect(peak).toBeLessThanOrEqual(MANGROVES_REQUESTS.maxConcurrency);
    expect(peak).toBeGreaterThan(1);
  });

  it('should keep the order of the results', async () => {
    await expect(
      mapWithLimit([3, 1, 2], 2, (value) => Promise.resolve(value * 2)),
    ).resolves.toEqual([6, 2, 4]);
  });

  it('should retry 429 and 5xx with a growing delay, send a User-Agent and fail on other errors', async () => {
    const wait = jest.fn(() => Promise.resolve());
    const statuses = [429, 503, 200];
    const fetchFn = jest.fn((_url: string, _init?: { headers?: Record<string, string> }) =>
      Promise.resolve(
        statuses.length > 1
          ? new Response('', { status: statuses.shift() as number })
          : Response.json({ ok: true }),
      ),
    );

    await expect(fetchJson('https://example.test/a', { fetchFn, wait })).resolves.toEqual({
      ok: true,
    });
    expect(wait.mock.calls).toEqual([
      [MANGROVES_REQUESTS.retryDelayMs],
      [MANGROVES_REQUESTS.retryDelayMs * 2],
    ]);
    expect(fetchFn.mock.calls[0][1]).toEqual({
      headers: { 'User-Agent': MANGROVES_REQUESTS.userAgent },
    });

    const notFound = jest.fn(() => Promise.resolve(new Response('', { status: 404 })));
    await expect(fetchJson('https://example.test/b', { fetchFn: notFound, wait })).rejects.toThrow(
      /HTTP 404/,
    );
    expect(notFound).toHaveBeenCalledTimes(1);
  });

  it('should give up after the maximum attempts', async () => {
    const fetchFn = jest.fn(() => Promise.resolve(new Response('', { status: 500 })));

    await expect(
      fetchJson('https://example.test/c', { fetchFn, wait: () => Promise.resolve() }),
    ).rejects.toThrow(/HTTP 500/);
    expect(fetchFn).toHaveBeenCalledTimes(MANGROVES_REQUESTS.maxAttempts);
  });

  it('should require a retrieval date argument', () => {
    expect(parseRetrieved(['node', 'x', '--retrieved', '2026-12-06'])).toBe('2026-12-06');
    expect(() => parseRetrieved(['node', 'x'])).toThrow(/Usage/);
    expect(() => parseRetrieved(['node', 'x', '--retrieved', 'today'])).toThrow(/Usage/);
  });

  it('should have a World fixture that matches the transform input', () => {
    expect(Object.keys(worldAnswers())).toEqual(['extent', 'netChange', 'restoration']);
  });
});
