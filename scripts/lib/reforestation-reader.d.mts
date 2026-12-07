import type { TreeCoverChangeFile } from './reforestation-transform.mjs';

type FetchFn = (url: string, init?: { headers?: Record<string, string> }) => Promise<Response>;
type Wait = (ms: number) => Promise<void>;

interface ReaderOptions {
  apiKey: string;
  fetchFn?: FetchFn;
  wait?: Wait;
}

export function parseRetrieved(argv: string[]): string;
export function readApiKey(env: Record<string, string | undefined>): string;
export function scrub(text: unknown, apiKey: string): string;
export function runQuery(sql: string, options: ReaderOptions): Promise<unknown[]>;
export function generate(
  options: ReaderOptions & { retrieved: string; crosswalk: ReadonlyMap<string, string> },
): Promise<{ dataset: TreeCoverChangeFile; dropped: string[] }>;
export function probe(options: ReaderOptions): Promise<string[]>;
