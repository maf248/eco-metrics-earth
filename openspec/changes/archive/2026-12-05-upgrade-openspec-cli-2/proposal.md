# Proposal

## Why

The root `overrides` block pins `cross-spawn@^7` to `7.1.2` only because
`@fission-ai/openspec` 1.x declares `cross-spawn` as an exact `7.0.6`, a version with a critical
advisory. OpenSpec 2.3.0 declares `cross-spawn` `7.1.2` itself, so upgrading the CLI lets the
override go.

The canonical `openspec-cli` spec also pins the CLI by number (`1.13.2`) while the workspace has
been on `1.17.0` since a routine minor bump, so it already states something false.

## What Changes

- Upgrade the root devDependency `@fission-ai/openspec` from `1.17.0` to `2.3.0` (exact pin) and
  regenerate `package-lock.json`.
- Remove the `cross-spawn@^7` entry from the root `overrides`; every `cross-spawn` in the tree
  still resolves to `7.1.2` or later.
- `openspec-cli` spec: the pin requirement states the policy (OpenSpec 2, one exact version, the
  number lives in `package.json`) instead of a release number; the pre-commit requirement no
  longer names a release for the `list --json` field names.
- Keep archiving with `npx openspec archive <change> --yes`, which 2.3.0 still supports.

## Non-Goals

- No migration to the OpenSpec 2.x agent skills (`openspec update`): it moves the skills to
  `.agents/skills/`, deletes the `/opsx:*` commands and replaces the project's archive workflow
  (CLI merge) with an agent-driven merge. That is a workflow decision, recorded in `ROADMAP.md`
  as a follow-up.
- No change to the hooks, the CI workflow or any spec content other than `openspec-cli`.

## Impact

- `package.json` (devDependency and `overrides`), `package-lock.json`.
- Specs: `openspec-cli` (two requirements modified).
- `ROADMAP.md`: the OpenSpec upgrade item closes and the skills migration is added as a new item.
