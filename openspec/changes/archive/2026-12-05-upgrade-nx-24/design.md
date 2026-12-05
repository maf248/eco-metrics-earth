# Design

## Migration run

`npx nx migrate 24.1.1` wrote 15 migrations. Run them with
`npx nx migrate --run-migrations --no-agentic --create-commits=false`. Inside an AI agent, NX 24
otherwise starts an agent-driven run that creates git commits by itself (a "checkpoint" commit
before the first migration), which the project's git rules forbid. Then delete `migrations.json`
and the generated prompts under `tools/ai-migrations/`.

Outcome on this workspace:

- `nx:24-0-0-enable-legacy-affected` adds `"affected": { "legacy": true }` to `nx.json`. NX 24
  selects individual affected tasks by default; the flag keeps the NX 23 whole-project selection,
  so the `pre-push` hook (`nx affected --target=test --base=origin/develop`) behaves as before.
  Adopting task-level selection is a separate decision.
- The `remove-deprecated-executors` migrations of `@nx/jest`, `@nx/next`, `@nx/playwright` and
  `@nx/webpack` change nothing: every target is inferred or uses `nx:run-commands`, and the API's
  `@nx/js:node`, `@nx/js:prune-lockfile` and `@nx/js:copy-workspace-modules` are still supported.
- `@nx/next:update-24-0-0-migrate-config-helpers` (prompt only) does not apply:
  `apps/web/next.config.ts` has no `withNx` / `composePlugins` since the NX 23 upgrade.
- `apps/api/webpack.config.js` already uses `NxAppWebpackPlugin` with a plain config, so the
  `composePlugins` conversion changes nothing.
- The other migrations (custom hashers, ultracache, conformance, Babel, Verdaccio, Bun) do not
  apply.

## Overrides and audit

Without `undici@^7` in `overrides`, `nx` resolves `undici` `7.30.1` and
`@semantic-release/github` `7.30.2`; `npm audit` lists no `undici` advisory.

NX 24.1.1 pins `minimatch` at exactly `11.0.8` (one moderate advisory), as NX 23.3.3 pinned
`10.2.5` (also flagged), and `@nx/webpack` 24.1.1 pins `fork-ts-checker-webpack-plugin` `9.2.0`,
whose `minimatch` 9.x is flagged too. No NX release fixes them yet, so they fall under "no upstream
fix available" and are recorded in `ROADMAP.md`; overriding a dependency NX pins exactly is not
done here.

## Verification

Gates: `npm run lint`, `npm run build`, `npm run test` with coverage, the full local E2E (a
toolchain upgrade is cross-cutting under "Local test runs"), `npm run format:check`, and
`npx nx run-many --targets=dev,serve --all` starting both apps without NX deprecation warnings.
