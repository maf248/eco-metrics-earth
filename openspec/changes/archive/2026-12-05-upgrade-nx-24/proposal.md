# Proposal

## Why

The root `overrides` block pins `undici@^7` to `7.30.2` only because `nx` 23 declares `undici`
as an exact `7.29.0`, a version with known advisories. `nx` 24.1.1 declares `7.30.1`, which
clears them, so upgrading NX lets the override go. NX 24 is also the current major: staying on 23
means no further fixes for the toolchain that runs every build, test and lint.

## What Changes

- Upgrade the ten NX family packages (`nx`, `@nx/devkit`, `@nx/jest`, `@nx/js`, `@nx/nest`,
  `@nx/next`, `@nx/node`, `@nx/playwright`, `@nx/react`, `@nx/webpack`) from `23.3.3` to
  `24.1.1` with `nx migrate`, exact pins in lockstep, and regenerate `package-lock.json`.
- Apply the NX 24 migrations. The only one that changes the workspace adds
  `"affected": { "legacy": true }` to `nx.json`, which keeps `nx affected` selecting whole
  projects (the behavior of NX 23, used by the `pre-push` hook).
- Remove the `undici@^7` entry from the root `overrides`.
- `nx-workspace` spec: NX 24 instead of NX 23; the requirement name and the start, build and
  audit scenarios no longer carry a major number.
- Docs: `README.md` tech-stack table, `AGENTS.md` overview, the `openspec/config.yaml` context,
  and `ROADMAP.md`.

## Non-Goals

- No new NX features (ultracache, Nx Cloud, task-level affected selection, readiness for
  continuous tasks beyond what NX 24 does by default).
- No change to TypeScript, Next.js, NestJS or React versions.
- No new `overrides` for advisories that NX 24.1.1 pins exactly (see design).

## Impact

- `package.json`, `package-lock.json`, `nx.json`.
- Specs: `nx-workspace` (three requirements modified, one of them renamed).
- Docs: `README.md`, `AGENTS.md`, `openspec/config.yaml`, `ROADMAP.md`.
