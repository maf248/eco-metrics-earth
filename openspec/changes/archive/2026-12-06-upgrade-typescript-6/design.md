# Design

## Context

Three `tsconfig` files set `"moduleResolution": "node"`. TypeScript 6 calls it `node10` and fails
with TS5107 unless `"ignoreDeprecations": "6.0"` is set; TypeScript 7 removes it. Silencing the
error would only move the work to the TypeScript 7 upgrade, so each file gets the resolution that
models how its output actually runs.

## Decisions

### `nodenext` for the code Node runs: `shared` and the API

- `packages/shared` emits CommonJS to `dist/`, which the API image loads with `require` (copied
  as a workspace module). `apps/api` is bundled by webpack (`NxAppWebpackPlugin`, `tsc`), and
  Node loads its external dependencies with `require` at runtime.
- `module: nodenext` + `moduleResolution: nodenext` is the setting TypeScript recommends for
  code run by Node. Neither package sets `"type": "module"`, so the output stays CommonJS and
  relative imports need no extension.
- Rejected: `module: commonjs` + `moduleResolution: bundler`. It typechecks, but it resolves
  packages the way a bundler does, not the way Node `require`s them at runtime.

### `bundler` for the web tests

`apps/web/tsconfig.spec.json` is used only to typecheck the tests: Jest compiles them with SWC
through `next/jest`. Its `commonjs` / `node` overrides were a leftover; without them it inherits
`esnext` / `bundler` from `apps/web/tsconfig.json`, the same resolution as the app code it tests.

### Code fixes, not suppressions

- **TS1272** (3 API controllers): with `nodenext`, `isolatedModules` and
  `emitDecoratorMetadata`, a type used in a decorated signature must be imported with
  `import type`. The types are interfaces (`Request`, `ApiResponse`, payload types), so the
  decorator metadata already emitted `Object` for them: no runtime change. The repo's dominant
  style is a separate `import type` statement.
- **`scrollMargin`** (2 web tests): the TypeScript 6 DOM library adds
  `IntersectionObserver.scrollMargin`; the test doubles that `implements IntersectionObserver`
  declare it, as they already declare `rootMargin`.

### `esModuleInterop` is always on in TypeScript 6

TypeScript 6 enables `esModuleInterop` and `allowSyntheticDefaultImports` by default (setting them
to `false` is deprecated). With `importHelpers`, the API bundle now wraps four imports in the
`tslib` helpers: `import * as` of `@sentry/nestjs` and `joi` (`__importStar`) and the default
imports of `helmet` and `pino` (`__importDefault`). `tslib` is already a runtime dependency of the
API. The default imports resolve to the same function as before; the namespace imports become a
live-binding view of the same exports, and neither library relies on `this` being the module
object. This comes from TypeScript 6 itself, not from the resolution change: with the old
resolution (plus `ignoreDeprecations`) the bundle is byte-identical to the new one.

## Verification

- `shared/dist` is byte-identical to the TypeScript 5.9.3 build, and the API bundle differs only
  in the interop helpers above.
- `npx nx reset`, then format, lint, typecheck, build, the full unit suite and the full local E2E
  suite (the API boots through the E2E webServer).

## Risks

- A future import of a CommonJS package whose namespace is called or relies on `this` would
  behave differently than under TypeScript 5. The typechecker rejects calling a namespace import
  under `esModuleInterop`, which covers the common case.
- TypeScript 7 removes what 6 deprecates. No deprecated option is left and `ignoreDeprecations`
  is not set, so the `tsconfig` files should need no changes for 7; the open risk is tooling
  support (NX, Next.js/SWC), not configuration.
