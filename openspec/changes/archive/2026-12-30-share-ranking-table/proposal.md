## Why

Five pages show a table of places ranked next to a map: CO2 Emissions, Deforestation, Endangered Species, Air Quality and Wildfires. Each one is its own component of 127 to 176 lines (754 in total), and most of those lines are copies: the disclosure, the scroll region, the sticky header, the rank and place cells, the selected row and the code that keeps it in view.

An accessibility or layout fix has to be repeated five times, and each new category with a map adds another copy. No behavior is wrong today; this is maintenance work.

## What Changes

- A shared `RankingTable` component holds everything the five tables have in common.
- Each page keeps its own small table component, with only what is specific to it: texts, columns, number formats and notes. The maps and pages that use them do not change.
- **Visitors see no change**: same texts, columns, order, colors, sizes, keyboard use and screen reader names.
- The shared behavior gets its own spec and its own tests.
- `docs/design-system.md` says that only the CO2 ranking marks the selected row with `aria-current`; all five do, so the sentence is corrected.

## Capabilities

### New Capabilities

- `ranking-table`: the behavior shared by the ranking tables that accompany a map (selection, sorting, scroll, missing values and accessible names).

### Modified Capabilities

None. The requirements of the five pages stay as they are.

## Non-Goals

- No visual, text or data change, and no change to the ranking rules in `lib/`.
- Not included: the rankings of Plastic Pollution, Reforestation, Glacier Melting and Waste & Recycling, and the Water Footprint table. The first and the fourth accompany a map but work differently (no selection; search, readings with a year and notes); the others have no map.
- Not merging the types for the sort order that each `lib/` file declares.
- No new dependency.

## Impact

- Web: new `apps/web/src/components/RankingTable.tsx`; `Co2RankingTable`, `ForestRankingTable`, `ThreatenedRankingTable`, `AirRankingTable` and `BurnedAreaRankingTable` rewritten on top of it.
- Tests: new `RankingTable.test.tsx`; the existing unit and E2E tests of the five pages stay unedited, as proof that nothing changed.
- Docs: `docs/design-system.md`, `AGENTS.md` and `apps/web/README.md` where they list shared components.
- API and shared types: none.
