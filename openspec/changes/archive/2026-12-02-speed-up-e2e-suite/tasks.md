## 1. Baseline

- [x] 1.1 Measure the full `chromium-desktop` run twice with `E2E_WORKERS=3`, `--trace=off` and `--skipNxCache`, and record the time of the skeleton alignment tests

## 2. Skeleton alignment

- [x] 2.1 Reduce the widths of the skeleton alignment loop to 360, 768, 1024 and 1280
- [x] 2.2 Add a helper that holds the navigation payload until released or for at most 10 s, and use it only in the skeleton alignment tests
- [x] 2.3 Add `waste-recycling` to the check, locating its map by the region name, as `air-quality` is located by its card
- [x] 2.4 Check with `--list` that there are 36 skeleton alignment tests
- [x] 2.5 Run `category-navigation.spec.ts` on `chromium-desktop` twice (its tests are not `@smoke`, so no other project runs them)
- [x] 2.6 With a temporary local edit that is not kept, point one test at a skeleton test id that does not exist and check that it fails on the visibility assertion in about 5 s

## 3. Accessibility audit

- [x] 3.1 Wait up to 15 s for the brand text in `analyzeSettled` of `a11y.spec.ts`, and run the spec

## 4. Gates

- [x] 4.1 Measure again as in 1.1 (it is also the full `chromium-desktop` E2E gate) and record both measurements in `design.md`
- [x] 4.2 `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run test`
