/**
 * Identity of the Global Mangrove Watch (GMW) data behind the bundled mangroves dataset, the
 * Mangrove Atlas API requests that read it, and the pure logic that decides whether the source has
 * a newer version. No file or network access, so Jest can import it;
 * `scripts/generate-mangroves-data.mjs` and `scripts/check-mangroves-source.mjs` wrap it with the
 * HTTP calls.
 *
 * After regenerating the dataset from a new GMW version, update `MANGROVES_SOURCE` by hand.
 */

export const MANGROVES_SOURCE = {
  /** Undocumented backend of the Mangrove Atlas (a Heroku app): it can change without notice. */
  baseUrl: 'https://mangrove-atlas-api.herokuapp.com/api/v2',
  /** Dataset version the bundled file comes from. */
  version: 'v4.1.12',
  /** Zenodo version of that release (the number a new release changes). */
  zenodoVersion: '4.1.12',
  /** Zenodo record of the release the data comes from. */
  zenodoRecord: '21346457',
  /** Zenodo concept record: it stands for every version and resolves to the latest one. */
  zenodoConceptRecord: '21346456',
  /** DOI of the record page of that release (another DOI, 10.5281/zenodo.21346456, is the concept). */
  doi: '10.5281/zenodo.21346457',
  doiUrl: 'https://doi.org/10.5281/zenodo.21346457',
  zenodoApiUrl: 'https://zenodo.org/api/records',
  title: 'Global Mangrove Watch: Timeseries of Mangrove Extent',
  publishedOn: '2026-07-13',
  license: {
    name: 'CC BY 4.0',
    url: 'https://creativecommons.org/licenses/by/4.0/',
  },
  /** Credit the JAXA ALOS page of the dataset asks for. */
  credit: '©Global Mangrove Watch',
  citation:
    'Bunting, P., Hilarides, L., Rosenqvist, A., Oakes, G., Castro Brandão Vaz dos Santos, P., ' +
    'Worthington, T., Rosenqvist, J., Zanaga, D., Van De Kerchove, R., Tadono, T. and Kobayashi, ' +
    'K. (2026). Global Mangrove Watch: Timeseries of Mangrove Extent (Version 4.1.12) [Data set]. ' +
    'Zenodo. https://doi.org/10.5281/zenodo.21346457',
  /** First year of every series. */
  startYear: 1985,
};

/** How politely the generator reads the backend (it served about 3.5 requests a second when measured). */
export const MANGROVES_REQUESTS = {
  maxConcurrency: 3,
  maxAttempts: 4,
  retryDelayMs: 2000,
  userAgent: 'mangroves-data-generator',
};

/** The three widgets read, and the `location_id` of the World. */
export const MANGROVES_WIDGETS = {
  extent: 'habitat_extent',
  netChange: 'net_change',
  restoration: 'restoration-potential',
};
export const WORLD_LOCATION_ID = 'worldwide';

/** Indicator of the extent rows (`linear_coverage`, a length, is never read). */
export const EXTENT_INDICATOR = 'habitat_extent_area';

export function buildLocationsUrl() {
  return `${MANGROVES_SOURCE.baseUrl}/locations`;
}

/**
 * URL of one widget. A country is requested by the numeric `id` of `/locations`; its UUID
 * `location_id` makes the widgets answer for another place, so it is rejected here.
 */
export function buildWidgetUrl(widget, location) {
  if (location !== WORLD_LOCATION_ID && !Number.isInteger(location)) {
    throw new TypeError(`A country is requested by its numeric id, not "${String(location)}"`);
  }
  return `${MANGROVES_SOURCE.baseUrl}/widgets/${widget}?location_id=${location}`;
}

/** URL that resolves, through a redirect, to the latest Zenodo version of the GMW concept. */
export function buildLatestVersionUrl() {
  return `${MANGROVES_SOURCE.zenodoApiUrl}/${MANGROVES_SOURCE.zenodoConceptRecord}/versions/latest`;
}

/**
 * Reads the Zenodo record answer: the version string and the record id, or throws when the record
 * has no usable version (a changed layout must fail the check, not read as "no change").
 */
export function parseLatestRecord(body) {
  const version = body?.metadata?.version;
  const id = body?.id;
  if (typeof version !== 'string' || version.trim() === '' || id === undefined) {
    throw new Error('The Zenodo record has no metadata.version or id');
  }
  return { id: String(id), version: version.trim(), doi: body.doi };
}

function parseVersion(version) {
  const match = /^v?(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(String(version).trim());
  return match ? [Number(match[1]), Number(match[2] ?? 0), Number(match[3] ?? 0)] : undefined;
}

/** True when `candidate` is a strictly higher numeric version than `current` (4.1.10 > 4.1.9). */
export function isNewerVersion(candidate, current) {
  const a = parseVersion(candidate);
  const b = parseVersion(current);
  if (!a || !b) return false;
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] > b[index];
  }
  return false;
}

/**
 * The findings of the monthly check, empty when the bundled data is current: the Zenodo latest
 * version differs from the recorded one (a different version that is not newer is reported too,
 * because the recorded one is then wrong).
 */
export function detectVersionChange(latest, source = MANGROVES_SOURCE) {
  const findings = [];
  if (latest.version !== source.zenodoVersion) {
    findings.push(
      isNewerVersion(latest.version, source.zenodoVersion)
        ? `Global Mangrove Watch has a newer version: ${latest.version} (record ${latest.id}), the bundled dataset is ${source.zenodoVersion} (record ${source.zenodoRecord})`
        : `The latest Zenodo version of Global Mangrove Watch is ${latest.version} (record ${latest.id}), which differs from the recorded ${source.zenodoVersion}`,
    );
  } else if (latest.id !== source.zenodoRecord) {
    findings.push(
      `Zenodo record ${latest.id} holds the version ${latest.version}, but the recorded record is ${source.zenodoRecord}`,
    );
  }
  return findings;
}
