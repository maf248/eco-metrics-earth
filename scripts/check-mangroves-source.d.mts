export function buildIssueBody(findings: string[], checkedOn: string): string;
export function runCheck(options?: {
  fetchFn?: (
    url: string,
    init?: { redirect?: string; headers?: Record<string, string> },
  ) => Promise<Response>;
  wait?: (ms: number) => Promise<void>;
}): Promise<string[]>;
