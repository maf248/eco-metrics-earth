import type { PlasticDataflow } from './lib/plastic-pollution-source.mjs';

export function buildIssueBody(findings: string[], checkedOn: string): string;
export function runCheck(options?: {
  fetchFn?: (url: string, init?: { redirect?: string }) => Promise<Response>;
  wait?: (ms: number) => Promise<void>;
  flows?: PlasticDataflow[];
}): Promise<string[]>;
