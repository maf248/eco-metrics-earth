## Context

The five tables were compared line by line. The structure and the classes are the same. These are the only differences:

| Difference                  | CO2                     | Deforestation     | Endangered Species       | Air Quality                 | Wildfires      |
| --------------------------- | ----------------------- | ----------------- | ------------------------ | --------------------------- | -------------- |
| Header of the name column   | Country                 | Country           | Country                  | Place                       | Place          |
| Value columns               | 2 sortable              | 2 sortable        | 5 sortable               | 1 sortable, 1 plain (PM2.5) | 1 sortable     |
| Content of a column header  | label and unit (`abbr`) | label and unit    | label                    | label                       | label          |
| First press on a new column | highest first           | lowest first      | highest first            | not applicable              | not applicable |
| Name of the scroll region   | "... in {year}"         | the caption       | the caption              | the caption                 | the caption    |
| Minimum table width         | none                    | none              | `min-w-xl`               | none                        | none           |
| Note under the table        | none                    | ranking threshold | what a dash means        | none                        | none           |
| Place of a row              | `entity`                | `entity`          | `country`, flag computed | `place`                     | `entity`       |

Air Quality and Wildfires also order some padding classes differently, with the same result on screen.

## Goals / Non-Goals

**Goals:** one implementation of the shared parts; identical result for visitors; an API that is easy to read from a page's table.

**Non-Goals:** covering tables with another design, moving ranking logic out of `lib/`.

## Decisions

### 1. A component configured by columns

| Option                                                    | Result                                                                                                        |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **A. `RankingTable` with a list of columns (chosen)**     | All the shared markup in one place; each page declares its columns. Same style as the existing `RowDataTable` |
| B. A hook for the scroll and small header and row pieces  | Removes less: every table still assembles the same markup                                                     |
| C. Extend `RowDataTable`                                  | Mixes two kinds of table: that one has no selection, ranks, flags or sorting                                  |
| D. Replace the five components with one used by the pages | Moves texts and formats into the maps, and their tests would have to change                                   |

### 2. Component API

```tsx
interface RankingColumn<Row, Key extends string> {
  key: Key;
  header: ReactNode;
  /** Text of the cell; `null` prints an em dash. */
  format: (row: Row) => string | null;
  /** `false` for a column that only informs; sortable when omitted. */
  sortable?: boolean;
}

interface RankingTableProps<Row extends { rank: number | null }, Key extends string> {
  rows: readonly Row[];
  columns: readonly RankingColumn<Row, Key>[];
  /** The place a row is about. */
  placeOf: (row: Row) => { code: string; name: string; iso2: string | null };
  placeHeader: 'Country' | 'Place';
  sort: { key: Key; order: SortOrder };
  onSortChange: (sort: { key: Key; order: SortOrder }) => void;
  /** Order of the first press on an inactive column; highest first when omitted. */
  firstOrder?: SortOrder;
  selectedCode: string | null;
  onSelect: (code: string) => void;
  caption: string;
  /** Name of the scroll region; the caption when omitted. */
  regionLabel?: string;
  srLabel: string;
  /** Prefix of the test ids: `<testId>-region` and `<testId>-note`. */
  testId: string;
  /** For many columns: gives the table a minimum width, so its region scrolls sideways. */
  wide?: boolean;
  /** Said under the table. */
  note?: string;
}
```

- `format`, `wide` and `note` are the names that `RowDataTable` and `YearDataTable` already use.
- The five pairs of test ids already follow the `<name>-region` and `<name>-note` pattern, so one prefix is enough and no id changes.
- `SortOrder` is exported from `SortHeader.tsx`, which already declares it. The types in `lib/` are compatible with it.
- Reused as they are: `DataTableDisclosure`, `ScrollRegion`, `SortHeader`, `CountryFlag` and `scrollRowIntoRegion`.
- The label with its unit below stays in the CO2 and Deforestation tables: only they use it, and CO2 needs `<abbr>`.

### 3. The page tables stay, with the same props

`Co2RankingTable` and the other four keep their names, files and props, so the maps and the existing tests are not edited. `rankingThresholdNote` stays exported from `ForestRankingTable`.

### 4. When the selected row is brought into view

Today each table does it when the selection, the measure, the year or the order changes. The shared component uses the selected code, the caption, the sort column and the order: every caption contains the measure and the year of its table. It does not depend on `rows`, because a new array with the same content would move the scroll while the visitor reads.

### 5. How "no change" is proven

1. Before editing, save the HTML that the five tables produce with the same data, in their variants (each measure and order, with and without a selection, missing values). Compare it after the change. Only the order or redundancy of padding classes may differ, and each difference is reviewed.
2. Compare screenshots of the five open tables, before and after, at 360 px and 1280 px in light and dark themes. Two runs of the old code give the noise level; the change must not go above it.
3. The existing unit and E2E tests pass without edits.

The saved HTML and the screenshots are temporary and are not committed.

## Risks / Trade-offs

- **One mistake now affects five pages.** That is the cost of sharing; it is covered by the tests of the component and of each page.
- **The component could grow with options.** Each optional prop above covers a difference that exists today. A table with another design should not be forced into it.

## Migration Plan

One refactor, without intermediate states. Rollback: revert the commit.

## Open Questions

None.
