# Proposal: Dependabot ignores for blocked updates, and no draft conversion

## Why

Two things in the Dependabot setup are noisy or broken:

1. Four updates are known to be blocked upstream, yet Dependabot proposes them again every Wednesday. They add noise and can turn the `minor-and-patch` group red:
   - `semantic-release` 26 requires Node >= 26.13; the project runs Node 24.
   - `conventional-changelog-conventionalcommits` 10 needs `conventional-changelog-writer` 9, which `@semantic-release/release-notes-generator` 14.1.1 (the latest) does not load: `generateNotes` throws "Missing helper".
   - `keyv` 6: `cache-manager` 7.2.9 depends on `keyv` ^5.6.0, so bumping `keyv` alone leaves two copies.
   - `@sentry/*` from 11.17 on: `excludeTracing` no longer strips tracing from the client bundle (+57 KB raw, about 19 KB gzip on every page, re-measured with 11.23.0). The project holds 11.16.0.
2. The `dependabot-spec-required` workflow ends with `gh pr ready --undo`, which fails with the Actions `GITHUB_TOKEN` (`Resource not accessible by integration (convertPullRequestToDraft)`, observed 2026-12-05). The label and the comment succeed, but the run is red. The label plus the comment are enough as a marker.

## What Changes

- Add `ignore` rules to the `npm` entry of `.github/dependabot.yml`, each with a short YAML comment saying why and when to remove it: semver-major for `semantic-release`, `conventional-changelog-conventionalcommits` and `keyv`; semver-minor and semver-patch for `@sentry/*`.
- Remove the "convert to draft" step from `.github/workflows/dependabot-spec-required.yml`. It keeps label, then comment. No PAT.
- Update `dependabot-config.test.ts` to pin the exact ignore set and the absence of the draft step.
- Update `AGENTS.md` (Dependency Management and the workflow bullet in CI/CD gates) and `ROADMAP.md`.

## Non-Goals

- No ignore for TypeScript majors: they keep arriving in `toolchain-typescript` and are marked `spec-required`.
- No ignore for `@google-cloud/storage` 9: it is an actionable task of ours and the PR is a useful reminder.
- No ignore for Sentry majors: only minor and patch are held.
- No personal access token, GitHub App or other credential to convert PRs to draft.
- No change to the `docker` and `github-actions` entries, the `@types/node` ignore or the groups.
- No upgrade or downgrade of any package; no change to the workflow's trigger, permissions or guards.
- No use of `@dependabot ignore` comments on PRs.

## Impact

- `.github/dependabot.yml`: four new `ignore` entries in the `npm` entry.
- `.github/workflows/dependabot-spec-required.yml`: step renamed to "Label and comment", draft line and its ordering comment removed; header comment updated.
- `apps/api/__tests__/scripts/dependabot-config.test.ts`: new ignore tests; ordering test adjusted.
- `AGENTS.md`: Dependency Management paragraph and the `dependabot-spec-required.yml` bullet.
- `ROADMAP.md`: two maintenance items removed (nothing to renumber, they are the last of their series); the blocked dependency items note the ignore.
- Capability `dependency-updates`: one requirement removed, one modified, two added.
- Operational: fewer weekly PRs; a Dependabot PR for a toolchain major stays ready for review but carries the label and the comment.
