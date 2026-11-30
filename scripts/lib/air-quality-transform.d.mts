/** Types of the pure transform, for the Jest suite that imports it from TypeScript. */

import type { Cell } from './waste-recycling-transform.mjs';

interface Entity {
  code: string;
  iso2: string | null;
  name: string;
}

interface Dates {
  lastUpdated: string;
  retrieved: string;
}

export interface LifeExpectancyDataset extends Dates {
  startYear: number;
  endYear: number;
  entities: (Entity & { population: number; yearsLost: (number | null)[] })[];
}

export interface ExposureDataset extends Dates {
  startYear: number;
  endYear: number;
  aboveGuideline: number[];
  aboveExtreme: number[];
}

export interface SourcesDataset extends Dates {
  year: number;
  entities: (Entity & { shares: Record<string, number> })[];
}

interface Context {
  names: Map<string, string>;
  crosswalk: Map<string, string>;
  retrieved: string;
}

export const SOURCE_GROUPS: Record<string, string[]>;
export const REGION_ROWS: Set<string>;
export const COUNTRY_ALIASES: Record<string, string>;

export function parseCsv(text: string): Record<string, string>[];
export function placeNames(csv: string): Map<string, string>;
export function buildLifeExpectancy(input: Context & { csv: string }): LifeExpectancyDataset;
export function buildExposure(input: { csv: string; retrieved: string }): ExposureDataset;
export function buildSources(input: Context & { rows: Cell[][] }): SourcesDataset;
