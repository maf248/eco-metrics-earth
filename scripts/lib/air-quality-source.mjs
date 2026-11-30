/**
 * Identity of the sources behind the bundled air quality datasets, and the pure logic that decides
 * whether one changed. No file or network access, so Jest can import it;
 * `scripts/check-air-quality-source.mjs` wraps it with the HTTP calls.
 *
 * After regenerating the datasets, update `AIR_QUALITY_SOURCES` by hand.
 */

const AQLI_REPOSITORY = 'https://raw.githubusercontent.com/aqli-epic/aqli-update/main';
const SATPM_BUCKET = 'https://satpmdata.s3.amazonaws.com';

export const AIR_QUALITY_SOURCES = {
  lifeExpectancy: {
    /** Year of the AQLI Annual Update the bundled dataset comes from. */
    edition: 2025,
    fileUrl: `${AQLI_REPOSITORY}/AQLI%20Annual%20Update%202025%20data/gadm0.zip`,
    /** States which release is the latest finalized one. */
    readmeUrl: `${AQLI_REPOSITORY}/Readme.md`,
    pageUrl: 'https://github.com/aqli-epic/aqli-update',
    lastUpdated: '2025-08-26',
  },
  exposure: {
    fileUrl: `${SATPM_BUCKET}/V5GL06/RegionSummaries/GlobalPM25-V5GL06-Annual-1998-2024-wThresFrac.csv`,
    /** `Last-Modified` header of the file when the dataset was generated. */
    lastModified: 'Tue, 22 Sep 2026 20:47:18 GMT',
    /** The same file with one more year, under the version's naming: 200 when it is published. */
    nextFileUrl: `${SATPM_BUCKET}/V5GL06/RegionSummaries/GlobalPM25-V5GL06-Annual-1998-2025-wThresFrac.csv`,
    pageUrl: 'https://www.satpm.org/v5-gl-06',
    lastUpdated: '2026-09-22',
  },
  sources: {
    /** Year the study describes. */
    dataYear: 2017,
    fileUrl:
      'https://static-content.springer.com/esm/art%3A10.1038%2Fs41467-021-23853-y/MediaObjects/41467_2021_23853_MOESM4_ESM.xlsx',
    pageUrl: 'https://doi.org/10.1038/s41467-021-23853-y',
    lastUpdated: '2021-06-14',
  },
};

const COMPLETED_RELEASE = /AQLI Annual Update (\d{4}) data\/`[^\n]*Latest completed release/gi;

/** Latest edition the AQLI README lists as completed, or `null` when it names none. */
export function latestCompletedEdition(readme) {
  const editions = [...String(readme ?? '').matchAll(COMPLETED_RELEASE)].map(([, year]) =>
    Number(year),
  );
  return editions.length === 0 ? null : Math.max(...editions);
}

/**
 * Human-readable findings when a source moved on from `sources`; an empty array means nothing
 * new. `exposure` and `nextExposure` are outcomes of HEAD requests: `{ status, lastModified }`.
 */
export function detectSourceChanges(
  { aqliReadme, exposure, nextExposure },
  sources = AIR_QUALITY_SOURCES,
) {
  const findings = [];

  const edition = latestCompletedEdition(aqliReadme);
  if (edition === null) {
    findings.push('The AQLI README no longer names a latest completed release: check it by hand.');
  } else if (edition > sources.lifeExpectancy.edition) {
    findings.push(
      `AQLI finalized its ${edition} release, newer than the bundled ${sources.lifeExpectancy.edition}.`,
    );
  }

  if (exposure.status !== 200) {
    findings.push(
      `The SatPM file answered HTTP ${exposure.status} instead of 200: it was moved or removed.`,
    );
  } else if (exposure.lastModified && exposure.lastModified !== sources.exposure.lastModified) {
    findings.push(
      `The SatPM file was revised: Last-Modified is "${exposure.lastModified}", the bundled data used "${sources.exposure.lastModified}".`,
    );
  }
  if (nextExposure.status === 200) {
    findings.push(`SatPM published a file with one more year: ${sources.exposure.nextFileUrl}`);
  }

  return findings;
}
