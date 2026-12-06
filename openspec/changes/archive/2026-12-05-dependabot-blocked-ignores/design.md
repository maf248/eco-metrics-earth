# Design: Dependabot ignores for blocked updates, and no draft conversion

## Technical approach

### `.github/dependabot.yml`, `npm` entry

The existing `ignore` list (`@types/node`) grows by four entries. Each carries a YAML comment with the reason and the condition to remove it.

```yaml
ignore:
  - dependency-name: '@types/node'
    update-types: ['version-update:semver-major']
  # semantic-release 26 needs Node >= 26.13 (we run 24). Remove when the project moves to Node 26.
  - dependency-name: semantic-release
    update-types: ['version-update:semver-major']
  # v10 needs conventional-changelog-writer 9, which @semantic-release/release-notes-generator
  # 14.1.1 does not load (generateNotes: "Missing helper"). Remove when a compatible generator ships.
  - dependency-name: conventional-changelog-conventionalcommits
    update-types: ['version-update:semver-major']
  # cache-manager 7.2.9 depends on keyv ^5.6.0; bumping alone leaves two copies.
  # Remove when cache-manager accepts keyv 6.
  - dependency-name: keyv
    update-types: ['version-update:semver-major']
  # From 11.17 `excludeTracing` no longer strips tracing from the client bundle (+57 KB raw,
  # ~19 KB gzip per page; re-measured with 11.23.0). Held at 11.16.0; majors still arrive.
  # Remove when a release fixes it, then measure the bundle before merging.
  - dependency-name: '@sentry/*'
    update-types: ['version-update:semver-minor', 'version-update:semver-patch']
```

Notes:

- Dependabot supports a wildcard `*` in `ignore.dependency-name` (for example `"@sentry/*"`); it matches the whole scope. The `major-sentry` group is untouched: Sentry majors still arrive as one PR.
- Ignored updates are excluded before grouping, so `minor-and-patch` (`patterns: ['*']`) no longer contains Sentry.
- Not ignored on purpose: TypeScript majors (they keep arriving in `toolchain-typescript`, marked `spec-required`) and `@google-cloud/storage` 9 (our own actionable task; the PR is the reminder).

### Removing an ignore is the unblocking step

When the upstream blocker is gone, delete the entry (and its comment) from `dependabot.yml`; the next weekly run proposes the update. Then verify before merging: for Sentry, measure the client bundle; for `semantic-release`, check `release.yml` on the new Node; for the others, run the release-notes and cache paths. Ignores live in the yml and not in `@dependabot ignore` comments because they are versioned, reviewed in PRs and visible in the repository.

### `.github/workflows/dependabot-spec-required.yml`

Remove `gh pr ready "$PR_URL" --undo`, the now unused `PR_URL` env, and the "order matters" comment. The step is renamed "Label and comment" and keeps the label first, then the comment. The header comment drops "converts the PR to draft". The comment body already says not to merge; it needs no change. The conditions, permissions, concurrency and `fetch-metadata` read stay as they are. The concurrency comment ("could stop between the label and the draft conversion") becomes "between the label and the comment".

### Tests

`apps/api/__tests__/scripts/dependabot-config.test.ts` (Jest, `it(...)`):

- New test: the `npm` entry `ignore` block lists exactly `@types/node`, `semantic-release`, `conventional-changelog-conventionalcommits` and `keyv` with `['version-update:semver-major']`, and `@sentry/*` with `['version-update:semver-minor', 'version-update:semver-patch']`, and no other `dependency-name`. Extract the `dependency-name` lines of the `ignore` block, so a new or dropped ignore fails the test.
- Assert `typescript`, `@google-cloud/storage` and `@sentry/*` majors are not ignored (no `semver-major` for `@sentry/*`; no `typescript` or `@google-cloud/storage` entries).
- Rename the ordering test to "should label, then comment" and drop the draft assertion; add one asserting the workflow contains neither `gh pr ready` nor `--undo` nor `PR_URL`.

### `AGENTS.md` and `ROADMAP.md`

AGENTS.md: the workflow bullet says label then comment, without draft; the Dependency Management paragraph drops "converted to draft" and lists the ignores, the unblocking rule and the preference for yml ignores. ROADMAP: remove the two Dependabot maintenance items and the reference in the "Tareas chicas" line; the blocked dependency items mention the ignore. The removed items are the highest of the `I` series, so no renumbering follows; verify.

## Alternatives considered

- **`@dependabot ignore` comments on PRs**: not versioned, invisible in the repo, easy to lose. Rejected.
- **Leave the PRs open as reminders**: they come back weekly and can break the grouped PR. Rejected for blocked items; kept for `@google-cloud/storage` 9.
- **PAT or GitHub App to convert to draft**: new secret and privilege for a cosmetic effect; the label and comment already mark the PR. Rejected.
- **`|| true` after the draft command**: hides the failure and keeps a dead step. Rejected.
- **Ignore `@sentry/*` entirely**: would hide security-relevant majors. Rejected; only minor and patch are held.

## Risk assessment

- **Forgotten ignores hide updates indefinitely**: mitigated by the removal condition in each comment, and by the roadmap items for blocked dependencies that track the blocker.
- **Sentry patches (security fixes) are held**: Dependabot alerts remain on and show vulnerabilities; fixes are applied on `develop` manually.
- **Wildcard syntax not honored**: documented Dependabot behavior; first Wednesday run after merge confirms no `@sentry/*` minor or patch PR appears.
- **Toolchain PRs are no longer draft**: a reviewer could merge one. Mitigated by the label, the comment and the AGENTS.md rule; not a required check either way.
- **Test too coupled to formatting**: it follows the existing text-based style, ignoring comment lines through `readYaml`.
