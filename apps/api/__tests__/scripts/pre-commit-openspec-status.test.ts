import { spawnSync, SpawnSyncReturns } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';

const REPO_ROOT = join(__dirname, '../../../..');
const HOOK = join(REPO_ROOT, '.husky/pre-commit');

// Stand-ins for the commands the hook calls. `npm` (typecheck) and
// `npx lint-staged` succeed silently; `npx openspec ...` prints
// FAKE_OPENSPEC_JSON, or writes to stderr and fails when FAKE_OPENSPEC_FAIL is set.
const FAKE_NPX = `#!/bin/sh
if [ "$1" = openspec ]; then
  if [ -n "$FAKE_OPENSPEC_FAIL" ]; then
    echo "openspec exploded" >&2
    exit 1
  fi
  printf '%s' "$FAKE_OPENSPEC_JSON"
fi
exit 0
`;
const FAKE_NPM = '#!/bin/sh\nexit 0\n';

interface ChangeStatus {
  name: string;
  completedTasks: number;
  totalTasks: number;
}

function changesJson(changes: ChangeStatus[]): string {
  return JSON.stringify({ changes });
}

describe('.husky/pre-commit OpenSpec status block', () => {
  let fakeBin: string | undefined;

  beforeAll(() => {
    fakeBin = mkdtempSync(join(tmpdir(), 'pre-commit-hook-'));
    writeFileSync(join(fakeBin, 'npx'), FAKE_NPX, { mode: 0o755 });
    writeFileSync(join(fakeBin, 'npm'), FAKE_NPM, { mode: 0o755 });
  });

  afterAll(() => {
    if (fakeBin) {
      rmSync(fakeBin, { recursive: true, force: true });
    }
  });

  function runHook(env: Record<string, string>): SpawnSyncReturns<string> {
    // NODE_OPTIONS is dropped so a runner-level setting cannot make the hook's
    // `node -e` print its own warnings into the stderr these tests assert on.
    const baseEnv: NodeJS.ProcessEnv = { ...process.env };
    delete baseEnv.NODE_OPTIONS;
    return spawnSync('sh', ['-e', HOOK], {
      cwd: REPO_ROOT,
      encoding: 'utf8',
      timeout: 10_000,
      env: { ...baseEnv, ...env, PATH: `${fakeBin}${delimiter}${process.env.PATH ?? ''}` },
    });
  }

  it('should print the pending tasks warning with the real counts and let the commit proceed', () => {
    const run = runHook({
      FAKE_OPENSPEC_JSON: changesJson([
        { name: 'add-wildfires', completedTasks: 1, totalTasks: 3 },
      ]),
    });

    expect(run.status).toBe(0);
    expect(run.stderr).toContain('Open specs with pending tasks');
    expect(run.stderr).toContain('add-wildfires — 1/3 tasks');
    expect(run.stderr).not.toContain('Specs completed but NOT archived');
  });

  it('should print the archive hint with the real counts for a completed change and let the commit proceed', () => {
    const run = runHook({
      FAKE_OPENSPEC_JSON: changesJson([
        { name: 'add-wildfires', completedTasks: 3, totalTasks: 3 },
      ]),
    });

    expect(run.status).toBe(0);
    expect(run.stderr).toContain('Specs completed but NOT archived');
    expect(run.stderr).toContain('add-wildfires');
    expect(run.stderr).toContain('3/3 tasks');
    expect(run.stderr).toContain('npx openspec archive <name>');
    expect(run.stderr).not.toContain('Open specs with pending tasks');
  });

  it('should print nothing when there are no active changes', () => {
    const run = runHook({ FAKE_OPENSPEC_JSON: changesJson([]) });

    expect(run.status).toBe(0);
    expect(run.stderr).toBe('');
  });

  it('should let the commit proceed silently when the CLI output is malformed', () => {
    const run = runHook({ FAKE_OPENSPEC_JSON: 'not json' });

    expect(run.status).toBe(0);
    expect(run.stderr).toBe('');
  });

  it('should let the commit proceed silently, hiding the CLI error output, when the CLI fails', () => {
    const run = runHook({ FAKE_OPENSPEC_FAIL: '1' });

    expect(run.status).toBe(0);
    expect(run.stderr).toBe('');
  });
});
