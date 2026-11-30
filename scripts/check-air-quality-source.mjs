#!/usr/bin/env node
/**
 * Checks whether the AQLI or SatPM sources changed since the bundled air quality datasets were
 * generated. The third source (a published article) does not change.
 *
 *   node scripts/check-air-quality-source.mjs [--body-file <path>]
 *
 * With findings it writes a Markdown issue body to `--body-file` and sets `changed=true` in
 * `$GITHUB_OUTPUT` (else `changed=false`). A network error exits non-zero, so a failed scheduled run
 * notifies the owner. Used by `.github/workflows/air-quality-data-check.yml`; no dependencies.
 */
import { appendFileSync, writeFileSync } from 'node:fs';

import { AIR_QUALITY_SOURCES, detectSourceChanges } from './lib/air-quality-source.mjs';

const MAX_ATTEMPTS = 3;
const RETRY_DELAY_MS = 2000;
const { lifeExpectancy, exposure } = AIR_QUALITY_SOURCES;

function parseBodyFile(argv) {
  const at = argv.indexOf('--body-file');
  return at === -1 ? undefined : argv[at + 1];
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** `fetch` that retries on 429 and 5xx; a server still failing is an error, not a finding. */
async function request(url, method) {
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url, { method, redirect: 'follow' });
    if (response.status !== 429 && response.status < 500) return response;
    if (attempt === MAX_ATTEMPTS) throw new Error(`${url} answered HTTP ${response.status}`);
    await sleep(RETRY_DELAY_MS * attempt);
  }
}

async function head(url) {
  const response = await request(url, 'HEAD');
  return { status: response.status, lastModified: response.headers.get('last-modified') };
}

function buildIssueBody(findings, checkedOn) {
  return [
    `The monthly check (${checkedOn}) found changes in the sources behind the bundled air quality datasets.`,
    '',
    '## Findings',
    '',
    ...findings.map((finding) => `- ${finding}`),
    '',
    '## Links',
    '',
    `- AQLI: ${lifeExpectancy.pageUrl}`,
    `- SatPM: ${exposure.pageUrl}`,
    '',
    '## How to update',
    '',
    '1. Download the four files listed in `docs/data-sources/air-quality.md` (Updating the datasets).',
    "2. From the repo root, regenerate the datasets with today's date:",
    '   `npm run data:air-quality -- <folder> --retrieved YYYY-MM-DD`',
    '3. Review the diff of `apps/api/src/modules/air-quality/data/`.',
    '4. Update `AIR_QUALITY_SOURCES` in `scripts/lib/air-quality-source.mjs` and the names and years in `apps/api/src/modules/air-quality/air-quality-datasets.constants.ts`.',
    '5. Run the tests and update any expectation tied to the data.',
    '6. Commit the datasets and the source identity together.',
    '',
  ].join('\n');
}

async function main() {
  const bodyFile = parseBodyFile(process.argv);

  const readme = await request(lifeExpectancy.readmeUrl, 'GET');
  const findings = detectSourceChanges({
    aqliReadme: readme.ok ? await readme.text() : null,
    exposure: await head(exposure.fileUrl),
    nextExposure: await head(exposure.nextFileUrl),
  });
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
    console.log('No changes: the sources match the bundled datasets.');
  }
}

try {
  await main();
} catch (error) {
  console.error(`Source check failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
