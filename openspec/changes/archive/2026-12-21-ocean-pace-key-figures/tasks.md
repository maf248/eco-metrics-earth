# Tasks

## 1. Derivations

- [x] 1.1 `deriveSeaLevelPace`: both ten-year paces and the acceleration, `undefined` when the claim does not hold; unit tests, including missing years, overlap and no acceleration
- [x] 1.2 `deriveOceanHeatPace`: NOAA 0–2000 m, split in 2005, whole multiple and record year, `undefined` when the claim does not hold; unit tests

## 2. Page

- [x] 2.1 Two new figures in `OceanKeyFigures` in the specified order, with notes, sources and the hidden text for the arrow; shared unit fixtures with enough years for both figures; update the figure counts in `OceanKeyFigures.test.tsx` and `categoryPages.test.tsx`
- [x] 2.2 One sentence in `OceanSeaLevelSection` and one in `OceanHeatContentSection`; unit tests
- [x] 2.3 Loading skeleton with six figures

## 3. E2E

- [x] 3.1 Replace the trimmed sea level fixture with the complete NOAA file and update its README; expect the five missions in the legend; an API unit test covers a mission without values (add it if missing)
- [x] 3.2 Assert both figures and both sentences in `ocean-health.spec.ts`; check at 360 px and 640 px that no value overflows its figure

## 4. Close

- [x] 4.1 `docs/design-system.md` (short values, conditional figures, several figures per section) and `docs/data-sources/ocean-health.md` (metrics derived by the site, five-year averages before 2005)
- [x] 4.2 `ROADMAP.md`: remove the completed item and renumber
- [x] 4.3 Gates: format, lint, typecheck, build, unit tests, `ocean-health` E2E and its `@smoke` tests in every project
- [x] 4.4 Reviewer audit and archive the change
