import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { runCheck, buildIssueBody } from '../../../../scripts/check-plastic-pollution-source.mjs';
import {
  PLASTIC_APPLICATIONS,
  PLASTIC_DATAFLOWS,
  PLASTIC_REGIONS,
  PLASTIC_SCENARIOS,
  buildDataflowListUrl,
  buildDataflowUrl,
  IGNORED_PLASTIC_DATAFLOWS,
  detectSourceChanges,
  normalizeLastModified,
  parseDataflowList,
} from '../../../../scripts/lib/plastic-pollution-source.mjs';

import { identityOf, plasticFiles } from './plastic-pollution-fixtures';

const LIST = readFileSync(
  join(__dirname, '..', 'fixtures', 'plastic-pollution', 'dataflow-list.xml'),
  'utf8',
);
const dataflowList = parseDataflowList(LIST);

const files = plasticFiles();
const flows = identityOf(files);
const downloads = Object.fromEntries(
  flows.map((flow) => [
    flow.id,
    { header: flow.header, contentHash: flow.contentHash, lastModified: flow.lastModified },
  ]),
);

describe('plastic pollution source identity', () => {
  it('should name the six dataflows of version 1.0 in the OECD agency', () => {
    expect(PLASTIC_DATAFLOWS.map(({ id }) => id)).toEqual([
      'DSD_PU@DF_PU',
      'DSD_PW@DF_PW',
      'DSD_PL@DF_PL',
      'DSD_PU_P@DF_PU_P',
      'DSD_PW_P@DF_PW_P',
      'DSD_PL_P@DF_PL_P',
    ]);
    expect(PLASTIC_DATAFLOWS.every(({ version }) => version === '1.0')).toBe(true);
    expect(buildDataflowUrl(PLASTIC_DATAFLOWS[0])).toBe(
      'https://sdmx.oecd.org/public/rest/data/OECD.ENV.EEI,DSD_PU@DF_PU,1.0/all?dimensionAtObservation=AllDimensions&format=csvfilewithlabels',
    );
    expect(buildDataflowListUrl()).toBe(
      'https://sdmx.oecd.org/public/rest/dataflow/OECD.ENV.EEI/all/latest?references=none',
    );
  });

  it('should list 15 regions, 13 applications and 3 scenarios', () => {
    expect(PLASTIC_REGIONS).toHaveLength(15);
    expect(PLASTIC_APPLICATIONS).toHaveLength(13);
    expect(PLASTIC_SCENARIOS.map(({ id }) => id)).toEqual([
      'baseline',
      'regional-action',
      'global-ambition',
    ]);
  });

  it('should read the dataflows of an SDMX-ML list', () => {
    expect(dataflowList).toHaveLength(15);
    expect(parseDataflowList(null)).toEqual([]);
  });
});

describe('detectSourceChanges', () => {
  it('should find nothing when the flows match the recorded identity', () => {
    expect(detectSourceChanges({ dataflowList, downloads }, flows)).toEqual([]);
  });

  it('should report changed data naming the flow', () => {
    const changed = {
      ...downloads,
      'DSD_PW@DF_PW': { ...downloads['DSD_PW@DF_PW'], contentHash: 'other' },
    };
    const findings = detectSourceChanges({ dataflowList, downloads: changed }, flows);

    expect(findings).toHaveLength(1);
    expect(findings[0]).toContain('DSD_PW@DF_PW');
    expect(findings[0]).toContain('data');
  });

  it('should report a new version naming both versions', () => {
    const list = dataflowList.map((flow) =>
      flow.id === 'DSD_PW@DF_PW' ? { ...flow, version: '1.1' } : flow,
    );
    const findings = detectSourceChanges({ dataflowList: list, downloads }, flows);

    expect(findings[0]).toContain('DSD_PW@DF_PW');
    expect(findings[0]).toContain('1.1');
    expect(findings[0]).toContain('1.0');
  });

  it('should report a flow missing from the list, a new header and a later modification', () => {
    const findings = detectSourceChanges(
      {
        dataflowList: dataflowList.filter(({ id }) => id !== 'DSD_PU@DF_PU'),
        downloads: {
          ...downloads,
          'DSD_PL@DF_PL': { ...downloads['DSD_PL@DF_PL'], header: 'a,b' },
          'DSD_PL_P@DF_PL_P': { ...downloads['DSD_PL_P@DF_PL_P'], lastModified: '2030-01-01' },
        },
      },
      flows,
    );

    expect(findings.some((finding) => finding.includes('no longer in the OECD list'))).toBe(true);
    expect(findings.some((finding) => finding.includes('header of DSD_PL@DF_PL'))).toBe(true);
    expect(findings.some((finding) => finding.includes('modified on 2030-01-01'))).toBe(true);
  });
});

