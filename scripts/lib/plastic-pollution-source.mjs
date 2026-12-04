/**
 * Identity of the OECD dataflows behind the bundled plastic pollution dataset, and the pure logic
 * that decides whether one changed. No file or network access, so Jest can import it;
 * `scripts/generate-plastic-pollution-data.mjs` and `scripts/check-plastic-pollution-source.mjs`
 * wrap it with the HTTP calls.
 *
 * After regenerating the dataset, update `contentHash` (and `lastModified`) of every flow by hand
 * with the values the generator records in the output (`sources`).
 */

export const OECD_SDMX_BASE_URL = 'https://sdmx.oecd.org/public/rest';

/** The OECD agency that publishes the plastics dataflows. */
export const OECD_AGENCY = 'OECD.ENV.EEI';

/** Landing page of the datasets, where the publications and their citations are listed. */
export const OECD_DATASET_PAGE_URL =
  'https://www.oecd.org/en/data/datasets/global-plastics-outlook.html';

/** Day the OECD last modified the dataflows (their `last-modified` header). */
export const OECD_LAST_MODIFIED = '2024-07-26';

/** CSV header of the historical use dataflow. */
const USE_HEADER =
  'STRUCTURE,STRUCTURE_ID,STRUCTURE_NAME,ACTION,REF_AREA,Reference area,MEASURE,Measure,PLASTIC_POLYMER,Plastic polymer,PLASTIC_APP,Plastics application,FREQ,Frequency of observation,PLASTIC_TYPE,Plastic type,TIME_PERIOD,Time period,OBS_VALUE,Observation value,OBS_STATUS,Observation status,UNIT_MULT,Unit multiplier,UNIT_MEASURE,Unit of measure,DECIMALS,Decimals';

/**
 * The six dataflows in use. `key` is how the transform names them; `header` is the exact first
 * line of the CSV; `contentHash` is the SHA-256 of the sorted data lines (see the transform).
 */
export const PLASTIC_DATAFLOWS = [
  {
    key: 'use',
    id: 'DSD_PU@DF_PU',
    version: '1.0',
    lastModified: OECD_LAST_MODIFIED,
    header: USE_HEADER,
    contentHash: '0ea6ba412b014a1ef4194f81d36f741f6779dfc30f8440ddf69428b58a8bb97a',
  },
  {
    key: 'waste',
    id: 'DSD_PW@DF_PW',
    version: '1.0',
    lastModified: OECD_LAST_MODIFIED,
    header:
      'STRUCTURE,STRUCTURE_ID,STRUCTURE_NAME,ACTION,REF_AREA,Reference area,MEASURE,Measure,FREQ,Frequency of observation,PLASTIC_END_LIFE,Plastic end-of-life fate,PLASTIC_RECYCLING,Plastic recycling,TIME_PERIOD,Time period,OBS_VALUE,Observation value,OBS_STATUS,Observation status,UNIT_MULT,Unit multiplier,UNIT_MEASURE,Unit of measure,DECIMALS,Decimals',
    contentHash: '8f063b325ddc008ece03f0e967f50dfc0d0d1e592c92917178746e61a00a76d6',
  },
  {
    key: 'leakage',
    id: 'DSD_PL@DF_PL',
    version: '1.0',
    lastModified: OECD_LAST_MODIFIED,
    header:
      'STRUCTURE,STRUCTURE_ID,STRUCTURE_NAME,ACTION,REF_AREA,Reference area,MEASURE,Measure,PLASTIC_WATER,Plastic in aquatic environments,FREQ,Frequency of observation,MISMANAGED_LITTERED_PLASTIC,Mismanaged and littered plastic,TIME_PERIOD,Time period,OBS_VALUE,Observation value,OBS_STATUS,Observation status,UNIT_MULT,Unit multiplier,UNIT_MEASURE,Unit of measure,DECIMALS,Decimals',
    contentHash: 'cafd6ca4d10d31b1a4f4f0fb11732bc2e9fe239a829666e2958944305055d91c',
  },
  {
    key: 'useProjection',
    id: 'DSD_PU_P@DF_PU_P',
    version: '1.0',
    lastModified: OECD_LAST_MODIFIED,
    header:
      'STRUCTURE,STRUCTURE_ID,STRUCTURE_NAME,ACTION,REF_AREA,Reference area,MEASURE,Measure,PLASTIC_POLYMER,Plastic polymer,PLASTIC_APP,Plastics application,FREQ,Frequency of observation,PLASTIC_TYPE,Plastic type,SCENARIO,Scenario,TIME_PERIOD,Time period,OBS_VALUE,Observation value,OBS_STATUS,Observation status,UNIT_MULT,Unit multiplier,UNIT_MEASURE,Unit of measure,DECIMALS,Decimals',
    contentHash: '71bd97cbffee8ea226de679594c4f98d8b8cd93321576d0f6690cd2900b1731a',
  },
  {
    key: 'wasteProjection',
    id: 'DSD_PW_P@DF_PW_P',
    version: '1.0',
    lastModified: OECD_LAST_MODIFIED,
    header:
      'STRUCTURE,STRUCTURE_ID,STRUCTURE_NAME,ACTION,REF_AREA,Reference area,MEASURE,Measure,FREQ,Frequency of observation,PLASTIC_END_LIFE,Plastic end-of-life fate,SCENARIO,Scenario,TIME_PERIOD,Time period,OBS_VALUE,Observation value,OBS_STATUS,Observation status,UNIT_MULT,Unit multiplier,UNIT_MEASURE,Unit of measure,DECIMALS,Decimals',
    contentHash: 'f0b3332417fdcd15f271a04181436afa1076c986a94a94afa75741e012725285',
  },
  {
    key: 'leakageProjection',
    id: 'DSD_PL_P@DF_PL_P',
    version: '1.0',
    lastModified: OECD_LAST_MODIFIED,
    header:
      'STRUCTURE,STRUCTURE_ID,STRUCTURE_NAME,ACTION,REF_AREA,Reference area,MEASURE,Measure,PLASTIC_CATEGORY,Plastic category,PLASTIC_WATER,Plastic in aquatic environments,FREQ,Frequency of observation,SCENARIO,Scenario,TIME_PERIOD,Time period,OBS_VALUE,Observation value,OBS_STATUS,Observation status,UNIT_MULT,Unit multiplier,UNIT_MEASURE,Unit of measure,DECIMALS,Decimals',
    contentHash: 'e44e765a97fc9d3b7870709f2f8887eb3c9aae427efb01cc889156af9af386c7',
  },
];

