#!/usr/bin/env node
/**
 * Checks whether Global Mangrove Watch has a newer version than the bundled mangroves dataset:
 * the public Zenodo records API resolves the concept record to its latest version, and that
 * version is compared with the recorded one (`MANGROVES_SOURCE`).
 *
 *   node scripts/check-mangroves-source.mjs [--body-file <path>]
 *
 * With findings it writes a Markdown issue body to `--body-file` and sets `changed=true` in
 * `$GITHUB_OUTPUT` (else `changed=false`). A network or HTTP failure exits non-zero, so a failed
 * scheduled run notifies the owner. Used by `.github/workflows/mangrove-data-check.yml`.
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import {
  MANGROVES_SOURCE,
  buildLatestVersionUrl,
  detectVersionChange,
  parseLatestRecord,
} from './lib/mangroves-source.mjs';

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 2000;

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

function parseBodyFile(argv) {
  const at = argv.indexOf('--body-file');
  return at === -1 ? undefined : argv[at + 1];
}

/** `fetch` that follows redirects and retries on 429 and 5xx; a server still failing is an error. */
async function request(fetchFn, wait, url) {
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetchFn(url, {
      redirect: 'follow',
      headers: { Accept: 'application/json', 'User-Agent': 'mangroves-source-check' },
    });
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
    `The monthly check (${checkedOn}) found a change in the Global Mangrove Watch release behind the bundled mangroves dataset.`,
    '',
    '## Findings',
    '',
    ...findings.map((finding) => `- ${finding}`),
    '',
    '## Links',
    '',
    `- Recorded release: ${MANGROVES_SOURCE.doiUrl}`,
    `- Latest version: https://zenodo.org/records/${MANGROVES_SOURCE.zenodoConceptRecord}`,
    '',
    '## How to update',
    '',
    "1. From the repo root, regenerate the dataset with today's date:",
    '   `npm run data:mangroves -- --retrieved YYYY-MM-DD`',
    '2. Review the diff of `apps/api/src/modules/reforestation/data/reforestation-mangroves.json`.',
    '3. Update `MANGROVES_SOURCE` (versions, record, DOI, publication date, citation) in `scripts/lib/mangroves-source.mjs` and the origin of the dataset in the API module.',
    '4. Run the tests and update any expectation tied to the data (see `docs/data-sources/reforestation.md`, Updating).',
    '5. Commit the dataset and the source identity together.',
    '',
  ].join('\n');
}

/**
 * Runs the check and returns its findings. `fetchFn` and `wait` are injectable for tests. Throws
 * when a request keeps failing or the record has no version.
 */
export async function runCheck({ fetchFn = fetch, wait = sleep } = {}) {
  const response = await request(fetchFn, wait, buildLatestVersionUrl());
  return detectVersionChange(parseLatestRecord(await response.json()));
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
    console.log('No changes: the latest Global Mangrove Watch version is the bundled one.');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`Source check failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  });
}
