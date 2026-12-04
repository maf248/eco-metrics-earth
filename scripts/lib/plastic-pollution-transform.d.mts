/** Types of the pure transform, for the Jest suite that imports it from TypeScript. */

export interface PlasticDatasetSource {
  key: string;
  id: string;
  version: string;
  lastModified: string;
  contentHash: string;
}

export interface PlasticDatasetRegionSeries {
  id: string;
  [series: string]: string | number[];
}

export interface PlasticDataset {
  lastUpdated: string;
  retrieved: string;
  sources: PlasticDatasetSource[];
  plasticsUse: {
    startYear: number;
    endYear: number;
    use: number[];
    primary: number[];
    secondary: number[];
    applications: { id: string; values: number[] }[];
  };
  waste: {
    startYear: number;
    endYear: number;
    regions: {
      id: string;
      recycled: number[];
      incinerated: number[];
      landfilled: number[];
      mismanaged: number[];
    }[];
  };
  leakage: {
    startYear: number;
    endYear: number;
    regions: {
      id: string;
      toWater: number[];
      toOcean: number[];
      riversStock: number[];
      oceanStock: number[];
    }[];
    environment: { year: number; regions: { id: string; macro: number; micro: number }[] };
  };
  outlook: {
    startYear: number;
    endYear: number;
    scenarios: {
      id: string;
      waste: number[];
      leakage: number[];
      leakageMacro: number[];
      leakageMicro: number[];
      oceanStock: number[];
      use: number[];
    }[];
  };
}

export function hashDataLines(text: string): string;
export function headerOf(text: string): string;

export function buildPlasticDataset(input: {
  /** CSV text by dataflow key, for example `{ use: '...', waste: '...' }`. */
  files: Record<string, string | undefined>;
  retrieved: string;
  /** `last-modified` day of each download by dataflow key; the identity's value by default. */
  lastModified?: Record<string, string>;
}): PlasticDataset;
