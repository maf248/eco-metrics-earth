/** Types of the Potapov transform, for the Jest suite that imports it from TypeScript. */

export interface TreeCoverChangeRecord {
  code: string;
  name: string;
  extent2000: number;
  gain: number;
  loss: number;
  net: number;
}

export interface TreeCoverChangeFile {
  dataset: { name: string; version: string };
  retrieved: string;
  startYear: number;
  endYear: number;
  unit: string;
  countries: TreeCoverChangeRecord[];
  globalGain: number;
  globalLoss: number;
  globalNet: number;
  netGainCountries: number;
}

export interface TreeCoverChangeExpectations {
  globalGain: number;
  globalNet: number;
  maxGlobalNet: number;
  tolerance: number;
  netGainCountries: number;
}

export function countNetGainCountries(countries: { extent2000: number; net: number }[]): number;

export function buildTreeCoverChangeDataset(input: {
  rows: unknown;
  crosswalk: ReadonlyMap<string, string>;
  retrieved: string;
  expectations?: TreeCoverChangeExpectations;
}): { dataset: TreeCoverChangeFile; dropped: string[] };
