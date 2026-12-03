/** Types of the pure transform, for the Jest suite that imports it from TypeScript. */

export interface GlambieSeries {
  gt: number[];
  mwe: number[];
}

export interface GlambieDataset {
  lastUpdated: string;
  retrieved: string;
  startYear: number;
  endYear: number;
  global: GlambieSeries & { gtError: number[] };
  regions: (GlambieSeries & { id: string; number: number })[];
}

export function buildGlambieDataset(input: {
  /** File text by file name, for example `{ '0_global.csv': '...' }`. */
  files: Record<string, string>;
  retrieved: string;
}): GlambieDataset;
