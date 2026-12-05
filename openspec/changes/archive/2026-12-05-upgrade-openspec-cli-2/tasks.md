## 1. Upgrade

- [x] 1.1 Pin `@fission-ai/openspec` to exactly `2.3.0` in the root `package.json` devDependencies
      and remove the `cross-spawn@^7` entry from `overrides`.
- [x] 1.2 Regenerate `package-lock.json` with `npm install`; `npx openspec --version` prints
      `2.3.0`.
- [x] 1.3 `npm ls cross-spawn` shows no version below `7.1.2`, and `npm audit` lists no
      `cross-spawn` advisory.

## 2. Workflow checks

- [x] 2.1 `npx openspec validate --specs --no-interactive` and
      `npx openspec validate --archived --no-interactive` pass.
- [x] 2.2 The OpenSpec block of `.husky/pre-commit` prints the "Open specs with pending tasks"
      warning with real counts for an active change.
      Note: the counts are right with 2.3.0, but the hook's trailing `2>/dev/null` (pre-existing)
      hides the block's `console.warn` output; reported, left for a separate fix.
- [x] 2.3 This change is archived with `npx openspec archive upgrade-openspec-cli-2 --yes` and the
      merged `openspec-cli` spec keeps canonical grammar.

## 3. Docs

- [x] 3.1 `ROADMAP.md`: remove the OpenSpec upgrade item, renumber, and add the 2.x skills
      migration as a follow-up item.

## 4. Verification

- [x] 4.1 `npm run lint`, `npm run build` and `npm run test` pass.
