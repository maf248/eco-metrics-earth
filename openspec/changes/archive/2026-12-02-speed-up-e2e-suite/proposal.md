## Why

A full local E2E run on `chromium-desktop` takes about 6 minutes with 3 workers. One check takes about a fifth of its test time:

- The skeleton alignment check of `category-navigation.spec.ts` runs 48 tests (8 categories × 6 widths), about 160 s in total. Three of the widths (360, 390, 430 px) are below the first breakpoint (`sm`, 640 px) and get the same CSS. Each test also holds the navigation payload for a fixed 1.5 s, longer than the measurement needs.

## What Changes

- The skeleton alignment check runs at one width per layout: 360, 768, 1024 and 1280 px.
- It also covers `waste-recycling`, the one live category with skeletons it left out: 9 categories × 4 widths, 36 tests instead of 48.
- The skeleton alignment tests hold the navigation payload until the skeleton is measured, then release it, with a time cap, instead of waiting a fixed 1.5 s.
- The skeleton alignment tests activate the category link with the keyboard: on phones the dev server's indicator covers `Waste & Recycling`, the first item of the bottom navigation.
- The `waste-recycling` key figures skeleton uses the real sentences with zeros in place of the values. Its paraphrased sample copy wrapped differently at 1024 px and placed the map skeleton 39 px below the map, beyond the 28 px tolerance. It still holds no data, as an existing unit test requires. This is the only change to application code.
- The accessibility audit waits up to 15 s, instead of 5 s, for the brand to finish typing: on a cold dev server the first audited page (`waste-recycling`) hydrated too late and failed twice.

## Non-Goals

- Only the 390 and 430 px tests are removed (16 tests). No assertion is weakened: the drift tolerance (28 px) stays.
- No other change to application code: the `waste-recycling` map is located by its accessible region name.
- No change to the CI workflow, the Playwright configuration, the shard count, the worker defaults, the trace settings or the dev server lifecycle. Tests of one file already run in parallel: `nxE2EPreset` sets `fullyParallel: true`.
- The accessibility spec is not regrouped.
- The other navigation tests keep the fixed delay: they check behavior that depends on a slow navigation (progress bar, header timing).

## Capabilities

### New Capabilities

- `e2e-suite-efficiency`: how the skeleton alignment check samples widths and holds the navigation payload.

## Impact

`apps/web/e2e/category-navigation.spec.ts`, one wait in `apps/web/e2e/a11y.spec.ts`, and the `waste-recycling` entry of `apps/web/src/lib/categorySkeletons.ts` (sample copy only, rendered as bars). CI runs 12 fewer tests, and the skeleton alignment tests no longer wait a fixed 1.5 s.
