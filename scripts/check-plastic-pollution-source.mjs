#!/usr/bin/env node
/**
 * Checks whether the OECD plastics dataflows changed since the bundled plastic pollution dataset
 * was generated: a dataflow that is gone or has a newer version, a changed CSV header, changed data
 * (SHA-256 of the sorted data lines), a later `last-modified` (compared as dates) or a new
 * plastics-family dataflow (PL/PU/PW) in the agency list that is neither used nor known-ignored.
 *
 *   node scripts/check-plastic-pollution-source.mjs [--body-file <path>]
 *
 * With findings it writes a Markdown issue body to `--body-file` and sets `changed=true` in
 * `$GITHUB_OUTPUT` (else `changed=false`). A network or HTTP failure exits non-zero, so a failed
 * scheduled run notifies the owner. Used by `.github/workflows/plastic-pollution-data-check.yml`.
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import {
  OECD_DATASET_PAGE_URL,
  PLASTIC_DATAFLOWS,
  buildDataflowListUrl,
  buildDataflowUrl,
  detectSourceChanges,
  normalizeLastModified,
  parseDataflowList,
} from './lib/plastic-pollution-source.mjs';
import { hashDataLines, headerOf } from './lib/plastic-pollution-transform.mjs';

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 2000;

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function parseBodyFile(argv) {
  const at = argv.indexOf('--body-file');
  return at === -1 ? undefined : argv[at + 1];
}

/** `fetch` that retries on 429 and 5xx; a server still failing is an error, not a finding. */
async function request(fetchFn, wait, url) {
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetchFn(url, { redirect: 'follow' });
    if (response.status !== 429 && response.status < 500) {
      if (!response.ok) {
        throw new Error(`${url} answered HTTP ${response.status}`);
      }
      return response;
    }
    if (attempt === MAX_ATTEMPTS) {
      throw new Error(`${url} answered HTTP ${response.status}`);
    }
    await wait(RETRY_DELAY_MS * attempt);
  }
}

export function buildIssueBody(findings, checkedOn) {
  return [
    `The monthly check (${checkedOn}) found changes in the OECD dataflows behind the bundled plastic pollution dataset.`,
    '',
    '## Findings',
    '',
    ...findings.map((finding) => `- ${finding}`),
    '',
    '## Links',
    '',
    `- OECD datasets: ${OECD_DATASET_PAGE_URL}`,
    '',
    '## How to update',
    '',
    "1. From the repo root, regenerate the dataset with today's date:",
    '   `npm run data:plastic-pollution -- --retrieved YYYY-MM-DD`',
    '2. Review the diff of `apps/api/src/modules/plastic-pollution/data/`.',
    '3. Update `PLASTIC_DATAFLOWS` (`contentHash`, `lastModified`, versions) in `scripts/lib/plastic-pollution-source.mjs` with the values recorded in the output (`sources`).',
    '4. Run the tests and update any expectation tied to the data (see `docs/data-sources/plastic-pollution.md`, Updating the dataset).',
    '5. Commit the dataset and the source identity together.',
    '',
  ].join('\n');
}

/**
 * Runs the check and returns its findings. `fetchFn`, `wait` and `flows` are injectable for tests. Throws
 * when a request keeps failing.
 */
export async function runCheck({ fetchFn = fetch, wait = sleep, flows = PLASTIC_DATAFLOWS } = {}) {
  const list = await request(fetchFn, wait, buildDataflowListUrl());
  const dataflowList = parseDataflowList(await list.text());

  const downloads = {};
  for (const flow of flows) {
    const response = await request(fetchFn, wait, buildDataflowUrl(flow));
    const text = await response.text();
    downloads[flow.id] = {
      header: headerOf(text),
      contentHash: hashDataLines(text),
      lastModified: normalizeLastModified(response.headers.get('last-modified')),
    };
  }

  return detectSourceChanges({ dataflowList, downloads }, flows);
}

async function main() {
  const bodyFile = parseBodyFile(process.argv);
  const findings = await runCheck();
  const changed = findings.length > 0;

  if (changed && bodyFile) {
    writeFileSync(bodyFile, buildIssueBody(findings, new Date().toISOString().slice(0, 10)));
  }
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
  }

  if (changed) {
    console.log('Changes found:');
    for (const finding of findings) console.log(`- ${finding}`);
  } else {
    console.log('No changes: the OECD dataflows match the bundled dataset.');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`Source check failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}