/** OECD code of the World row, which exists for the use breakdown and the projections only. */
export const OECD_WORLD_CODE = 'W';

/**
 * The 15 regions of the dataflows, in payload order, with the OECD code, the payload id (the
 * code) and a short English name. Names are ours, never read from the files.
 */
export const PLASTIC_REGIONS = [
  { code: 'CAN', name: 'Canada' },
  { code: 'USA', name: 'United States' },
  { code: 'EUOECD', name: 'EU countries in the OECD' },
  { code: 'OECDA_O', name: 'Other OECD America' },
  { code: 'OECDS', name: 'OECD Asia' },
  { code: 'OECDEXEU', name: 'OECD Europe outside the EU' },
  { code: 'EUXOECD', name: 'EU countries outside the OECD' },
  { code: 'ESXOECD_O', name: 'Other non-OECD Eurasia' },
  { code: 'CHN', name: 'China' },
  { code: 'IND', name: 'India' },
  { code: 'A8', name: 'Latin America' },
  { code: 'F98', name: 'Middle East and North Africa' },
  { code: 'F_O', name: 'Other Africa' },
  { code: 'O6', name: 'Australia and New Zealand' },
  { code: 'S_O', name: 'Other Asia' },
];

/** The applications of plastics (OECD code, payload id and name), largest groups not implied. */
export const PLASTIC_APPLICATIONS = [
  { code: 'PACKAGING', id: 'packaging', name: 'Packaging' },
  {
    code: 'BUILDING_AND_CONSTRUCTION',
    id: 'building-construction',
    name: 'Building and construction',
  },
  {
    code: 'TRANSPORTATION_-_OTHER',
    id: 'transportation',
    name: 'Transportation (excluding tyres)',
  },
  { code: 'TRANSPORTATION_-_TYRES', id: 'tyres', name: 'Tyres' },
  { code: 'TEXTILE_SECTOR_-_CLOTHING', id: 'textiles-clothing', name: 'Textiles: clothing' },
  { code: 'TEXTILE_SECTOR_-_OTHERS', id: 'textiles-other', name: 'Textiles: other' },
  {
    code: 'CONSUMER___INSTITUTIONAL_PRODUCTS',
    id: 'consumer-institutional',
    name: 'Consumer and institutional products',
  },
  {
    code: 'ELECTRICAL_ELECTRONIC',
    id: 'electrical-electronics',
    name: 'Electrical and electronics',
  },
  { code: 'INDUSTRIAL_MACHINERY', id: 'industrial-machinery', name: 'Industrial machinery' },
  { code: 'PERSONAL_CARE_PRODUCTS', id: 'personal-care', name: 'Personal care products' },
  { code: 'MARINE_COATINGS', id: 'marine-coatings', name: 'Marine coatings' },
  { code: 'ROAD_MARKING', id: 'road-marking', name: 'Road marking' },
  { code: 'OTHER', id: 'other', name: 'Other' },
];

/** The scenarios, in payload order. The OECD labels `MODERATE_FULL` "Region Action policy scenario". */
export const PLASTIC_SCENARIOS = [
  { code: 'CENTRAL_BASELINE', id: 'baseline', name: 'Baseline' },
  { code: 'MODERATE_FULL', id: 'regional-action', name: 'Regional Action' },
  { code: 'OBOV_FULL', id: 'global-ambition', name: 'Global Ambition' },
];

