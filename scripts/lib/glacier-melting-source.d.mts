/** Types of the source identity, for the Jest suite that imports it from TypeScript. */

export interface GlambieSource {
  doi: string;
  releaseDate: string;
  startYear: number;
  endYear: number;
  folder: string;
}

export interface GlambieRegion {
  number: number;
  slug: string;
}

export const GLAMBIE_SOURCE: GlambieSource;
export const GLOBAL_FILE: string;
export const GLOBAL_REGION: string;
export const GLAMBIE_REGIONS: readonly GlambieRegion[];

export function regionFile(region: GlambieRegion): string;