describe('detectSourceChanges: new plastics dataflows', () => {
  const withFlow = (id: string) => [...dataflowList, { id, version: '1.0' }];

  it('should report a new plastics-family dataflow that is neither used nor ignored', () => {
    const findings = detectSourceChanges(
      { dataflowList: withFlow('DSD_PW_X@DF_PW_X'), downloads },
      flows,
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]).toContain('new plastics dataflow');
    expect(findings[0]).toContain('DSD_PW_X@DF_PW_X');
  });

  it('should ignore the known-ignored flows and the ones of other families', () => {
    expect(IGNORED_PLASTIC_DATAFLOWS).toContain('DSD_PL_2019@DF_PL_2019');
    expect(
      detectSourceChanges(
        {
          dataflowList: [...withFlow('DSD_SWACHE@DF_SWACHE_NEW'), ...withFlow('DSD_VSL@DF_VSL_X')],
          downloads,
        },
        flows,
      ),
    ).toEqual([]);
  });

  it('should compare last-modified as dates, in an HTTP date or a plain day', () => {
    const modified = (lastModified: string) =>
      detectSourceChanges(
        {
          dataflowList,
          downloads: {
            ...downloads,
            'DSD_PU@DF_PU': { ...downloads['DSD_PU@DF_PU'], lastModified },
          },
        },
        flows,
      );

    expect(modified('Tue, 02 Jan 2035 10:00:00 GMT')[0]).toContain('modified on 2035-01-02');
    expect(modified('2020-01-01')).toEqual([]);
    expect(modified('not a date')).toEqual([]);
  });
});

describe('normalizeLastModified', () => {
  it('should keep a YYYY-MM-DD day and parse an HTTP date', () => {
    expect(normalizeLastModified('2024-07-26')).toBe('2024-07-26');
    expect(normalizeLastModified('Fri, 26 Jul 2024 08:00:00 GMT')).toBe('2024-07-26');
  });

  it('should give undefined for a missing or invalid value', () => {
    expect(normalizeLastModified(null)).toBeUndefined();
    expect(normalizeLastModified('2024-13-45')).toBeUndefined();
    expect(normalizeLastModified('garbage')).toBeUndefined();
  });
});

describe('runCheck', () => {
  const answer = (url: string): Response => {
    if (url.includes('/dataflow/')) {
      return new Response(LIST, { status: 200 });
    }
    const flow = flows.find(({ id }) => url.includes(`,${id},`));
    return new Response(files[flow?.key as keyof typeof files], {
      status: 200,
      headers: { 'last-modified': '2024-07-26' },
    });
  };

  it('should report nothing when the downloads match', async () => {
    const fetchFn = jest.fn((url: string) => Promise.resolve(answer(url)));

    await expect(runCheck({ fetchFn, flows })).resolves.toEqual([]);
    expect(fetchFn).toHaveBeenCalledTimes(7);
  });

  it('should read an HTTP last-modified header as a date', async () => {
    const fetchFn = (url: string): Promise<Response> => {
      const response = answer(url);
      return Promise.resolve(
        url.includes('/dataflow/')
          ? response
          : new Response(response.body, {
              status: 200,
              headers: { 'last-modified': 'Fri, 26 Jul 2024 08:00:00 GMT' },
            }),
      );
    };

    await expect(runCheck({ fetchFn, flows })).resolves.toEqual([]);
  });

  it('should report changed data and write an issue body that names the update command', async () => {
    const fetchFn = (url: string): Promise<Response> =>
      Promise.resolve(
        url.includes(',DSD_PW@DF_PW,')
          ? new Response(`${files.waste}extra,row\n`, { status: 200 })
          : answer(url),
      );
    const findings = await runCheck({ fetchFn, flows });

    expect(findings.some((finding) => finding.includes('DSD_PW@DF_PW'))).toBe(true);
    expect(buildIssueBody(findings, '2026-12-04')).toContain('npm run data:plastic-pollution');
  });

  it('should retry a server error and fail when it persists', async () => {
    const wait = jest.fn(() => Promise.resolve());
    const fetchFn = jest.fn(() => Promise.resolve(new Response('', { status: 503 })));

    await expect(runCheck({ fetchFn, wait, flows })).rejects.toThrow(/HTTP 503/);
    expect(fetchFn).toHaveBeenCalledTimes(3);
    expect(wait).toHaveBeenCalledTimes(2);
  });

  it('should fail on a client error without retrying', async () => {
    const fetchFn = jest.fn(() => Promise.resolve(new Response('', { status: 404 })));

    await expect(runCheck({ fetchFn, flows })).rejects.toThrow(/HTTP 404/);
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });
});

describe('the monthly workflow', () => {
  const workflow = readFileSync(
    join(
      __dirname,
      '..',
      '..',
      '..',
      '..',
      '.github',
      'workflows',
      'plastic-pollution-data-check.yml',
    ),
    'utf8',
  );

  it('should run monthly and by hand with read-only contents and issue writing', () => {
    expect(workflow).toContain("cron: '41 9 1 * *'");
    expect(workflow).toContain('workflow_dispatch:');
    expect(workflow).toContain('contents: read');
    expect(workflow).toContain('issues: write');
  });

  it('should deduplicate the issue by its exact title and never push or deploy', () => {
    expect(workflow).toContain(
      "ISSUE_TITLE: 'Plastic pollution datasets: new OECD data available'",
    );
    expect(workflow).toContain('select(.title == env.ISSUE_TITLE)');
    expect(workflow).not.toMatch(/git push|deploy-api|contents: write/);
  });
});
