## 1. Reference before the change

- [x] 1.1 With the current code, save outside the repository the HTML of the five tables in every variant listed in the design
- [x] 1.2 With the current code, save screenshots of the five open tables at 360 px and 1280 px, in light and dark themes

## 2. Shared component

- [x] 2.1 Export `SortOrder` from `apps/web/src/components/SortHeader.tsx` and create `apps/web/src/components/RankingTable.tsx` with the API of the design
- [x] 2.2 Add `apps/web/__tests__/components/RankingTable.test.tsx`, covering every scenario of the `ranking-table` spec and every optional prop
- [x] 2.3 Run the typecheck and the new tests

## 3. The five tables

- [x] 3.1 Rewrite `BurnedAreaRankingTable` and `AirRankingTable` on `RankingTable`, keeping their props
- [x] 3.2 Rewrite `Co2RankingTable` and `ForestRankingTable`, keeping their props and the exported `rankingThresholdNote`
- [x] 3.3 Rewrite `ThreatenedRankingTable`, keeping its props, its minimum width and its note
- [x] 3.4 Run the typecheck and the existing tests of the five pages, without editing them
- [x] 3.5 Compare the HTML and the screenshots with the reference, and review every difference

## 4. Documentation

- [x] 4.1 `docs/design-system.md`: name the shared component in the map rules, and correct the sentence about `aria-current`
- [x] 4.2 `AGENTS.md` and `apps/web/README.md`: add `RankingTable` where shared components are listed, and use it in the guide for adding a category

## 5. Close

- [x] 5.1 Run the gates: format, lint, typecheck, build and unit tests with coverage
- [x] 5.2 Run the complete E2E suite in every project, because the component is shared by five pages
- [x] 5.3 Reviewer audit, then archive the change
