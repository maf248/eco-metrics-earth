import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const GITHUB = join(__dirname, '../../../../.github');

/** The file text without full-line comments, so assertions read the configuration only. */
function readYaml(path: string): string {
  return readFileSync(path, 'utf8').replace(/^\s*#.*\n/gm, '');
}

const CONFIG = readYaml(join(GITHUB, 'dependabot.yml'));
const WORKFLOW = readYaml(join(GITHUB, 'workflows/dependabot-spec-required.yml'));

/** The text of one `updates` entry, from its `- package-ecosystem:` line to the next entry. */
function entryText(ecosystem: string): string {
  const start = CONFIG.indexOf(`  - package-ecosystem: ${ecosystem}\n`);
  if (start === -1) {
    throw new Error(`dependabot.yml has no ${ecosystem} entry`);
  }
  const next = CONFIG.indexOf('\n  - package-ecosystem:', start + 1);
  return next === -1 ? CONFIG.slice(start) : CONFIG.slice(start, next);
}

/** The text of one group of the npm entry, from its key line to the next group key. */
function groupText(name: string): string {
  const entry = entryText('npm');
  const start = entry.indexOf(`\n      ${name}:\n`);
  if (start === -1) {
    throw new Error(`the npm entry has no ${name} group`);
  }
  const rest = entry.slice(start + 1);
  const next = rest.slice(1).search(/\n {6}[a-z][\w-]*:\n/);
  return next === -1 ? rest : rest.slice(0, next + 1);
}

function patternsOf(text: string): string[] {
  const match = /^ {8}patterns: \[(.*)\]$/m.exec(text);
  if (match === null) {
    throw new Error(`no patterns line in:\n${text}`);
  }
  return match[1].split(',').map((item) => item.trim().replace(/^'|'$/g, ''));
}

describe('dependabot.yml', () => {
  const npm = entryText('npm');

  it('should configure exactly the docker, github-actions and npm ecosystems', () => {
    const ecosystems = [...CONFIG.matchAll(/^ {2}- package-ecosystem: (.+)$/gm)].map(
      (match) => match[1],
    );
    expect(ecosystems).toEqual(['docker', 'github-actions', 'npm']);
  });

  it('should give the npm entry the agreed schedule and limits', () => {
    expect(npm).toMatch(/^ {4}directory: \/$/m);
    expect(npm).toMatch(/^ {4}target-branch: develop$/m);
    expect(npm).toMatch(/^ {6}interval: weekly$/m);
    expect(npm).toMatch(/^ {6}day: wednesday$/m);
    expect(npm).toContain("prefix: 'chore(deps)'");
    expect(npm).toMatch(/^ {4}open-pull-requests-limit: 10$/m);
    expect(npm).toMatch(/^ {4}versioning-strategy: increase$/m);
  });

  it('should ignore semver-major updates of @types/node', () => {
    expect(npm).toMatch(
      /- dependency-name: '@types\/node'\n\s+update-types: \['version-update:semver-major'\]/,
    );
  });

  it('should ignore exactly the updates blocked upstream', () => {
    const ignore = /^ {4}ignore:\n((?: {6}.*\n| {8}.*\n)+)/m.exec(npm);
    expect(ignore).not.toBeNull();
    const block = ignore?.[1] ?? '';
    const unquote = (value: string): string => value.replace(/^'|'$/g, '');
    // Every entry, including a full ignore with no update-types, must be one of the pinned ones.
    const names = [...block.matchAll(/- dependency-name: (.+)/g)].map(([, name]) => unquote(name));
    expect(names).toEqual([
      '@types/node',
      'semantic-release',
      '@semantic-release/*',
      'conventional-changelog-conventionalcommits',
      'keyv',
      'typescript',
      '@sentry/*',
    ]);
    // TypeScript is the only version-range ignore: it blocks 7+ and lets 6 through.
    expect([...block.matchAll(/^\s+versions:.*$/gm)].map(([line]) => line.trim())).toEqual([
      "versions: ['>= 7.0.0']",
    ]);
    expect(block).toMatch(/- dependency-name: typescript\n\s+versions: \['>= 7\.0\.0'\]/);
    const rules = [...block.matchAll(/- dependency-name: (.+)\n\s+update-types: \[(.+)\]/g)].map(
      ([, name, types]) => [unquote(name), types],
    );
    const major = "'version-update:semver-major'";
    expect(rules).toEqual([
      ['@types/node', major],
      ['semantic-release', major],
      ['@semantic-release/*', major],
      ['conventional-changelog-conventionalcommits', major],
      ['keyv', major],
      ['@sentry/*', "'version-update:semver-minor', 'version-update:semver-patch'"],
    ]);
  });

  it('should group minors and patches without Playwright or majors', () => {
    const group = groupText('minor-and-patch');
    expect(patternsOf(group)).toEqual(['*']);
    expect(group).toContain("exclude-patterns: ['@playwright/test']");
    expect(group).toMatch(/^ {8}update-types: \[minor, patch\]$/m);
    expect(group).not.toContain('major');
  });

  it.each([
    ['toolchain-nx', ['nx', '@nx/*']],
    ['toolchain-next', ['next', '@next/*']],
    ['toolchain-nestjs', ['@nestjs/*']],
    ['toolchain-react', ['react', 'react-dom', '@types/react', '@types/react-dom']],
    ['toolchain-typescript', ['typescript']],
    ['toolchain-eslint', ['eslint', '@eslint/*', 'typescript-eslint', '@typescript-eslint/*']],
    ['toolchain-jest', ['jest', 'jest-*', '@types/jest', 'ts-jest', 'babel-jest']],
  ])('should group %s majors with their family patterns', (name, patterns) => {
    const group = groupText(name);
    expect(patternsOf(group)).toEqual(patterns);
    expect(group).toMatch(/^ {8}update-types: \[major\]$/m);
  });

  it.each([
    ['major-sentry', '@sentry/*'],
    ['major-commitlint', '@commitlint/*'],
  ])('should group the lockstep family %s as majors only', (name, pattern) => {
    const group = groupText(name);
    expect(patternsOf(group)).toEqual([pattern]);
    expect(group).toMatch(/^ {8}update-types: \[major\]$/m);
  });

  it('should name every major group with the toolchain- or major- prefix', () => {
    const names = [...npm.matchAll(/^ {6}([a-z][\w-]*):$/gm)].map((match) => match[1]);
    const majors = names.filter((name) => name !== 'minor-and-patch');
    expect(majors).toHaveLength(9);
    for (const name of majors) {
      expect(name).toMatch(/^(toolchain|major)-/);
    }
  });

  it('should leave the docker and github-actions entries on develop with the chore(deps) prefix', () => {
    for (const ecosystem of ['docker', 'github-actions']) {
      const entry = entryText(ecosystem);
      expect(entry).toMatch(/^ {4}directory: \/$/m);
      expect(entry).toMatch(/^ {6}interval: weekly$/m);
      expect(entry).toMatch(/^ {4}target-branch: develop$/m);
      expect(entry).toContain("prefix: 'chore(deps)'");
    }
  });
});

describe('dependabot-spec-required.yml', () => {
  const scripts = [...WORKFLOW.matchAll(/^ {8}run: \|\n((?: {10}.*\n|\n)+)/gm)].map(
    (match) => match[1],
  );

  it('should use the plain pull_request trigger on develop for opened and reopened', () => {
    expect(WORKFLOW).toMatch(/^ {2}pull_request:$/m);
    expect(WORKFLOW).not.toContain('pull_request_target');
    expect(WORKFLOW).toMatch(/^ {4}types: \[opened, reopened\]$/m);
    expect(WORKFLOW).toMatch(/^ {4}branches: \[develop\]$/m);
  });

  it('should check out no code', () => {
    expect(WORKFLOW).not.toContain('actions/checkout');
  });

  it('should grant pull-requests: write as the only permission', () => {
    expect(WORKFLOW).toMatch(/^permissions: \{\}$/m);
    const permissions = [...WORKFLOW.matchAll(/^\s*([a-z-]+): (read|write|none)$/gm)].map(
      (match) => `${match[1]}: ${match[2]}`,
    );
    expect(permissions).toEqual(['pull-requests: write']);
  });

  it('should act only on Dependabot PRs, with a timeout and a per-PR concurrency group', () => {
    expect(WORKFLOW).toContain("github.actor == 'dependabot[bot]'");
    expect(WORKFLOW).toContain("github.event.pull_request.user.login == 'dependabot[bot]'");
    expect(WORKFLOW).toMatch(/^ {4}timeout-minutes: 5$/m);
    expect(WORKFLOW).toContain(
      'group: dependabot-spec-required-${{ github.event.pull_request.number }}',
    );
    expect(WORKFLOW).toMatch(/^ {6}cancel-in-progress: false$/m);
  });

  it('should read the dependency group and mark only toolchain- groups', () => {
    expect(WORKFLOW).toContain('uses: dependabot/fetch-metadata@v3');
    expect(WORKFLOW).toContain(
      "if: startsWith(steps.metadata.outputs.dependency-group, 'toolchain-')",
    );
  });

  it('should label, then comment', () => {
    const label = WORKFLOW.indexOf('labels[]=spec-required');
    const comment = WORKFLOW.indexOf('/comments');
    expect(label).toBeGreaterThanOrEqual(0);
    expect(comment).toBeGreaterThan(label);
    expect(WORKFLOW).toContain('issues/$PR_NUMBER/labels');
    expect(WORKFLOW).toContain('OpenSpec change');
  });

  it('should not convert the PR to draft', () => {
    expect(WORKFLOW).not.toContain('gh pr ready');
    expect(WORKFLOW).not.toContain('--undo');
    expect(WORKFLOW).not.toContain('PR_URL');
  });

  it('should hold no package list', () => {
    expect(WORKFLOW).not.toMatch(/@nestjs|@nx\/|\bnext\b|react|typescript|eslint|jest|@sentry/i);
  });

  it('should never interpolate expressions inside run scripts', () => {
    expect(scripts.length).toBeGreaterThan(0);
    for (const script of scripts) {
      expect(script).not.toContain('${{');
    }
  });
});
