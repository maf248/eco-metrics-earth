# AGENTS.md - eco-metrics earth Development Guide

## Project Overview

eco-metrics earth is an environmental metrics dashboard monorepo built with NX.

- **Package manager:** npm (workspaces)
- **Runtime:** Node.js v24 LTS (see `.nvmrc`)
- **Monorepo tool:** NX v24
- **Apps:**
  - `apps/web` — Next.js 16+ App Router, TypeScript, Tailwind CSS (port 3000)
  - `apps/api` — NestJS, TypeScript — BFF with global prefix `/api/v1` (port 3001)
- **Packages:**
  - `packages/shared` — Shared TypeScript types (`@eco-metrics/shared`)
- **Testing:** Jest + Testing Library (web), Jest (api, shared), Playwright (E2E)
- **Linting/Format:** ESLint + Prettier
- **Deploy targets:** Vercel (web), Cloud Run (api)

---

## Development Workflow (SDD)

All non-trivial changes — new features, significant refactors, API contracts — **must follow the Spec-Driven Development (SDD) workflow**:

1. **Propose** — generate a proposal + specs + design + tasks using `/opsx:propose` before writing any code.
2. **Review** — the user reviews and approves the OpenSpec artifacts in `openspec/changes/`.
3. **Implement** — code is written strictly based on the approved spec, directly (`/opsx:apply`) or by `@coder` when the change is large enough to repay a subagent.
4. **Validate** — `@tester` writes/updates tests and runs the gates (lint + typecheck + build + unit tests, plus E2E when the change warrants it per the spec, scoped as in "Local test runs"); `@reviewer` does the final quality audit.
5. **Close & Final Approval (mandatory checkpoint)** — verify Definition of Done, run `/opsx:archive` to move the change folder to `openspec/changes/archive/`, then **STOP and present the full summary to the user**: green gates (lint + typecheck + build + unit tests + E2E when applicable), reviewer verdict, archived change folder, and a `git status`/diff overview of everything that will be committed. **No commit and no push until the user explicitly approves at this checkpoint.** This checkpoint is mandatory for every change — SDD or direct implementation — with no exceptions. Only after approval: commit (Commitizen format), and push only if separately authorized.

### Presentation docs for UI-bearing changes

`docs/design-system.md` is the single source of truth for how things are presented — theming, palettes, typography, spacing, visualization heuristics, accessibility. `docs/technical/libraries.md` catalogues the charting/mapping/table candidates, what was ruled out and why, and the technical traps; it is research, not decisions.

- `@coder` reads `docs/design-system.md` before implementing a UI-bearing change (new/changed pages, visual components, visualizations, layout or theme changes).
- `@reviewer` audits UI-bearing changes against it.
- Colors come only from the tokens listed in `docs/design-system.md` (Color Tokens, and chart tokens under Color Palettes) — never Tailwind palette or arbitrary color utilities in `apps/web/src/app` or `apps/web/src/components`. `apps/web/__tests__/designTokens.test.ts` enforces it (the only exception, the ThemeToggle lamp, is listed under "Documented exceptions" there).

**These docs outrank an agent's general knowledge.** Where they state a fact about this codebase, that fact wins over the usual answer for a React/Tailwind project. Where they mark something pending, it stays pending — an agent does not settle it in passing, and does not treat the library candidates as a choice it may make on the project's behalf. When a change establishes a new presentation decision, it updates `docs/design-system.md` in the same change.

### OpenSpec spec files: delta vs canonical

OpenSpec uses two kinds of spec file with **different grammars**. Mixing them corrupts the canonical specs.

|           | Delta spec                                                                     | Canonical spec                                                  |
| --------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------- |
| Path      | `openspec/changes/<change>/specs/<capability>/spec.md`                         | `openspec/specs/<capability>/spec.md`                           |
| Describes | an **operation** to apply                                                      | the **current state**                                           |
| Headings  | `## ADDED Requirements`, `## MODIFIED Requirements`, `## REMOVED Requirements` | `# <capability> Specification`, `## Purpose`, `## Requirements` |
| Lifetime  | temporary — archived with the change                                           | permanent — accumulative                                        |

**Rule when archiving a change:** _merge_ the delta into the canonical spec — never copy the delta file over it. Apply each operation (add / modify / remove the named requirements), then leave the canonical file in its own grammar. A canonical spec MUST NOT contain `## ADDED Requirements` or any other delta heading: it does not "add" anything, it states what is. Requirements the change did not touch MUST be left untouched.

Every canonical spec MUST keep this shape:

```markdown
# <capability> Specification

## Purpose

<one line describing what this capability is for>
## Requirements
### Requirement: ...
#### Scenario: ...
```

Spec content is **English only**, like every other generated artifact.

> The OpenSpec CLI (`@fission-ai/openspec`, pinned root devDependency) is installed. Archive changes with `npx openspec archive <change> --yes` — it validates the change, merges the delta specs into the canonical specs (merge semantics enforced by the tool), and moves the folder to `openspec/changes/archive/YYYY-MM-DD-<name>/`. The delta↔canonical grammar rules are enforced automatically. The pre-push gate runs `npx openspec validate` twice (`--specs` and `--archived`, as separate fail-fast commands — the CLI cannot combine the scopes).

> **Note:** Improvement ideas and planned features are tracked in [`ROADMAP.md`](./ROADMAP.md). When ready to implement, a formal OpenSpec proposal is created from the roadmap item.

### What requires a spec (non-trivial)

Always propose before implementing:

- New pages, routes, or HTTP status behavior
- New or modified API endpoints (NestJS)
- New or modified shared types in `@eco-metrics/shared`
- Data fetching integration (SWR, fetch, external APIs)
- New reusable components with state or side effects
- New NestJS modules
- Cross-cutting changes (multiple apps/packages)
- Major version upgrades of core toolchain/frameworks (NX, Next.js, NestJS, React, TypeScript) — they change behavior, ship breaking changes/migrations, and have repo-wide blast radius
- Loading states, error boundaries, accessibility overhauls
- Auth, security, or environment variable changes
- Significant refactors that change architecture (not just rename/move)

### What skips the spec (trivial)

Implement directly without a spec:

- Copy/text changes in any page
- Swapping or resizing icons (pure visual, no logic)
- Tailwind class adjustments (spacing, color, size)
- Snapshot updates following a trivial visual change
- Lint fixes, import reordering, formatting
- Adding `data-testid` attributes
- Patch/minor dependency updates (majors of core toolchain/frameworks do require a spec — see the non-trivial list above)
- Single-line config tweaks

### When in doubt

The AI orchestrator **must ask the user** before deciding: _"This could be trivial or non-trivial — do you want a spec for this?"_  
Never silently skip a spec for something borderline. The rule: **if it introduces new behavior or changes existing behavior, it needs a spec.**

> **Key test:** Does the change introduce new behavior, modify existing behavior, establish a new architectural pattern — or carry significant technical risk / repo-wide blast radius (e.g., a major toolchain or framework upgrade)? Yes → spec. Is it mechanical, low-risk, and requiring little planning (typo, copy text, styling, formatting, rename)? → trivial, direct implementation.

---

## Build/Lint/Test Commands

```bash
# Development (starts both apps in parallel)
npm run dev
# or: npx nx run-many --targets=dev,serve --all --parallel

# Build all apps
npm run build
# or: npx nx run-many --target=build --all

# Run all tests
npm run test
# or: npx nx run-many --target=test --all


# Single app commands
npx nx dev web          # http://localhost:3000 (web target is 'dev' — 'nx serve web' does not exist)
npx nx serve api        # http://localhost:3001
npx nx test web
npx nx test api
npx nx test shared
npx nx build web
npx nx build api
```

---

## Code Style Guidelines

### Language

- **All code must be in English**: variable names, function names, class names, type names, comments, commit messages, PR titles and descriptions, and documentation.
- The only exception is conversational chat with the team, which may be in Spanish.

### Formatting

- **Formatter:** Prettier (v3)
- **Config:** `.prettierrc` at repo root
- Rules: `singleQuote: true`, `semi: true`, `tabWidth: 2`, `trailingComma: 'all'`
- Run: `npm run format` (check only: `npm run format:check`)

### TypeScript

- Use strict mode when possible
- Avoid `any` — prefer `unknown` with type guards when the type is uncertain
- Use explicit types for function parameters and return values
- Prefer interfaces for object shapes, types for unions/primitives

### Imports

- External imports first, then internal/workspace imports, then relative imports
- Use `@eco-metrics/shared` for shared types (path alias configured in `tsconfig.base.json`)
- Use `@/` alias for imports within `apps/web/src/`

### File Naming Conventions

- React components: `PascalCase.tsx` (e.g., `MetricsCard.tsx`)
- Utilities/helpers: `camelCase.ts` (e.g., `formatDate.ts`)
- NestJS: NX/Nest conventions — `kebab-case.controller.ts`, `kebab-case.service.ts`, `kebab-case.module.ts`

### Testing Conventions

