## 1. Upgrade

- [x] 1.1 Pin `typescript` to exactly `6.0.3` in the root `package.json` and regenerate
      `package-lock.json`; `npm ls typescript` shows only `6.0.3` and no invalid peer.
- [x] 1.2 `packages/shared/tsconfig.lib.json` and `apps/api/tsconfig.app.json`: `module` and
      `moduleResolution` `nodenext`.
- [x] 1.3 `apps/web/tsconfig.spec.json`: remove the `module` / `moduleResolution` overrides.

## 2. Code fixes

- [x] 2.1 `import type` for the types used in decorated signatures of the fallback, waste
      recycling and water footprint controllers.
- [x] 2.2 `scrollMargin` in the `IntersectionObserver` test doubles of the `CountryCombobox` and
      `CountryFlag` tests.

## 3. Docs

- [x] 3.1 `README.md` tech-stack table and the `openspec/config.yaml` context name TypeScript 6.
- [x] 3.2 `ROADMAP.md`: the TypeScript item keeps only the TypeScript 7 follow-up.

## 4. Verification

- [x] 4.1 Emitted JavaScript compared with the TypeScript 5.9.3 build: `shared/dist` identical,
      the API bundle differs only in the `tslib` interop helpers (design).
- [x] 4.2 `npx nx reset`, then `npm run format:check`, `npm run lint`, `npm run typecheck`,
      `npm run build` and `npm run test` pass with no TypeScript warnings.
- [x] 4.3 The full local E2E suite passes (`npx nx e2e web --skipNxCache -- --trace=off`).
