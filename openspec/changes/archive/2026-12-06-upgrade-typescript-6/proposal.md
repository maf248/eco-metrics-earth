# Proposal

## Why

The workspace runs TypeScript 5.9.3. TypeScript 6 is the bridge release towards TypeScript 7 (the
native compiler): it deprecates the options that 7 removes, so moving to 6 first turns the 7
upgrade into a version bump instead of a migration. NX 24.1.1 supports it
(`@nx/js` peers `typescript: ^5.8.0 || ^6.0.0`), and so do `typescript-eslint` 8.74.0
(`<6.1.0`) and `ts-jest` 29.4.15 (`<7`). The previous attempt (May 2026) was reverted because of
`@module-federation/*` peer conflicts; that subtree is no longer installed since NX 24.

TypeScript 7 still breaks the `@nx/js/typescript` plugin, so it stays out of scope: Dependabot
already ignores `typescript` 7 and later, but the `dependency-updates` spec still says TypeScript
majors are never ignored. This change brings the spec in line.

## What Changes

- Pin `typescript` to exactly `6.0.3` (root `package.json`) and regenerate `package-lock.json`.
- Replace the deprecated `"moduleResolution": "node"` (node10, an error in TypeScript 6):
  - `packages/shared/tsconfig.lib.json` and `apps/api/tsconfig.app.json`: `module` and
    `moduleResolution` `nodenext` (CommonJS output for Node, same as before).
  - `apps/web/tsconfig.spec.json`: drop its `module` / `moduleResolution` overrides so it inherits
    `esnext` / `bundler` from `apps/web/tsconfig.json`, like the rest of the web app.
- Fix the code TypeScript 6 now rejects:
  - three API controllers import types used in decorated signatures with `import type` (TS1272
    under `isolatedModules` + `emitDecoratorMetadata` with `nodenext`);
  - two web test doubles of `IntersectionObserver` add `scrollMargin`, new in the TypeScript 6
    DOM library.
- `dependency-updates` spec: TypeScript 7 and later are ignored (the only version-range ignore)
  until NX supports them; TypeScript 6 majors still arrive.
- Docs: `README.md` tech-stack table, `openspec/config.yaml` context and `ROADMAP.md`.

## Non-Goals

- No TypeScript 7 (blocked by NX).
- No other compiler option changes (`target`, `lib`, `strict`, path aliases) and no adoption of
  new TypeScript 6 features.
- No change to how Jest, Next.js or webpack compile code.

## Impact

- `package.json`, `package-lock.json`, three `tsconfig` files, three API controllers, two web
  tests.
- Emitted JavaScript: `shared/dist` is byte-identical; the API bundle gains the `tslib` interop
  helpers because TypeScript 6 always enables `esModuleInterop` (see design).
- Specs: `nx-workspace` (one requirement added), `dependency-updates` (one requirement modified).
- Docs: `README.md`, `openspec/config.yaml`, `ROADMAP.md`.
