## ADDED Requirements

### Requirement: TypeScript configuration free of deprecated options

The workspace SHALL compile on its pinned TypeScript release (exact pin in the root `package.json`, mirrored in the README) without deprecated compiler options and without `ignoreDeprecations`. Code that Node runs as CommonJS SHALL use `nodenext` resolution, and the web tests SHALL use the `bundler` resolution of the web app.

#### Scenario: Typecheck without deprecation errors

- **GIVEN** the workspace with the cache reset (`npx nx reset`)
- **WHEN** `npm run typecheck` is executed
- **THEN** every project passes without a TS5107 or any other deprecation error

#### Scenario: No deprecated resolution or silenced deprecations

- **WHEN** every `tsconfig*.json` of the workspace is read
- **THEN** none sets `moduleResolution` to `node` or `node10`
- **AND** none sets `ignoreDeprecations`

#### Scenario: Resolution matches how each output runs

- **WHEN** `packages/shared/tsconfig.lib.json` and `apps/api/tsconfig.app.json` are read
- **THEN** both set `module` and `moduleResolution` to `nodenext`
- **AND** `apps/web/tsconfig.spec.json` sets neither, so it inherits `esnext` / `bundler` from `apps/web/tsconfig.json`

#### Scenario: Node-run output stays CommonJS

- **WHEN** `packages/shared` and `apps/api` are built
- **THEN** `packages/shared/dist` and `apps/api/dist/main.js` are CommonJS modules that Node loads with `require`
- **AND** the API starts and serves its endpoints
