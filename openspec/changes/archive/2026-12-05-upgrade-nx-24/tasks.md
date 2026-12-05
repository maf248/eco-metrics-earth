## 1. Upgrade

- [x] 1.1 Run `npx nx migrate 24.1.1`; the ten NX family packages are pinned to exactly `24.1.1`.
- [x] 1.2 Install and run the migrations without commits
      (`npx nx migrate --run-migrations --no-agentic --create-commits=false`); review the
      `nx.json` change; delete `migrations.json` and `tools/ai-migrations/`.
- [x] 1.3 Remove the `undici@^7` entry from the root `overrides` and regenerate
      `package-lock.json`; `npm ls undici` shows no 7.x below `7.30.1` and `npm audit` lists no
      `undici` advisory.
- [x] 1.4 `npm ls nx @nx/devkit @nx/js` shows no nested 23.x copies.

## 2. Docs

- [x] 2.1 `README.md` tech-stack table, `AGENTS.md` overview and the `openspec/config.yaml`
      context name NX 24.
- [x] 2.2 `ROADMAP.md`: remove the NX upgrade item, renumber, update the status table and the
      action plan, and record the residual NX-pinned advisories.

## 3. Verification

- [x] 3.1 `npx nx reset`, then `npm run lint`, `npm run build` and `npm run test` pass with no NX
      deprecation warnings.
- [x] 3.2 `npm run format:check` passes.
- [x] 3.3 `npx nx run-many --targets=dev,serve --all` starts `web` and `api` without errors.
- [x] 3.4 The full local E2E suite passes (`npx nx e2e web -- --trace=off`).
