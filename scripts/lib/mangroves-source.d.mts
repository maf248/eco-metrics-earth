/** Types of the mangroves source identity, for the Jest suite that imports it from TypeScript. */

export interface MangrovesSource {
  baseUrl: string;
  version: string;
  zenodoVersion: string;
  zenodoRecord: string;
  zenodoConceptRecord: string;
  doi: string;
  doiUrl: string;
  zenodoApiUrl: string;
  title: string;
  publishedOn: string;
  license: { name: string; url: string };
  credit: string;
  citation: string;
  startYear: number;
}

export interface ZenodoLatestRecord {
  id: string;
  version: string;
  doi?: string;
}

export const MANGROVES_SOURCE: MangrovesSource;
export const MANGROVES_REQUESTS: {
  maxConcurrency: number;
  maxAttempts: number;
  retryDelayMs: number;
  userAgent: string;
};
export const MANGROVES_WIDGETS: {
  extent: string;
  netChange: string;
  restoration: string;
};
export const WORLD_LOCATION_ID: string;
export const EXTENT_INDICATOR: string;

export function buildLocationsUrl(): string;
export function buildWidgetUrl(widget: string, location: string | number): string;
export function buildLatestVersionUrl(): string;
export function parseLatestRecord(body: unknown): ZenodoLatestRecord;
export function isNewerVersion(candidate: string, current: string): boolean;
export function detectVersionChange(latest: ZenodoLatestRecord, source?: MangrovesSource): string[];
