import type { MangrovesBuildResult } from './mangroves-transform.mjs';

type FetchFn = (url: string, init?: { headers?: Record<string, string> }) => Promise<Response>;
type Wait = (ms: number) => Promise<void>;

export function parseRetrieved(argv: string[]): string;
export function fetchJson(
  url: string,
  options?: { fetchFn?: FetchFn; wait?: Wait },
): Promise<unknown>;
export function mapWithLimit<T, R>(
  items: readonly T[],
  limit: number,
  task: (item: T) => Promise<R>,
): Promise<R[]>;
export function generate(options: {
  retrieved: string;
  crosswalk: ReadonlyMap<string, string>;
  fetchFn?: FetchFn;
  wait?: Wait;
}): Promise<MangrovesBuildResult>;