- Jest tests always use `it('...')`. Playwright E2E tests in `e2e/` always use `test('...')`.
- Group related tests with `describe('...')` blocks.
- **Smoke tagging.** Tag an E2E test `@smoke` (`test('...', { tag: '@smoke' }, ...)`) only when its result can differ by browser engine or viewport: render, layout, keyboard and pointer interaction. Tagged tests run in all five projects; untagged ones run only in `chromium-desktop`. Headers, SEO/HTML, metadata, provider-state and API checks are never tagged. Apply the rule by moving tags; never delete tests to apply it.
- Test files use `*.test.ts` or `*.test.tsx` inside `__tests__/`, mirroring `src/` structure (e.g., `src/foo.ts` → `__tests__/foo.test.ts`).
- Test descriptions must be written in English and describe the expected behavior (e.g., `it('should return 404 when resource is not found')`).
- **A test that reads files outside its project** (e.g. `scripts/`, `.github/workflows/`) must list them in that project's `test` target `inputs` (`nx.targets.test.inputs` in its `package.json`, which replaces the `targetDefaults.test.inputs` of `nx.json`, so keep those entries too). Otherwise Nx serves a stale cached pass when only those files change, and `nx affected` (the `pre-push` hook) skips the test.
- **Tests must produce zero errors and zero warnings.** A passing test that emits `console.error` or `console.warn` is not acceptable — the warning is a symptom of a real problem and must be fixed at the root.
- If a test warning or error appears, investigate the cause and apply the cleanest, most idiomatic fix (e.g., use the right render strategy, fix the component structure, use proper async handling). Do **not** suppress or silence output as a workaround.
- When several fixes would work, use the most standard one. **Ask first** when the choice is an important one (see "Who decides" in Engineering Principles), such as a fix that changes product behavior, weakens a test or makes the suite noticeably slower.

#### Coverage thresholds

- Coverage is measured via `collectCoverage: true` in each project's `jest.config.cjs`. Do **not** disable or lower thresholds without discussion.
- **Global thresholds:** 80% statements / functions / lines for all three projects (`shared`, `api`, `web`).
- **Branches — `shared`:** 80% (achievable with the current pure-function codebase).
- **Branches — `web`:** 80% (the icon `title` prop branches — `aria-labelledby` vs `aria-hidden` — are covered by the barrel icon tests in `__tests__/components/icons/`).
- **Branches — `api`:** threshold intentionally **omitted** — NestJS decorators (`@Controller`, `@Injectable`, etc.) compiled with SWC produce phantom branches in the coverage report that cannot be exercised by unit tests.

#### Local test runs

CI runs everything on every push, so local runs are scoped to the change, on any machine. These rules are for local runs only: CI configuration, thresholds and test files do not change for them.

**While working** — only the tests the change affects, without coverage or traces:

```bash
npx nx test web -- --coverage=false --testPathPatterns=<pattern>
npx nx e2e web -- e2e/<spec>.spec.ts --project=chromium-desktop --trace=off --max-failures=3
npx nx e2e web -- --last-failed --project=chromium-desktop --trace=off   # rerun the failures
```

- **Before closing a change:** `npm run lint`, `npm run typecheck`, `npm run build`, the full `npm run test` (with coverage: the thresholds are enforced here, so never pass `--coverage=false` to this gate) and the affected E2E specs, complete: `npx nx e2e web -- e2e/<spec>.spec.ts --project=chromium-desktop --trace=off`.
- **Full local E2E** (all projects: `npx nx e2e web -- --trace=off`), once at the end, for cross-cutting changes: root layout, shared components or styles, `next.config.ts`, API bootstrap or common code, E2E infrastructure, dependency or toolchain upgrades. When unsure which specs are affected, run the full suite.
- **Render or layout changes** also run the `@smoke` tests of the affected specs in every project: `npx nx e2e web -- e2e/<spec>.spec.ts --grep=@smoke --trace=off`. A browser that cannot start on the local machine is left to CI and reported as not run.
- **One heavy run at a time:** never start a build, a full Jest run or an E2E run while another one (from any agent or terminal) is in progress; check with `pgrep -af '[.]bin/(jest|playwright test|next build)|^next-build'`, run as its own command, and wait. Run the gates one after the other, not in parallel.
- `--max-failures` leaves the remaining tests unrun and `--last-failed` repeats only the recorded failures: neither is a pass. Finish with a complete run of the scoped command.
- To debug a failure, repeat that test with `--trace=on`.
- Machine speed is a per-machine setting: a developer sets `E2E_WORKERS` in their own shell after measuring it. Never change the default in `playwright.config.ts` to fit one machine.
- Call `npx nx e2e web -- <flags>`, with the `--`: without it Nx takes `--project` as its own option and Playwright runs every browser. `npm run e2e` needs a second `--` (`npm run e2e -- -- <flags>`).
- Nx caches `e2e` and its inputs do not include `apps/api`: add `--skipNxCache` before the `--` when the change touches the API, or a stale pass is served.

A change is merged only after CI, which runs the full suite, is green.

#### Snapshot tests — when and how to update

Snapshots live in `__tests__/__snapshots__/`. They capture rendered output and fail when the output changes unexpectedly.

**When to update:** only when a UI change is intentional — e.g., you modified a component's markup, classes, or structure on purpose.

**How to update:**

```bash
npm run update-snapshots          # updates all snapshots across all projects
npx nx test web -- --updateSnapshot   # updates only web snapshots
npx nx test api -- --updateSnapshot   # updates only api snapshots
```

**Before committing updated snapshots:** visually diff the `.snap` files to confirm only the intended components changed. An unexpected snapshot diff is a sign of an unintended side effect — investigate before committing.

#### Known jsdom / Next.js testing gotchas

- **`next/link` strips trailing slashes in jsdom** — when `trailingSlash: true` is set in `next.config.ts`, the Next.js router adds trailing slashes at the browser/server level. However, `<Link href="/foo/">` renders `<a href="/foo">` in the jsdom test environment. Assertions on rendered `href` attributes must use the non-trailing-slash form (e.g., `toBe('/air-quality')`). The `isActive` logic in components should still receive and compare trailing-slash hrefs (matching real `usePathname()` output).
- **`aria-hidden="true"` on `<img>` maps to role `presentation`** — `next/image` with `aria-hidden` removes the element from the accessibility tree; `getByRole('img', { hidden: true })` will not find it. Use a `data-testid` on the wrapper element instead.

### Git/Commit Conventions

