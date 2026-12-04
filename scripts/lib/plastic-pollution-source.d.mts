/** Types of the OECD source identity and change detection, for the Jest suite that imports them from TypeScript. */

export interface PlasticDataflow {
  key: 'use' | 'waste' | 'leakage' | 'useProjection' | 'wasteProjection' | 'leakageProjection';
  id: string;
  version: string;
  lastModified: string;
  header: string;
  contentHash: string;
}

export interface PlasticRegionIdentity {
  code: string;
  name: string;
}

export interface PlasticApplicationIdentity {
  code: string;
  id: string;
  name: string;
}

export interface PlasticScenarioIdentity {
  code: string;
  id: string;
  name: string;
}

export interface PlasticDownload {
  header: string;
  contentHash: string;
  lastModified: string | null | undefined;
}

export const OECD_SDMX_BASE_URL: string;
export const OECD_AGENCY: string;
export const OECD_DATASET_PAGE_URL: string;
export const OECD_LAST_MODIFIED: string;
export const OECD_WORLD_CODE: string;
export const IGNORED_PLASTIC_DATAFLOWS: string[];
export const PLASTIC_DATAFLOWS: PlasticDataflow[];
export const PLASTIC_REGIONS: PlasticRegionIdentity[];
export const PLASTIC_APPLICATIONS: PlasticApplicationIdentity[];
export const PLASTIC_SCENARIOS: PlasticScenarioIdentity[];
export const PLASTIC_FATE_CODES: {
  recycled: string;
  incinerated: string;
  landfilled: string;
  mismanaged: string;
  littered: string;
  total: string;
};

export function normalizeLastModified(value: unknown): string | undefined;
export function buildDataflowUrl(flow: { id: string; version: string }): string;
export function buildDataflowListUrl(): string;
export function parseDataflowList(
  xml: string | null | undefined,
): { id: string; version: string }[];
export function detectSourceChanges(
  input: {
    dataflowList: { id: string; version: string }[];
    downloads: Record<string, PlasticDownload | undefined>;
  },
  flows?: PlasticDataflow[],
): string[];