/** End-of-life fates of the waste dataflow. `LIT` (littered) is folded into mismanaged. */
export const PLASTIC_FATE_CODES = {
  recycled: 'REC',
  incinerated: 'INC',
  landfilled: 'LAN',
  mismanaged: 'MIS',
  littered: 'LIT',
  total: 'TOTAL',
};

/** URL of one dataflow's data as CSV with labels. */
export function buildDataflowUrl({ id, version }) {
  return (
    `${OECD_SDMX_BASE_URL}/data/${OECD_AGENCY},${id},${version}/all` +
    '?dimensionAtObservation=AllDimensions&format=csvfilewithlabels'
  );
}

/** URL of the list of every dataflow of the agency (SDMX-ML, no references). */
export function buildDataflowListUrl() {
  return `${OECD_SDMX_BASE_URL}/dataflow/${OECD_AGENCY}/all/latest?references=none`;
}

/** The dataflows of an SDMX-ML structure message as `{ id, version }`. */
export function parseDataflowList(xml) {
  const flows = [];
  for (const [, id, version] of String(xml ?? '').matchAll(
    /<structure:Dataflow\s+id="([^"]+)"\s+agencyID="OECD\.ENV\.EEI"\s+version="([^"]+)"/g,
  )) {
    flows.push({ id, version });
  }
  return flows;
}

/**
 * Dataflows of the agency that belong to the plastics families (an id with a `PL`, `PU`, `PW` or
 * `PLC` segment, e.g. `DSD_PW_...@DF_PW_...`) and that we know we do not use: the 2019 snapshots and
 * the greenhouse gas emissions of the plastics lifecycle. Any other plastics flow is reported.
 */
export const IGNORED_PLASTIC_DATAFLOWS = [
  'DSD_PL_2019@DF_PL_2019',
  'DSD_PU_2019@DF_PU_2019',
  'DSD_PW_2019@DF_PW_2019',
  'DSD_GHG_PLC@DF_GHG_PLC',
  'DSD_GHG_PLC_P@DF_GHG_PLC_P',
];

const PLASTICS_FAMILY = /_(PL|PU|PW|PLC)(?=_|@|$)/;

/**
 * `last-modified` as a `YYYY-MM-DD` day: a value already in that form is kept; anything else (the
 * HTTP date the server sends) goes through `Date.parse`. `undefined` when there is no valid date.
 */
export function normalizeLastModified(value) {
  if (typeof value !== 'string') {
    return undefined;
  }
  const text = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return Number.isNaN(Date.parse(text)) ? undefined : text;
  }
  const time = Date.parse(text);
  return Number.isNaN(time) ? undefined : new Date(time).toISOString().slice(0, 10);
}

/**
 * Human-readable findings when the OECD data moved on from `flows`; an empty array means nothing
 * new. `dataflowList` is the parsed list of the agency; `downloads` maps a dataflow id to what a
 * fresh download of it gave: `{ header, contentHash, lastModified }`. Also reports a plastics-family
 * dataflow of the list that is neither in `flows` nor in `IGNORED_PLASTIC_DATAFLOWS`.
 */
export function detectSourceChanges({ dataflowList, downloads }, flows = PLASTIC_DATAFLOWS) {
  const findings = [];
  const known = new Set([...flows.map(({ id }) => id), ...IGNORED_PLASTIC_DATAFLOWS]);
  const unknown = new Set(
    dataflowList.filter(({ id }) => PLASTICS_FAMILY.test(id) && !known.has(id)).map(({ id }) => id),
  );
  for (const id of unknown) {
    findings.push(
      `A new plastics dataflow appeared in the OECD list: ${id}. Decide whether the module should use it.`,
    );
  }

  for (const flow of flows) {
    const listed = dataflowList.filter(({ id }) => id === flow.id);
    if (listed.length === 0) {
      findings.push(
        `The dataflow ${flow.id} is no longer in the OECD list: it was moved or removed.`,
      );
    } else if (!listed.some(({ version }) => version === flow.version)) {
      findings.push(
        `The dataflow ${flow.id} has version ${listed.map(({ version }) => version).join(', ')}, newer than the recorded ${flow.version}.`,
      );
    }

    const download = downloads[flow.id];
    if (!download) {
      continue;
    }
    if (download.header !== flow.header) {
      findings.push(`The CSV header of ${flow.id} changed: the structure of the dataflow differs.`);
    }
    if (download.contentHash !== flow.contentHash) {
      findings.push(
        `The data of ${flow.id} changed: its content hash differs from the recorded one.`,
      );
    }
    const modified = normalizeLastModified(download.lastModified);
    const recorded = normalizeLastModified(flow.lastModified);
    if (modified && recorded && Date.parse(modified) > Date.parse(recorded)) {
      findings.push(
        `The dataflow ${flow.id} was modified on ${modified}, after the recorded ${recorded}.`,
      );
    }
  }

  return findings;
}