- Uses [Conventional Commits](https://www.conventionalcommits.org/), enforced by **commitlint** in the husky `commit-msg` hook (`commitlint.config.js`, extends `@commitlint/config-conventional`). A rejected message aborts the commit after `pre-commit` (lint-staged + typecheck) has already run.
- Format: `type(scope): description`
  - Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`
- Examples: `feat(metrics): add new chart widget`, `fix(api): resolve data fetch error`
- Use scope `tooling` for CI, Nx, scripts and hooks (not `ci`): `.releaserc.mjs` skips it, so it does not cut web/api releases.
- Rules commitlint enforces:
  - **Header** (`type(scope): description`) ≤ 100 characters; scope expected (a missing one warns); description starts lowercase and has no trailing period.
  - **Body** optional, separated from the header by one blank line; **every line ≤ 100 characters** — wrap prose at ~72. The same limit applies to footers.
- Write multi-line messages with one `-m` per paragraph and hard line breaks inside each, or with `git commit -F <file>`. Never put a whole paragraph on a single line.
- To check a message before committing: `printf '%s\n' "<message>" | npx commitlint`.

#### Branch strategy

```
feature/* ──► develop ⇄ main (production)
#                      ▲        back-merge auto: syncs versions + changelogs (release.yml)
```

- **`main`** — production. All changes enter via PR from `develop`; never push to it directly and never force-push it. The repository is public, and a GitHub branch ruleset on `main` blocks deletion and force pushes. It does **not** require a pull request or status checks, on purpose: `release.yml` pushes release commits and the lockfile sync straight to `main` with `GITHUB_TOKEN`, and those rules would reject them. "PRs only" is therefore enforced by convention plus the husky `pre-push` hook, which blocks direct pushes to `main` from a local machine. Production safety comes from the CI gates: the production API deploy `needs` the CI job and the `api-image` build check, and Vercel Deployment Checks hold the web production deployment until CI passes (see [`docs/deploy/vercel.md`](./docs/deploy/vercel.md)).
- **`develop`** — integration branch. Work happens here or in short-lived `feature/*` branches off `develop`. A branch ruleset blocks its deletion and force pushes, so history is never rewritten: fix mistakes with new commits (e.g. `git revert`).
- **`feature/*`** — optional, for large or parallel work. Branch off `develop`, PR back into `develop`.

#### CI/CD gates

- CI splits verification into parallel jobs behind one gate: `checks` (format, lint, typecheck, build, API prune guard, unit tests), `e2e` (a 4-shard matrix, `npm run e2e -- --shard=<n>/<total>`, `fail-fast: false`; the shard count is the matrix length alone) and the gate job `ci`, which `needs` both and succeeds only when they all did. `checks` and the shards start together, so a run lasts as long as the slowest of them. Each verification job has its own job-level `concurrency` (the shard index is in the E2E group key, or the shards of one run would cancel each other); the gate has none. The gate runs with `always()` but is skipped off `main` when a need was cancelled (a superseded run), so it never fails a superseded commit and never reports `skipped` on `main`.
- The gate job name `Format, Lint, Typecheck, Build & Test` is a contract with Vercel Deployment Checks: renaming it requires updating the Vercel setting in the same change. The verification jobs have their own names.
- The API deploy check `Deploy API (production) / Build and deploy API to Cloud Run (production)` is a second Vercel contract, composed from the `deploy-api-production` job name in `ci.yml` and the `deploy` job name in `deploy-api.yml`: renaming either, changing `target` or moving the job requires updating the Vercel setting in the same change (guarded by `apps/api/__tests__/scripts/deploy-api-check-name.test.ts`). Its last step, `Verify the new revision serves traffic`, makes it succeed only once the new revision serves traffic. Details in `docs/deploy/vercel.md`.
- The `checks` and `e2e` jobs run in the official Playwright container (`container.image: mcr.microsoft.com/playwright:v<version>-noble` in `ci.yml`), declared once as the YAML anchor `&playwright-container` on `checks` and reused by `e2e` through `*playwright-container` (anchors work in GitHub Actions; merge keys do not). The tag is a single literal (workflow `env` is unavailable in `container.image`) and must equal the installed `@playwright/test` version; Dependabot does not update it. The `Verify Playwright image matches @playwright/test` step runs `node scripts/check-playwright-image.mjs` (also runnable locally after `npm ci`) and fails with the tag to use. When `@playwright/test` changes, bump the image tag in `ci.yml` in the same change.
- The `api-image` job in `ci.yml` (`Build API image (no push)`) builds the `Dockerfile` without publishing it, only when an image input changed, and gates at step level, never with a job-level `if` (a skipped job would also skip the `deploy-api-production` job, which `needs` it). The image-input paths live only in `scripts/api-image-inputs.pattern`, read by `deploy-api.yml` and `scripts/detect-api-image-changes.sh`; edit them there, never inline. It is not part of the Vercel check.
- In each E2E shard, the `Install dependencies` and `E2E` steps are skipped only when both hold: every path changed between the base and head revisions matches `scripts/docs-only-paths.pattern` (edit the pattern there, never inline), and every latest check run named `CI_CHECK_NAME` (the job name, set in `ci.yml`) on the base SHA concluded `success`. `scripts/detect-e2e-skip.cjs` decides in each shard's `e2e_gate` step (before `npm ci`: it has no dependencies) and the gate is step-level only, never a job-level `if` or `paths-ignore`, so every shard always runs and reports; `checks` has no step-level `if` at all. The pattern is read from the base revision (`git show BASE:scripts/docs-only-paths.pattern`), so a pattern change takes effect from the next push; the pattern file, the detector and `ci.yml` always count as non-docs; the diff uses `--no-renames`, so a rename counts on both sides. It reads the base check (GitHub Actions app only, a `skipped` or failed gate is not green) with the `e2e` job's `checks: read` permission; any doubt (no base, API error, missing token, empty diff, git unable to read the repository) runs E2E. The step right after checkout in each shard adds `$GITHUB_WORKSPACE` to git's global `safe.directory`: the job runs as root over a runner-owned workspace, and without it every later git call fails with "dubious ownership", so E2E always runs.
- The API deploys only through the two jobs in `ci.yml` that call `deploy-api.yml` — `deploy-api-production` (`main` → Cloud Run `eco-metrics-api`, gated by CI) and `deploy-api-development` (`develop` → `eco-metrics-api-dev`, consumed by Vercel previews; it starts with the push and declares no `needs` on purpose, so the API is ready at about the same time as the preview) — or a deliberate `workflow_dispatch` with a `target` (`production` only from `main`). Never add a production deploy trigger that bypasses CI.
- `.github/workflows/air-quality-data-check.yml` (monthly + manual) runs `scripts/check-air-quality-source.mjs` and opens an issue (deduplicated by exact title) when AQLI finalizes a release or SatPM revises or extends its file; same permissions as the waste check below.
- `.github/workflows/plastic-pollution-data-check.yml` (monthly + manual) runs `scripts/check-plastic-pollution-source.mjs` and opens an issue (deduplicated by exact title) when a plastics dataflow we use is missing, has a newer version, a changed header or changed data, or a later `last-modified` (compared as dates), or when a new plastics-family dataflow (PL/PU/PW) appears in the OECD agency list that is neither used nor on the known-ignored list (`IGNORED_PLASTIC_DATAFLOWS`); same permissions as the waste check below.
- `.github/workflows/mangrove-data-check.yml` (monthly + manual) runs `scripts/check-mangroves-source.mjs` and opens an issue (deduplicated by exact title) when the Zenodo concept record of Global Mangrove Watch has a newer version than the bundled dataset; same permissions as the waste check below.
- `.github/workflows/waste-data-check.yml` (monthly + manual) runs `scripts/check-waste-recycling-source.mjs` and opens an issue (deduplicated by exact title) when the World Bank waste source changes; it has `contents: read` and `issues: write` only and never deploys or pushes.
- `.github/workflows/release-pr-autofill.yml` fills the title and description of a PR from `develop` of this repository into `main` when it is opened or reopened (not on new commits: reopen the PR to refresh), overwriting both whatever they hold. It uses plain `pull_request` (never `pull_request_target`), has `contents: read` and `pull-requests: write` only, is not a required check and never deploys or pushes. `scripts/release-pr-autofill.mjs` predicts the root, web and api releases by calling the commit analyzer with the plugin config of the real `.releaserc.mjs` files (no rules of its own), reports what deploys with the real rules (`scripts/api-image-inputs.pattern` with `grep -E` for the API, `scripts/vercel-ignore.sh` for the web, both from the merge base, which equals the last deployed revision after the usual back-merge) and lists the commits by type; the workflow applies the files it writes with `gh api --method PATCH`. The title never contains `BREAKING CHANGE` in any case, because it reaches `main`'s merge commit body.
- `.github/workflows/dependabot-spec-required.yml` marks Dependabot PRs for core toolchain majors when they are opened or reopened against `develop`: it adds the label `spec-required` and then comments that the PR must not be merged and needs an OpenSpec change (a failing comment fails the run with the label already set). No draft conversion (the Actions token is not allowed to). It uses plain `pull_request` (never `pull_request_target`), has no checkout, `pull-requests: write` only, acts only when the actor and the PR author are `dependabot[bot]`, is not a required check and never deploys or pushes. The `toolchain-` prefix of the Dependabot group name (`.github/dependabot.yml`, read with `dependabot/fetch-metadata`) is the single source of truth: it holds no package list, so a new core family only needs a new `toolchain-*` group. The label does not exist by default and the workflow cannot create it (no Issues write): a maintainer creates it once with `gh api -X POST repos/{owner}/{repo}/labels -f name=spec-required -f color=B60205 -f description='Core toolchain major: needs an OpenSpec change, do not merge'`. `apps/api/__tests__/scripts/dependabot-config.test.ts` pins both files.
- The deploy concurrency group is `deploy-api-${{ inputs.target }}` — a literal prefix per target, never `${{ github.workflow }}` (which resolves to the caller's name in a reusable workflow).
- The target → service/CORS-variable mapping lives only in the `Resolve deploy target and pre-flight checks` step of `deploy-api.yml`. Dev variables use a `_DEV` suffix (`CORS_ORIGIN_DEV`, `CORS_ORIGIN_PATTERN_DEV`) instead of GitHub Environments, which were unavailable while the repository was private (evaluating them is ROADMAP I09).

#### Rules — for humans and AI agents alike

1. **Never commit without explicit request** — do not create a commit unless the user explicitly asks for it.
2. **Never push to `main` directly** — all changes must go through a PR from `develop`. The `main` ruleset does not require a pull request (release automation pushes there), so the husky `pre-push` hook blocks it locally.
3. **Never push without confirmation** — always ask the user before running `git push`, regardless of the branch.
4. **Always run tests before pushing** — run `npm run test` before any push. If all tests pass and the push has been authorized, proceed. If any test fails, show a summary of the failing suites and do not push until they are fixed.
5. **Always use Conventional Commits format** — every commit message must follow `type(scope): description` and pass commitlint (see Git/Commit Conventions). Free-form messages are not allowed.
6. **One logical change per commit** — keep commits atomic and focused.

---

## Project Structure

```
eco-metrics-earth/
├── apps/
│   ├── api/                     # NestJS BFF
│   │   └── src/
│   │       ├── app/             # AppModule, global pipeline helper
│   │       ├── health/          # Liveness (GET /api/v1/health) + dependencies check (GET /api/v1/health/dependencies, one Terminus `HEAD`/`GET` indicator per provider: OWID, Copernicus Climate Pulse, NOAA LSA, GBIF, World Bank, WGMS, NSIDC, FAOSTAT: eight providers)
│   │       ├── modules/         # Per-category eco modules (`water-footprint`, `co2-emissions`, `global-temperature`, `energy-sources`, `waste-recycling`: a static World Bank dataset bundled as JSON, `ocean-health`: five endpoints, one per section and provider, `air-quality`: two OWID-backed endpoints (PM2.5 and emissions, each with its own snapshot) and three bundled datasets (years of life lost from AQLI, population above PM2.5 thresholds from SatPM, sources of PM2.5 from McDuffie et al. 2021), `deforestation`: two endpoints, one per source: forest area from FAO FRA 2025 and tree cover loss by cause from Global Forest Watch, both through OWID, `wildfires`: four endpoints, one per section (`burned-area`, `year-to-date`, `land-cover`, `emissions`), all from GWIS through OWID, with the indicator ids resolved from the chart (`getGrapherIndicatorIds`: OWID publishes new ids at every update) and complete years only outside `year-to-date`, `endangered-species`: three endpoints, one per provider and section: the IUCN Red List counts from GBIF, the Living Planet Index from OWID and the threatened species by country from the World Bank, `plastic-pollution`: five endpoints, four sections from one bundled OECD dataset (plastics use, waste by fate, leakage, outlook to 2060, plus cited figures of Lebreton et al. and Kaandorp et al.) and the live Cottom et al. countries through OWID with its own snapshot, `glacier-melting`: four endpoints, `global-mass-change` and `regions` from the bundled GlaMBIE dataset (always fresh) and `reference-glaciers` (WGMS) and `sea-ice` (NSIDC) from live providers, `reforestation`: four endpoints, `forest-composition` (FAOSTAT planted and naturally regenerating forest) and `forest-expansion` (FAO FRA 2025 table 1d through OWID, three charts, by reporting period) live with their own snapshots, `restoration` (cited figures and the Potapov et al. net tree cover change) and `mangroves` (Global Mangrove Watch) from three bundled JSON files, always fresh) + `providers/owid` client and `OwidProviderStatus`, `providers/copernicus-climate-pulse`, `providers/noaa-lsa`, `providers/gbif`, `providers/world-bank`, `providers/wgms`, `providers/nsidc` and `providers/faostat` (a bulk zip read by a streaming reader, `fflate`; each a cached client, a pure parser and a status class declaring its own data-source entry) + `data-sources` catalog
│   │       ├── common/          # Outbound HTTP client (`getBytes` for binary downloads such as the FAOSTAT zip; `outbound-networking.ts` raises Node's happy-eyeballs per-attempt timeout to 1000 ms at bootstrap, so a distant IPv4 host such as wgms.ch is not aborted on a network without IPv6 routing), `errors/` (`ProviderError` -> 502), `series/` (`buildYearAlignedEntities`, `roundTo`, `valueYearRange`), `parsing/` (`isIsoCalendarDate`, `parseFiniteNumber`: CSV cell checks shared by the provider parsers), `validation/` (`type-guards.ts`: `isRecord`, `isFiniteNumber`, `isIsoDate`; shared by the bundled datasets and the JSON parsers; `assertions.ts`: `fail`, `requireRecord`, `requireList`, `requireDate`, the throwing checks of the bundled datasets), `envelope/` (`buildProviderEnvelope`: the `ApiResponse` of any provider-backed endpoint, which `buildOwidEnvelope` delegates to), `snapshots/` (`ProviderSnapshotService.resolve`, `SnapshotStore` port with GCS and disabled stores; `SNAPSHOT_BUCKET` / `SNAPSHOT_PREFIX`), catch-all 404 fallback, global exception filter, `origins/` (`FAO_FRA_ORIGIN`, shared by `deforestation` and `reforestation`; `citationYear`), `internal-key/` (`InternalKeyGuard`, `@AllowKeyless()`, `isKeyedRequest` + `buildThrottlerOptions` for the two throttler tiers), `logging/` (`AppLoggingModule` and the nestjs-pino options: Cloud Logging severity, request id, trace correlation, redaction), `sentry/` (`buildSentryOptions`, the `SentryThrottle` event-group throttle, `ProviderFallbackReporter`), publisher resolver
│   │       ├── config/          # AppConfigService (typed env vars)
│   │       ├── instrument.ts    # Sentry init (first import of `main.ts`); reads `process.env` directly
│   │       └── main.ts          # Bootstrap — port 3001, prefix /api/v1
│   └── web/                     # Next.js App Router
│       ├── public/geo/          # world-countries.json (pre-projected world geometry) and world-silhouette.svg (map skeleton mask), generated, never hand-edited
│       └── src/
│           ├── app/             # Routes, layouts, pages (App Router); `privacy/`: static privacy page (what the site stores and measures)
│           ├── components/      # Reusable UI components (`charts/`: ECharts wrapper, theme adapter, lazy loading, `ChartPanel` (`deferred` and `chartKey` for below-the-fold and series-changing charts), muted series role (`mutedSeries.ts`), world choropleth `ChoroplethMap` + `MapLegend` on the lazy `LazyMapEChart` entry (sequential, `divergent` and `guideline` ramps), `LazyColumnEChart` for stacked columns,  `YearSlider` (optional playback button, `useYearPlayback`); `air-quality/` (key figures, map and country card sharing one selection in `AirPollutionExplorer`, change lists, emissions, sources, methodology); `co2-emissions/`; `global-temperature/`; `energy-sources/`; `deforestation/` (a two-source page: key figures sentence, forest area explorer, change map with `ForestRankingTable`, tree cover loss by cause, methodology note); `wildfires/` (a four-section page of one provider: key figures, map, ranking and bars per year sharing one place in `BurnedAreaExplorer`, the year so far, the bar of what burns, CO2, methodology note); `ocean-health/` (a multi-provider page: key figures, daily overlay chart, anomaly, heat content, sea level and pH sections in `ProviderSection` cards); `glacier-melting/` (a multi-provider page with two bundled sections: key figures, global loss, regions ranking, reference glaciers and sea ice sections in `ProviderSection` cards); `endangered-species/` (a multi-provider page: key figures, IUCN category donut with its legend table, species group bars, Living Planet Index chart and the 2022 map of threatened species by country; the three GBIF blocks share one provider state); `reforestation/` (a four-section page: key figures strip, planted vs natural stacked area with its unit toggle, forest expansion ranking and per-period view, pledge meter (`PledgeProgress`), cited cards, satellite net tree cover ranking, mangroves, closing line about trees; each section has its own country or period selector); generic `CountryExplorer`, `MeasureToggle`, `YearDataTable`, `RowDataTable` (date-keyed rows), `RankingTable` (the sortable ranking that accompanies a map, sharing its selection), `DataAttribution`; `CountryCombobox`, `CountryFlag`; `ProviderBackedContent`, `ProviderSection` (the card with its own `<h2>` and provider state of the sectioned pages), `StaleDataNotice`, `DataUnavailable` for provider outages; `NavigationContent`, `PendingNavigation`, `NavigationLink`, `CategoryHeader`, `CategoryDataSkeleton` for client navigation; `SmoothAnchor` for an animated in-page anchor; `TypewriterText` for the CSS-only typed headline)
│           └── lib/             # Utilities and helpers (`bffFetch.ts`: server-side BFF reads with retry and shape validation; `payloadGuards.ts`: type guards shared by the payload shape checks; `categoryPages.tsx`: per-category page registry with `defineProviderCategoryPage` and `defineSectionedProviderCategoryPage` (one provider state per section); `glacierMelting.ts`: the four server-side reads of the glacier melting sections, with `glacierMelting*.ts`, `glacierMassChartOption.ts`, `glacierRegions*.ts`, `dailyOverlayChartOption.ts` (the daily overlay chart shared by the ocean and sea ice charts), `referenceGlaciersChartOption.ts` and `seaIce*.ts`: key figures, structured data, regions ranking, sea ice helpers and the pure chart option builders; `oceanHealth.ts`: the five server-side reads of the ocean health sections with their shape guards, with `oceanHealth*.ts` / `ocean*ChartOption.ts`: key figures, structured data and the pure chart option builders; `categorySkeletons.ts`: skeleton blocks per category; `categoryFromHref.ts`: category of a link; `unknownCategoryRewrite.ts`: the unknown-slug rewrite for documents only; `providerFreshness.ts`: stale/unavailable thresholds; `worldGeometry.ts`: fetch and register the world map once; `co2MapOption.ts` / `co2Ranking.ts`: CO2 map option and ranking; `endangeredSpecies.ts`: the three server-side reads with shape guards, with `redListFigures.ts` (the percent-threatened formula, key figures, legend and group rows), `threatenedSpecies.ts` (total rule, class breaks, ranking), `livingPlanetIndexFigures.ts`, `endangeredSpeciesStructuredData.ts` and the option builders `iucnCategoryDonutOption.ts`, `speciesGroupBarOption.ts`, `livingPlanetIndexChartOption.ts` and `threatenedSpeciesMapOption.ts`; `airQuality.ts`: the five server-side reads with shape guards, with `airPollution.ts` (measures, classes, ranking), `airQualityFigures.ts` (sentences, change lists), `airEmissions.ts`, `pm25Sources.ts`, `airPollutionMapOption.ts`, `airPollutionTrendOption.ts` and `airQualityStructuredData.ts`; `textSegments.ts`: sentences with emphasized parts; `leastSquares.ts`: mean, slope and acceleration of yearly values; `deforestation.ts`: the two server-side reads with shape guards, with `forestChange.ts` (net change, percentage change, map classes, ranking with its 1 million ha threshold), `deforestationKeyFigures.ts`, `deforestationStructuredData.ts`, `forestAreaChartOption.ts`, `forestChangeMapOption.ts` and `treeCoverLossChartOption.ts`; `wildfires.ts`: the four server-side reads with shape guards, with `burnedArea.ts` (measures, classes, hectare formats and axis units, ranking), `burnedAreaMapOption.ts`, `wildfireBarsOption.ts` (bars per year of area or CO2), `burnedAreaToDate.ts` (weekly chart option and sentence), `burnedLandCover.ts`, `wildfireEmissions.ts`, `wildfiresKeyFigures.ts`, `wildfiresCopy.ts` and `wildfiresStructuredData.ts`; `reforestation.ts`: the four server-side reads with shape guards, with `forestComposition.ts`, `forestExpansion.ts`, `mangroves.ts`, `treeCoverChange.ts`, `reforestationKeyFigures.ts`, `reforestationStructuredData.ts` and the option builders `forestCompositionChartOption.ts`, `forestExpansionRankingOption.ts`, `forestExpansionPeriodOption.ts`, `mangroveExtentChartOption.ts`, `mangroveChangeChartOption.ts` and `treeCoverChangeChartOption.ts`; `prerenderFallback.ts`: the `__fallback__` static param; `cardClassNames.ts`: data column, card, key-figures, bleed and table-region classes shared by the category content and its skeleton; `liveCategories.ts`: which categories have live data, in navigation order, and their home card summaries; `siteStructuredData.ts`: `WebSite` + `Organization` JSON-LD of the home, breadcrumbs and the `DataCatalog`; `sentryConfig.ts`: Sentry init options and ingest origin; `contentSecurityPolicy.ts`: the CSP builder used by `next.config.ts`; `analyticsEnabled.ts`: gate of Vercel Web Analytics and Speed Insights, `VERCEL_ENV === 'production'`). Sentry hooks at `src/`: `instrumentation.ts` (server init + `onRequestError`), `instrumentation-client.ts`; `app/global-error.tsx` is the root fallback
├── packages/
│   └── shared/                  # @eco-metrics/shared
│       └── src/lib/
│           ├── air-quality.ts              # Air quality wire types (WHO_PM25_GUIDELINE, AIR_POLLUTANT_IDS, PM25_SOURCE_IDS; PM2.5, emissions, years of life lost, exposure, sources; `null` = no value)
│           ├── api-response.ts             # ApiResponse<T> union + ApiResponseMeta
│           ├── co2-emissions.ts            # CO2 emissions wire types (year-aligned arrays)
│           ├── country-codes.ts            # ISO alpha-3 -> alpha-2 crosswalk, World/Kosovo codes, entity allowlist
│           ├── country-series.ts           # CountryEntity + DatasetIdentity shared by year-aligned payloads
│           ├── data-source-attribution.ts  # DataSourceAttribution (provider, license, source)
│           ├── data-sources.ts             # Data sources catalog types (live providers, static datasets, publications)
│           ├── eco-category.ts             # EcoCategory type + ECO_CATEGORIES const
│           ├── deforestation.ts            # Deforestation wire types (forest area and share by country, tree cover loss by driver, TREE_COVER_LOSS_DRIVER_IDS, `null` = no value)
│           ├── wildfires.ts                # Wildfires wire types (burned area and share by country, weekly curves of the latest year, BURNED_LAND_COVER_IDS, CO2, WILDFIRE_WEEKS, `null` = no value)
│           ├── endangered-species.ts       # Endangered species wire types (IUCN_CATEGORY_CODES, SPECIES_GROUP_IDS, THREATENED_GROUP_IDS; Red List counts per category and group, Living Planet Index by region, threatened species by country, `null` = not reported)
│           ├── energy-sources.ts           # Energy sources wire types (ENERGY_SOURCE_IDS, generation by source, shares derived by the web)
│           ├── global-temperature.ts       # Global temperature wire types (anomaly, baseline, upstream origin)
│           ├── metric-series.ts            # MetricPoint + MetricSeries time-series shapes
│           ├── reforestation.ts            # Reforestation wire types (planted and natural forest area by entity, FRA expansion by period with FOREST_EXPANSION_PERIOD_IDS and no World, mangrove extent, gain and loss, cited figures and the Potapov dataset; `null` = no value)
│           ├── plastic-pollution.ts        # Plastic pollution wire types (OECD use, waste, leakage and outlook by region, Cottom et al. countries; `null` = no value in the countries payload only, the OECD series are dense) and the fate and region constants
│           ├── glacier-melting.ts          # Glacier melting wire types (GlaMBIE global and regional mass change, reference glaciers, sea ice per hemisphere, calendar-day aligned; `null` = no value) and the constants `GLACIER_GT_PER_MM_SEA_LEVEL` and `ICE_TO_WATER_RATIO`
│           ├── ocean-health.ts             # Ocean health wire types (daily SST calendar-day aligned, annual anomaly, heat content per depth and source, sea level per mission, pH; `null` = no value)
│           ├── waste-recycling.ts          # Waste and recycling wire types (treatment and composition groups, `null` = not reported, world summary)
│           └── water-footprint.ts          # Water-footprint product, category and water-type types
├── scripts/                     # Repo scripts: CI helpers, `generate-world-geometry.mjs` (`npm run geo:world`, regenerates apps/web/public/geo/), `generate-air-quality-data.mjs` (`npm run data:air-quality`, regenerates the three bundled air quality datasets; `lib/air-quality-source.mjs` holds `AIR_QUALITY_SOURCES`), `check-air-quality-source.mjs` (run monthly by `.github/workflows/air-quality-data-check.yml`), `generate-waste-recycling-data.mjs` (`npm run data:waste-recycling`, regenerates the bundled World Bank waste dataset from the downloaded workbook; `lib/waste-recycling-source.mjs` holds the source identity `WASTE_SOURCE`), `generate-glacier-melting-data.mjs` (`npm run data:glacier-melting -- <folder> --retrieved YYYY-MM-DD`, regenerates the bundled GlaMBIE dataset from a local copy of the release's `calendar_years` folder; `lib/glacier-melting-source.mjs` holds the source identity `GLAMBIE_SOURCE`), `generate-plastic-pollution-data.mjs` (`npm run data:plastic-pollution`, regenerates the bundled OECD plastics dataset from the six SDMX dataflows; `lib/plastic-pollution-source.mjs` holds the dataflow identities and `lib/plastic-pollution-transform.mjs` the validated transform), `check-plastic-pollution-source.mjs` (run monthly by `.github/workflows/plastic-pollution-data-check.yml`), `check-waste-recycling-source.mjs` (run monthly by `.github/workflows/waste-data-check.yml`, which opens an issue when a new What a Waste edition or a revised workbook appears), `generate-mangroves-data.mjs` (`npm run data:mangroves -- --retrieved YYYY-MM-DD`, regenerates the bundled Global Mangrove Watch dataset from the Mangrove Atlas API, no key; `lib/mangroves-source.mjs` holds the source identity and `lib/mangroves-transform.mjs` the validated transform), `check-mangroves-source.mjs` (run monthly by `.github/workflows/mangrove-data-check.yml`), `generate-reforestation-data.mjs` (`npm run data:reforestation -- --retrieved YYYY-MM-DD`, regenerates the bundled Potapov et al. net tree cover change dataset from the GFW Data API; it reads `GFW_API_KEY` from the environment only, which the user keeps in a local file outside the repository: never committed, never in CI, not an app variable; `lib/reforestation-source.mjs` and `lib/reforestation-transform.mjs`)
├── .nvmrc                       # Node.js v24
├── nx.json                      # NX workspace config (cache, targets)
├── tsconfig.base.json           # Root TS config + path aliases
└── package.json                 # Root workspace (npm workspaces)
```

---

## Common Development Tasks

### Adding a new eco-category module (API)

1. Create `apps/api/src/modules/<category>/` folder
2. Add `<category>.module.ts`, `<category>.controller.ts`, `<category>.service.ts`
3. Import the new module into `AppModule`
4. Write smoke test in `__tests__/<category>/<category>.controller.test.ts`
5. If the module uses external data, decorate a provider with `@DataSourceContributor()` and implement `getDataSources()` to declare its sources — never in the web app or the shared package. Citations of static datasets carry their publication year in parentheses, validated at construction. A dataset the site compiles itself (`water-footprint`) also keeps its own `lastUpdated` by hand (`water-footprint.attribution.ts`), and a test pins it to the SHA-256 of the data file, so a data change cannot ship without reviewing the date.

### Adding an OWID-backed category (end to end)

Start from the generic pieces the OWID-backed categories share instead of copying one of them (`energy-sources` is the example of a composition: stacked area + donut, semantic palette): `buildYearAlignedEntities` / `roundTo` / `latestTimestamp` (`apps/api/src/common/series/`), `buildOwidEnvelope` (`providers/owid/`), `CountryExplorer` + `ChartPanel` + `YearDataTable` + `DataAttribution` + `OriginCredit` + `RenderWhenVisible` + `RankingTable` for a map (`apps/web/src/components/`), `buildDatasetJsonLd` with `buildProviderWork` and `buildOriginWork` for its `isBasedOn` sources (provider and producers, each with its license, which the page's `license` adds up), typed `CreativeWork` so Google does not validate them as Dataset items (`lib/datasetJsonLd.ts`), `isYearAlignedCountryData` (`lib/payloadGuards.ts`) and `fetchProviderPayloadFromBff` (`lib/bffFetch.ts`). A provider-backed category adds these pieces and nothing else:

1. **Shared wire types** in `packages/shared/src/lib/<category>.ts`, exported from the root. Keep the payload compact (year-aligned arrays rather than per-point objects) when it carries many entities.
2. **API module** `apps/api/src/modules/<category>/`: a service on `OwidClient` (explicit `column`, explicit `country` allowlist, a pure exported builder function for the assembly), `registerCategory(category, origins)` on `OwidProviderStatus` in its constructor (the static `DataSourceOrigin` constants of the upstream producers: the same constants feed the catalog and the payload's `data.origin`) and `recordProviderUpdate(...)` after each success — never build the OWID data-source entry in the category module (a second `owid` entry crashes the boot) — a controller documented with `@ApiOkResponse` and `@ApiBadGatewayResponse`, the module importing `OwidModule` and `SnapshotsModule`, and the import in `AppModule`. The service's public method returns `ProviderSnapshotService.resolve(<category slug>, () => this.assemble())` (the assembly stays a private method; `recordProviderUpdate` is called inside it, so only for fresh results) and the controller passes the result's `fetchedAt` and `stale` to `buildOwidEnvelope`. That is the whole resilience story: when OWID fails and a stored snapshot exists, the endpoint answers `200` with `meta.stale: true` and the snapshot's `meta.fetchedAt`; without one it is the `502` below.
3. **Failures are provider errors.** Provider failures extend `ProviderError` (`common/errors/`); the global filter maps any of them to `502` with a constant body, so there is no per-controller mapping. Throw `ProviderDataError` when the provider answers with unusable content. Unexpected errors stay `500`.
4. **API tests** with fixtures captured once from the exact URLs the service uses (never inside a test), the transport stubbed through `OUTBOUND_FETCH`, and no network.
5. **Web side**: `src/lib/<category>.ts` (`server-only`, on `fetchProviderPayloadFromBff` with a shape guard built on `isYearAlignedCountryData`), a content component under `src/components/<category>/` (server-rendered key figures, a client explorer, `SourceAttribution` fed from `meta.source`), a chart option builder on `LazyEChart` (pure, no colors), the skeleton blocks in `CATEGORY_SKELETONS` (`src/lib/categorySkeletons.ts`, client-safe; a test keeps it in sync with the registry), the entry in `CATEGORY_PAGES` through `defineProviderCategoryPage` (`src/lib/categoryPages.tsx`: `provider.name`, optional `provider.freshness` override; this gives the stale notice after 7 days and the unavailable state after 30 days or a provider `502` with no further code; registering a category also removes it from `generateStaticParams`; with every category live the list holds the single `PRERENDER_FALLBACK_SLUG`, see Known Constraints) the live meta description in `src/lib/categoryMetadata.ts` and the home card summary in `LIVE_CATEGORY_SUMMARIES` (`src/lib/liveCategories.ts`, at most 120 characters). The skeleton entry is what makes the category live: it adds the home card and the sitemap entry and removes the placeholder's `noindex`, with no change to the home page.
6. **E2E** in `apps/web/e2e/<category>.spec.ts` against the OWID fixture server (below), plus the axe and SEO specs. Tag as `@smoke` only the render, overflow and main-control checks (see Smoke tagging in Testing Conventions).
7. **Docs**: `docs/design-system.md` when a presentation decision is made, this file's structure tree, and the READMEs.

**No placeholder category is left.** With `reforestation` live every `ECO_CATEGORIES` slug has a registry entry and a skeleton, so no category renders the "coming soon" branch in production. That branch stays in code for a future category and is tested with a test double (a mocked `CATEGORY_PAGES` and `CATEGORY_SKELETONS` that omit one category); E2E specs never reach a placeholder, so a new category added to `ECO_CATEGORIES` before it has data needs its placeholder checks written against a double again, not against a live slug.

**Check the chart before building on it.** Open the chart's default tab (a chart that opens on its map tab ignores `country` unless the request passes `tab: 'chart'`, which silently yields one year per entity), the unit and baseline (verify any baseline against the provider's description, not an assumption), and the upstream licence: the producer of the measurements is declared as an origin (`registerCategory(category, origins)`), served in the payload and credited next to the chart with `OriginCredit` through the `extra` slot of `DataAttribution`, with the notice, citation and disclaimer its license asks for.

**Multi-provider categories use sectioned pages.** `ocean-health` is the first category fed by three providers (Copernicus Climate Pulse, OWID, NOAA LSA). It exposes one endpoint per section (one envelope, `meta.source`, snapshot key and `502` each, built with `buildProviderEnvelope` for the non-OWID providers) and registers through `defineSectionedProviderCategoryPage` (`lib/categoryPages.tsx`): every section has its own `provider` (`name`, optional `freshness`) and `load`, all run concurrently, and `Content` receives one `ProviderPageState` per section and renders each through `ProviderBackedContent` under its own `<h2>`. A provider outage therefore affects only its section. A section whose read fails for another reason (our own BFF) resolves to `{ kind: 'failed' }`, is reported to Sentry (at most once per section every 6 h per server instance, `lib/sectionFailureReporter.ts`; a total failure is reported per request by `onRequestError`, as any thrown render) and renders nothing; only when every section fails does the load throw. A thrown category load is never cached, so the last good page keeps being served (cache `expire` 30 days); with none, `app/[category]/error.tsx` shows the category header and `DataUnavailable` (a `5xx`). A panel that summarises several sections (the key figures) derives each figure from that section's shown payload and leaves it out when the section has none; each section's notice or unavailable state stays in its own slot. Each non-OWID provider is its own module under `apps/api/src/modules/providers/<provider>/` (client, pure parser, status class decorated with `@DataSourceContributor()`, constants with the origin and its notice) and its own `HEAD` health indicator; the page's `Dataset` JSON-LD is built from the sections that are present. Presentation conventions (muted series role, overlay chart, per-section states, date-keyed tables) are in `docs/design-system.md`.

**Health: liveness vs dependencies.** `GET /api/v1/health` is liveness only (the Cloud Run startup probe): it never calls a provider and `HealthController` takes no provider dependency. `GET /api/v1/health/dependencies` runs Terminus indicators against the providers (one indicator per provider, not per category) and answers with Terminus' native body, `200` or `503`.

**Provider snapshots.** `SNAPSHOT_BUCKET` (optional GCS bucket; unset or empty disables persistence, the default for local development and tests) and `SNAPSHOT_PREFIX` (kebab-case, required when the bucket is set; the deploy workflow sets it to `production` or `development`) configure `SnapshotsModule`. The write policy keeps the bucket inside the GCS Always Free tier: a write happens only when the content hash changed or the stored object is 24 h old; `stat` (metadata only) runs at most once per key per process whatever its outcome; a failed write backs the key off for 1 h; the whole persistence step is bounded by one 5 s timeout; and a provider outage with nothing stored costs one read per hour per key; storage failures never change a response or `GET /api/v1/health`. A load has 7 s in total (all its requests and retries) and then counts as a provider failure, so the snapshot normally reaches the web before its 10 s read timeout (a slow bucket can exceed it). The first request of a key in a process reads the store once (warm start): a snapshot up to 7 days old is served as fresh while the provider refreshes in the background, an older one only stays in memory for a provider failure. This keeps a cold start from adding a provider wait on top of a boot that already takes most of the time. No test may reach GCP: tests use a stub `SnapshotStore` (`apps/api/__tests__/common/snapshots/stub-snapshot-store.ts`). The bucket is created once from `docs/deploy/cloud-run.md` (section 22).

**E2E never reaches live providers.** The webServer wrapper (`apps/web/e2e/run-dev-servers.ts`) starts one local fixture server for every provider (`e2e/utils/owid-fixture-server.ts`, committed trimmed fixtures in `e2e/fixtures/owid/` (the query string is ignored: a fixture CSV holds exactly the entities the page needs), `e2e/fixtures/copernicus/`, `e2e/fixtures/noaa-lsa/`, `e2e/fixtures/world-bank/`, `e2e/fixtures/gbif/`, `e2e/fixtures/wgms/`, `e2e/fixtures/nsidc/` and `e2e/fixtures/faostat/` (a trimmed real zip with the two inner files the parser reads), each folder with a README of its capture date, URLs and hand edits; port in `e2e/utils/api-env.ts`) and starts the API with `OWID_GRAPHER_BASE_URL` / `OWID_API_BASE_URL`, `COPERNICUS_CLIMATE_PULSE_BASE_URL`, `NOAA_LSA_BASE_URL`, `GBIF_BASE_URL`, `WORLD_BANK_BASE_URL`, `WGMS_BASE_URL`, `NSIDC_BASE_URL` and `FAOSTAT_BULK_BASE_URL` pointing at it (routes `/grapher`, `/v1`, `/copernicus`, `/noaa-lsa`, `/gbif`, `/world-bank`, `/wgms`, `/nsidc` and `/faostat`; `HEAD` answers like `GET`). GBIF is the one route whose answer depends on the query string: the fixture is chosen by the sorted set of `highertaxonKey` values of the request (none is the overall query). The mangrove data is a bundled file, so it has no fixture, route or base URL. A new OWID-backed category adds its chart CSVs and indicator metadata there; a new provider adds its folder, its route and its base URL. Verify against the real provider manually. The two plastic pollution OWID charts (`plastic-pollution`, `plastic-waste-vs-pollution`) are copies of the API test fixtures (243 real 2020 entities, enough for the API's 150-country check); the query string, including `tab`, is ignored.

### Logging (API)

API code logs through the Nest `Logger` API (`new Logger(Context)`), which `main.ts` routes to pino (`nestjs-pino`, JSON to stdout, Cloud Logging format); never `console.*` in `apps/api/src`. Exceptions with stacks are logged only by `AllExceptionsFilter` (one `ERROR` entry per 5xx, stack in `message` so Error Reporting groups it); pino-http's completion line is silenced for 5xx for that reason. Never log headers, bodies or credentials. Jest runs with `LOG_LEVEL` defaulting to `silent`; tests that assert log output build the captured-stream module from `__tests__/common/logging/logging-harness.ts` once per test file (nestjs-pino keeps one root logger per module registry).

### Error tracking (Sentry)

Sentry reports unexpected errors in addition to the logs above (setup and alerts in [`docs/deploy/sentry.md`](./docs/deploy/sentry.md)). Errors only: no tracing, profiling, replay or PII.

- **API: `AllExceptionsFilter` is the single capture point of 5xx** (never a 4xx), after its log entry, throttled in memory per event group (`provider-unavailable:<snapshot key>` once per 6 h, any other `name: message` once per 5 min) and followed by a bounded `flush(2000)`. The only other capture is `ProviderFallbackReporter`, called by `ProviderSnapshotService` when a snapshot hides a provider failure (a `200`): one issue per snapshot key, once per 6 h. A cold start's background refresh that times out (`OutboundTimeoutError`) is only logged: it runs after the response on a throttled CPU, so its timers fire late; the key's next request in that instance reports a real outage (at worst, once the snapshot leaves the 7-day warm start window). Sentry only emails for high priority issues, so the level says who lost data: a `502` without a snapshot (`ProviderUnavailableError`, fingerprint per key) and a web section without data (`section-data-missing` per section, tagged `cause`) are `error`; a failure covered by a snapshot is `warning`. Provider request attempts (failed, recovered, slower than 3 s) are logged by `OutboundHttpClient` to Cloud Logging only. Never add `SentryModule`, `SentryGlobalFilter` or `@SentryExceptionCaptured`: that would double-capture.
- `src/instrument.ts` must stay the **first import** of `main.ts` and reads `process.env` directly (the documented exception to `AppConfigService`). The Dockerfile `CMD` runs `node --enable-source-maps --trace-warnings`: the first flag is what makes stacks show TypeScript paths, the second gives process warnings (`MaxListenersExceededWarning`) their stack (`process.setSourceMapsEnabled` from code does not work on the single webpack bundle).
- **Web:** server errors go through `instrumentation.ts` (`onRequestError`); `error.tsx` and `global-error.tsx` capture only errors without a `digest` (an error with a digest was already reported by the server). The root layout has no `Sentry.ErrorBoundary`.
- **A DSN unset means disabled.** Jest and E2E never set one (`jest.setup.ts` deletes it; the E2E wrapper passes empty DSNs). DSNs are repository/Vercel variables, never committed. The API has no Sentry auth token; only the Vercel web build has `SENTRY_AUTH_TOKEN`.

### Web analytics

Vercel Web Analytics and Speed Insights (`@vercel/analytics`, `@vercel/speed-insights`, pinned in `apps/web` only) render from the root layout only when `analyticsEnabled()` is true, that is on a Vercel production deployment (`VERCEL_ENV === 'production'`); previews, local runs, Jest and E2E render neither. Speed Insights is sampled at `0.5`.

- Cookieless, nothing stored on the device for measurement, so there is no consent banner. The CSP is unchanged: both scripts and beacons are same-origin (`/_vercel/*`) and covered by `'self'`; never add a Vercel host to `contentSecurityPolicy.ts`.
- `jest.setup.ts` deletes `VERCEL_ENV` so a developer's shell cannot leak it into tests.
- The static `/privacy/` page (footer link only, never in the navigation) describes what is collected. Update it, and bump `PRIVACY_LAST_UPDATED` in `apps/web/src/lib/privacyPolicy.ts`, whenever a collector, cookie or storage is added. Dashboard steps and quotas: [`docs/deploy/vercel.md`](./docs/deploy/vercel.md).

### Adding a new shared type

1. Create the type file in `packages/shared/src/lib/`
2. Export it from `packages/shared/src/index.ts`
3. Both apps can now import from `@eco-metrics/shared`

### Running only affected projects

```bash
npx nx affected --target=test
npx nx affected --target=build
```

---

## Linting & Type Checking

```bash
# Lint all
npm run lint

# Type check (covers the test files too; the build does not)
npm run typecheck

# Format check
npm run format:check

```

Pre-PR checklist: `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test` and the E2E scope defined in "Local test runs" (Testing Conventions) must all pass with zero errors. CI runs the full E2E suite and must be green before merging.

---

## Dependency Management

- **Always pin exact versions** — never use `^` or `~` in `package.json`. Use `npm install --save-exact` or manually set the exact version.
- **Use the latest compatible version** when adding or updating a package — check for peer dependency constraints before upgrading across major versions.
- **`@types/node` must match the runtime** — the project uses Node 24 LTS, so always use `@types/node@24.x`.
- **Install dependencies in the correct scope** — never install a dependency at the monorepo root unless it is shared across multiple apps/packages. Check which project actually needs the dependency:
  - `apps/api/`-only deps (e.g., `@nestjs/*`, `helmet`) → install in `apps/api/package.json`
  - `apps/web/`-only deps (e.g., `next`, `react`) → install in `apps/web/package.json`
  - `packages/shared/`-only deps → install in `packages/shared/package.json`
  - Shared dev tooling (e.g., `eslint`, `prettier`, `nx`, `typescript`) → root `package.json`
  - When in doubt, ask before installing.
- **`legacy-peer-deps=true` in `.npmrc` is required** because `eslint-plugin-jsx-a11y@6.10.2` does not declare ESLint 10 in its peer dependencies. Remove it only when a jsx-a11y release adds ESLint 10 support (tracked as I03 in ROADMAP.md).
- **Dependabot alerts are enabled** (repository Security tab) for known vulnerabilities in the manifests. Automated security-fix PRs are **disabled** on purpose: GitHub always opens them against `main`, which only receives PRs from `develop`. Apply alert fixes manually on `develop`. Routine version updates (base image digest, GitHub Actions, npm packages) come as weekly `chore(deps)` PRs against `develop` (`.github/dependabot.yml`). The `npm` entry runs on Wednesday from the root (the single lockfile covers every workspace) with `versioning-strategy: increase`, so pins stay exact: minors and patches arrive in one grouped PR (`minor-and-patch`, which leaves out `@playwright/test`: its version must equal the container tag in `ci.yml`, so it arrives alone and the `Verify Playwright image matches @playwright/test` step names the tag); majors arrive one PR per package, except the lockstep families `@sentry/*` and `@commitlint/*`, grouped per family. Core toolchain majors (NX, Next.js, NestJS, React, TypeScript, ESLint, Jest; `@nestjs/*` covers the whole scope, including independently versioned packages such as `@nestjs/throttler`) arrive in `toolchain-*` groups and are marked `spec-required` and commented by `dependabot-spec-required.yml`: do not merge them from the Dependabot PR, open an OpenSpec change for the upgrade and close the PR once that upgrade lands on `develop`. Updates known to be blocked are listed under `ignore` in the `npm` entry, each with a comment saying why and when to remove it: majors of `@types/node` (it must match Node 24), `semantic-release`, `@semantic-release/*`, `conventional-changelog-conventionalcommits` and `keyv`, `typescript` 7 and later (the only version-range entry, `versions: ['>= 7.0.0']`: Nx does not support it yet, so TypeScript 6 still arrives in the `toolchain-typescript` group), and minors and patches of `@sentry/*` (held at 11.16.0). Unblocking one means deleting its entry and verifying the PR that follows (for Sentry, measure the client bundle). Keep ignores in the file, never as `@dependabot ignore` comments, so they stay versioned and visible.
- To update a package: check `npm outdated`, verify compatibility, install with `--save-exact`, then run `npm run build` and `npm run test` before committing.

## Documentation Maintenance

- **Keep README.md tech stack versions up to date** — when upgrading major dependencies (NX, Next.js, NestJS, React, TypeScript, etc.), update the version table in `README.md` immediately.
- **Keep `docs/architecture.md` in sync** — when a change adds, removes or rewires a category module, a provider client or a bundled dataset, update its Mermaid diagram in the same change.
- **Update AGENTS.md when conventions change** — if a new architectural pattern, testing rule, or workflow is established, document it here.
- **Sync changes across related docs** — if you modify environment variables, update both the example files (`.env.example`) and the Environment Variables section in `README.md`.
- **Keep ROADMAP.md sequence continuous** — when a roadmap item is completed (or removed), delete its block and renumber all subsequent `Pxx`/`Dxx`/`Ixx` IDs so the sequence has no gaps, updating every cross-reference in the document (status table, Plan de Acción, other items' references). Historical archives under `openspec/changes/archive/` keep their old IDs intentionally — do not rewrite history.
- **OpenSpec artifacts never reference ROADMAP item IDs** — proposals, designs, tasks and specs describe roadmap items by content, not by `Pxx`/`Dxx`/`Ixx` ID, because IDs are renumbered whenever an item closes. Archived changes stay untouched.

---

## Engineering Principles

- **Choose the best solution, not the first that works.** When there is more than one reasonable approach, compare them on correctness, fit with the patterns already in this repo, simplicity and maintenance cost, and say in a sentence why the best one wins. Who makes the final choice depends on "Who decides" below. Prefer idiomatic, well-established patterns over clever or novel ones.
- **Leave the code clean.** Look for an existing helper, component or type to reuse before writing a new one. Give each unit one responsibility and a name that says what it does. Leave no dead code, duplicated logic, commented-out code or debugging leftovers; comments explain why, not what. When the clean solution needs a restructure of the code being changed, do it; report unrelated problems instead of fixing them in the same change.
- **If it feels hacky, it probably is.** Look for the clean solution first. If only a workaround is left, stop and ask before using one that suppresses an error, weakens a test, check or threshold, or changes a contract; any other workaround needs a comment saying why it is there and a mention in the summary.
- **Correctness over convenience.** Never silence, suppress, or work around an error/warning without understanding and fixing the root cause.
- **Who decides.** The user is a developer and makes the important decisions, technical ones included; the AI proposes and debates them.
  - **Important, the user decides:** anything that changes product behavior or a contract (API, shared types); affects the whole site or several modules (architecture, rendering, caching, shared components or helpers); affects the time or reliability of tests (E2E above all), CI, builds or deploys; reaches beyond end users (developer workflow, infrastructure, observability, security, cost); adds, replaces or removes a dependency or tool; or is hard to undo. Before writing it into a spec or into code, present the realistic alternatives with their tradeoffs and a recommendation, then **stop and wait for the choice**. Expect a discussion: answer objections on their merits instead of just giving in.
  - **Simple, the AI decides:** choices local to the code being changed and easy to reverse (naming, internal structure, which existing helper to use, routine fixes). Decide with the criteria above and mention it only if it is not obvious.
  - Skip the question when the user already chose or an approved spec settles it. When unsure which kind a decision is, treat it as important. Group related decisions into one round of questions.
  - A subagent cannot ask the user: it stops and returns the open decision, with alternatives and a recommendation, to the orchestrator, who asks.

## SEO Guidelines

- **Always apply SEO best practices** — use semantic HTML, descriptive `<title>` tags, `<meta name="description">`, Open Graph tags, and structured data where appropriate.
- **All navigable URLs must end with a trailing slash** — e.g., `/air-quality/` not `/air-quality`. This enforces a canonical URL format and avoids duplicate-content issues.
- **Respect URL hierarchy** — URL paths must reflect the content structure (e.g., `/category/subcategory/`). Never flatten hierarchies or create inconsistent nesting.
- **Canonical URLs** — always declare a canonical `<link>` when content is accessible via multiple paths.
- **No mixed slash patterns** — internal links, redirects, and sitemap entries must all use the same trailing-slash convention (with slash).

---

## Working with Nx

- Run tasks through Nx (`npm run <script>`, or `npx nx run`, `run-many`, `affected`), not the underlying tool: that is what gives caching and the right task order.
- Inspect the workspace with `npx nx show projects` and `npx nx show project <name> --json`.
- Check `--help` before using a flag you are not sure of.
- To scaffold, list the generators with `npx nx list <plugin>`, read the options with `npx nx g <plugin>:<generator> --help`, preview with `--dry-run`, and make the result match the conventions here.

---

## AI Agent Model Configuration

- **Claude Code** (in use): each subagent's model is the `model` field of its file in `.claude/agents/`.
- **opencode** (kept available, not in daily use; `.opencode/` may lag behind `.claude/`). These notes apply only when running in opencode:
  - Models live in `opencode.json` under `agent`, never in `.opencode/agents/*.md`. Change them there only to set a new team default. For a personal override, which wins over the project config: `OPENCODE_CONFIG_CONTENT='{"agent":{"coder":{"model":"<provider>/<model>"}}}' opencode`.
  - The Nx MCP server (`opencode.json`) and the `nx-*` skills (`.opencode/skills/`) are available there: use them to explore the workspace and scaffold.
  - If a turn fails with "This model does not support assistant message prefill", the output was cut off by its size: write files with the `write`/`edit` tools instead of heredocs, and split the work into fewer file writes per turn.

---

## AI Orchestrator — Known Constraints

> These notes are for the AI agent running this project, not for human developers.

### Commit & push rules (STRICT)

The user must **explicitly authorize** every `git commit` and every `git push`. These are non-negotiable hard stops:

1. **Never commit without an explicit user request** — completing all tasks and passing all tests is NOT sufficient; always pause and wait.
2. **Never push without an explicit user request** — not even after a commit. Each is a separate authorization.
3. **Run `git pull` (default merge) before every push** — the remote may have new release tags between local pushes.
   Prefer merge over rebase to avoid rewriting commit SHAs, which breaks Vercel deployments and can drop merge-commit content.
4. When the user says "commitea y pushea" or similar, treat that as authorization for both in sequence — but do not auto-push on future tasks.

### Push workflow — husky pre-push hook & local E2E

- `.husky/pre-push` blocks direct pushes to `main` and runs `npx nx affected --target=test --base=origin/develop` (fast, NX-cached). E2E is not push-time: CI runs the full suite on every push, split across 4 shards; locally run the scope defined in "Local test runs" (deterministic — the webServer wrapper brings up both servers and cleans up their process trees).
- E2E warm-up: `next dev` compiles a page on its first request, and each CI shard starts its own server. The readiness URL is a category page, so the `[category]` route is compiled before Playwright starts, and `e2e/global-setup.ts` renders every live page and `/data-sources/` once before the first test. Without it, a shard whose first visit to a page is a client navigation waits for the compilation inside a 5 s assertion. It is best effort and never fails the run.
- E2E workers (`apps/web/playwright.config.ts`): locally 2, because every worker competes with `next dev` compiling pages on demand and Playwright's default (half the cores) makes `page.goto` time out and starves the machine; in CI, Playwright's default (half the runner's vCPUs, per shard). `E2E_WORKERS` overrides both (a number or a percentage, e.g. `E2E_WORKERS=100%`).
- SSH keep-alive hygiene: set `ServerAliveInterval` for your GitHub SSH host in `~/.ssh/config` so long pushes don't die with `Connection closed by remote host`.
- If you start dev servers manually: `next dev` spawns a `next-server` worker that survives its parent and holds `:3000` — kill it by PID (`ss -tlnp | grep :3000`), never `pkill -f` with a self-matching pattern.

### Category pages must not stream their data

`[category]/page.tsx` uses `ensureStatic = 'navigation'` and has no `loading.tsx` or `<Suspense>` around its data, on purpose: React outlines any boundary over 12.8 KB into `<div hidden>` after the footer, so crawlers would not get the content in the visible document. Pending feedback lives on the client (`PendingNavigationProvider`, `NavigationContent`). Links that lead to a category use `NavigationLink`, and `<main>` exists only in the root layout: pages render a `<div>` with `pt-header` (the mobile header plus the top safe area). The same absence of a boundary means a `notFound()` raised while rendering gets an empty `<body>`, so the rewrite in `next.config.ts`, built from `ECO_CATEGORIES`, sends unknown slugs to an unmatched path before they reach `[category]`. The rewrite (`buildUnknownCategoryRewrite`, `lib/unknownCategoryRewrite.ts`) carries `missing` on the `rsc` header so it applies to documents only: on Vercel the RSC request of an on-demand category is routed as `/<slug>.rsc`, which the slug pattern matches, and without the guard every prefetch and client navigation to a live category got a 404; local servers cannot reproduce it. Percent-encoded unknown slugs and valid categories in another case skip it and still get a real 404 from the page, with the empty `<body>`. `generateStaticParams` returns the slugs without a registry entry; Next with Cache Components rejects an empty list, so when every category is live it returns `[{ category: PRERENDER_FALLBACK_SLUG }]` (`__fallback__`, `lib/prerenderFallback.ts`, not an `EcoCategory`), which the page answers with `notFound()` before any BFF call, so `next build` never depends on the API; real requests never reach it and the sitemap never lists it.

### Next's fetch Data Cache outlives deployments and holds old BFF contracts

The web reads the BFF with `next: { revalidate: 86400 }`, under the `use cache` of `loadCategoryData`, which is in-memory on serverless and declares the lifetime with `cacheLife`. The Data Cache is what persists across deployments and dev restarts (`apps/web/.next/dev/cache/fetch-cache` locally), so after a BFF payload contract change cached responses can fail the new strict payload guard on both attempts and the page throws ("BFF payload does not match the expected response shape"). `fetchEnvelopeFromBff` heals this: a shape mismatch makes the retry use `cache: 'no-store'`. Still: deploy the API before the web for every payload change, and if a dev server misbehaves after a contract change, deleting `.next/dev/cache` is safe. A stale-snapshot payload (`meta.stale: true`) is a normal `200` and is cached like any other, so after the provider recovers the notice can linger for up to one more revalidation window; only a provider `502` is kept off the 24 h slot (`fetchProviderPayloadFromBff` retries it with `revalidate: 300`). `bffFetch` correlates with the API logs through a fresh W3C `traceparent` per attempt (the API logs its trace id as `requestId`), never a custom header such as `X-Request-ID`: Next leaves only `traceparent` and `tracestate` out of the fetch Data Cache key, so a per-request custom header would make every read a cache miss and defeat `revalidate`.
