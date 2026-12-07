/** Types of the Potapov source identity, for the Jest suite that imports it from TypeScript. */

export interface ReforestationSource {
  baseUrl: string;
  dataset: string;
  version: string;
  title: string;
  startYear: number;
  endYear: number;
  unit: string;
  license: { name: string; url: string };
  publishedYear: number;
  doi: string;
  doiUrl: string;
  credit: string;
  citation: string;
  keyHelpUrl: string;
}

export const REFORESTATION_SOURCE: ReforestationSource;
export const API_KEY_VARIABLE: string;
export const FIELDS: {
  code: string;
  name: string;
  subnational: string;
  extent: string;
  gain: string;
  loss: string;
  net: string;
};
export const MIN_BASELINE_HA: number;
export const EXPECTED_NET_GAIN_COUNTRIES: number;
export const EXPECTED_GLOBAL_GAIN_HA: number;
export const EXPECTED_GLOBAL_NET_HA: number;
export const GLOBAL_TOLERANCE: number;
export const MAX_GLOBAL_NET_HA: number;
export const NET_TOLERANCE: number;
export const QUERY_SQL: string;
export const PROBE_FIELDS: string[];

export function buildQueryUrl(sql: string): string;
export function buildMetadataUrl(): string;
