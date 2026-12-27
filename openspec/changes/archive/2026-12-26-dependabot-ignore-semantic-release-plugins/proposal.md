# Proposal: Dependabot ignore for the semantic-release plugin majors

## Why

`semantic-release` 26 is already ignored because it needs Node >= 26.13 and the project runs Node 24. The new majors of its plugins have the same requirement (`@semantic-release/changelog` 8, `commit-analyzer` 14, `git` 12 and `release-notes-generator` 15), and Dependabot opened one PR for each. All their checks were green, because PR checks never run a release: a merge would only fail, if at all, in `release.yml` on `main`.

## What Changes

- Ignore the semver-major updates of `@semantic-release/*` in the `npm` entry of `.github/dependabot.yml`.
- Update the unblocking condition of `conventional-changelog-conventionalcommits` 10: a compatible `release-notes-generator` (15) now exists, but needs Node 26.
- Pin the new entry in `dependabot-config.test.ts` and list it in `AGENTS.md` and `ROADMAP.md`.

## Non-Goals

- No package version changes and no move to Node 26.
- No ignore for `@google-cloud/storage`: its PR stays as the reminder.

## Impact

- Capability `dependency-updates`: one requirement modified.
- Dependabot reads its configuration from the default branch, so the ignore takes effect once it reaches `main`.
