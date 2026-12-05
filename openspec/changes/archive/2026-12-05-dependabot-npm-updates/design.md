# Design: Dependabot for npm packages

## Technical approach

### `.github/dependabot.yml`, new `npm` entry

```yaml
- package-ecosystem: npm
  directory: /
  target-branch: develop
  schedule:
    interval: weekly
    day: wednesday
  commit-message:
    prefix: 'chore(deps)'
  open-pull-requests-limit: 10
  versioning-strategy: increase
  ignore:
    - dependency-name: '@types/node'
      update-types: ['version-update:semver-major']
  groups:
    minor-and-patch:
      patterns: ['*']
      exclude-patterns: ['@playwright/test']
      update-types: [minor, patch]
    toolchain-nx:
      patterns: [nx, '@nx/*']
      update-types: [major]
    # toolchain-next, -nestjs, -react, -typescript, -eslint, -jest as in the spec table
    major-sentry:
      patterns: ['@sentry/*']
      update-types: [major]
    major-commitlint:
      patterns: ['@commitlint/*']
      update-types: [major]
```

- One root entry is enough: npm workspaces share the root `package-lock.json`, and Dependabot reads the workspace manifests from it.
- `versioning-strategy: increase` raises the requirement to the new version and keeps exact pins exact (the default `auto` could widen a range instead of pinning).
- Group semantics: groups use disjoint `update-types` (`minor`/`patch` versus `major`), so a dependency never competes for two groups, and `@playwright/test` is removed from the weekly batch by `exclude-patterns`. Group order is not relied upon. Majors that match no group (for example `helmet`) arrive as individual PRs, which is Dependabot's default for ungrouped dependencies.
- Lockstep families are limited to what the manifests show: `@sentry/*` (`@sentry/nestjs`, `@sentry/nextjs`) and `@commitlint/*` (`cli`, `config-conventional`). All family patterns were checked against the real names in the root, `apps/api`, `apps/web` and `packages/shared` manifests.
- `@types/node` majors are ignored, mirroring the `node` docker ignore: `@types/node` must match the Node 24 runtime. A move to a new Node major stays a deliberate, specified change.

### `.github/workflows/dependabot-spec-required.yml`

- Trigger: `pull_request` with types `[opened, reopened]`, branches `[develop]`. Plain `pull_request`, never `pull_request_target`; no checkout, so no PR code runs.
- `permissions: {}` at the top; the single job has `pull-requests: write`. GitHub gives Dependabot-triggered `pull_request` runs a read-only token by default, and the `permissions` key raises it.
- Job `if: github.actor == 'dependabot[bot]' && github.event.pull_request.user.login == 'dependabot[bot]'`, `timeout-minutes: 5`, `concurrency` group `dependabot-spec-required-${{ github.event.pull_request.number }}` with `cancel-in-progress: false` (a cancelled run could stop between the label and the draft conversion and show as cancelled, not failed; every step is safe to repeat).
- Step 1 `dependabot/fetch-metadata@v3` (id `metadata`) exposes `dependency-group`.
- Step 2, `if: startsWith(steps.metadata.outputs.dependency-group, 'toolchain-')`, with `GH_TOKEN`, `PR_NUMBER`, `PR_URL` and `DEPENDENCY_GROUP` passed through `env` (no `${{ }}` inside `run`; the repository comes from the built-in `$GITHUB_REPOSITORY`):
  1. label `spec-required`: `gh api --method POST "repos/$GITHUB_REPOSITORY/issues/$PR_NUMBER/labels" -f "labels[]=spec-required"`;
  2. comment: `gh api --method POST "repos/$GITHUB_REPOSITORY/issues/$PR_NUMBER/comments" -f body="..."` saying it is a core toolchain major, must not be merged and an OpenSpec change must be opened for the upgrade;
  3. draft: `gh pr ready "$PR_URL" --undo`.
- The order is label, comment, draft: if the draft conversion fails the job fails loudly and the label is already there.
- The `toolchain-` prefix is the single source of truth. A new family only needs a new group in `dependabot.yml`; the workflow does not change.
- The `spec-required` label must exist before the first toolchain major PR. It is created once by a maintainer with `gh api -X POST repos/{owner}/{repo}/labels -f name=spec-required -f color=B60205 -f description='Core toolchain major: needs an OpenSpec change, do not merge'`. The workflow does not get Issues write to create it.

### Flow for a toolchain major

The PR arrives as a draft with the label and comment. A maintainer opens an OpenSpec change for the upgrade (AGENTS.md: major upgrades of core toolchain need a spec), implements it through the normal flow and, once the spec's upgrade lands on `develop`, closes the Dependabot PR (Dependabot also closes it when the dependency is already up to date).

### Contract test

`apps/api/__tests__/scripts/dependabot-config.test.ts` reads `.github/dependabot.yml` and the workflow as text and asserts with regular expressions, like `deploy-api-check-name.test.ts` (no YAML dependency). It extracts the `npm` entry block and each group block by indentation. Both files are added to `nx.targets.test.inputs` in `apps/api/package.json` so a change to them invalidates the Nx test cache.

### Docs

`AGENTS.md` (Dependency Management and CI/CD gates), `ROADMAP.md` (remove the item, renumber, fix cross-references). README does not mention Dependabot, so it is not touched.

## Alternatives considered

- **Group all majors per family or all together**: rejected; one failing major would block the others, and an unrelated major would hide in a big PR.
- **Ignore toolchain majors in Dependabot** (`ignore` instead of groups): rejected; the upgrade would never be surfaced and `npm outdated` by hand would return.
- **Block instead of mark** (a required check failing on `toolchain-*` PRs): rejected; the repo deliberately has no required status checks, and a draft plus label is visible and cheaper.
- **Package list in the workflow** (match on PR title or file diff): rejected; it duplicates the config and drifts. The group name is the single source.
- **`pull_request_target`**: rejected; it runs with write access in the base context and gives no benefit, since the job needs no PR code and Dependabot `pull_request` runs can raise their token.
- **Workflow creates the label** (`gh label create`): rejected; needs Issues write, widening the token for a one-time action.
- **One `npm` entry per workspace**: rejected; the lockfile is shared and it would split the weekly PR.
- **Auto-merge of the weekly group**: out of scope; merging stays a human decision after green CI.
- **YAML parser in the test**: rejected; a new dependency for a contract that regex covers, and the existing script tests already use text assertions.

## Risk assessment

- **`legacy-peer-deps=true` not honoured by Dependabot's npm updater.** It is expected to read `.npmrc`; it is verified on the first npm PR. If the lockfile update fails (peer dependency errors for `eslint-plugin-jsx-a11y`), that is the first thing to check.
- **A PR reopened by a human is skipped** by the actor check, so it is not re-marked. Accepted: the PR keeps its label and draft state from the first run; a PR that was marked can be re-marked by closing and letting Dependabot recreate it (`@dependabot recreate`).
- **First toolchain PR before the label exists**: the label step fails and the job fails loudly. Mitigation: the label is a manual task done before merging this change.
- **Draft conversion failure** fails the run after the label and comment are in place; a maintainer can convert it by hand.
- **Playwright bumps** fail CI until the tag in `ci.yml` is bumped in the same PR. Mitigation: it arrives alone and the CI step names the tag.
- **Up to 10 open PRs** can pile up; the limit bounds it, and the weekly batch keeps minors and patches to one.
- **Token scope**: only `pull-requests: write`, no checkout, Dependabot-only actor; no secret is used.
- **Dependabot group semantics may differ from this reading** (for example an unexpected assignment of a dependency to two groups). Mitigation: disjoint `update-types` and explicit excludes; verified on the first runs.
