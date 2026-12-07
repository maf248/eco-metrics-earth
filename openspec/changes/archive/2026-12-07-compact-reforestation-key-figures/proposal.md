# Proposal

## Why

On `/reforestation/` two key figure values wrap to two lines ("6.78 vs 10.9 Mha a year", "252 of
about 1,000 Mha (25%)") and the cited FAO FRA credit under the first figure is a six-line
paragraph (citation, notice, no-endorsement disclaimer). The strip looks uneven and the loading
skeleton mirrors the same shape. The user asked to shorten it or move the long attribution into a
disclosure.

## Goals

- Every key figure value fits on one line in the two-column strip at desktop widths and does not
  overflow at 360 px: the expansion value drops its unit tail ("6.78 vs 10.9 Mha", the
  "a year" moves to the first line) and the restoration value becomes the documented share
  ("25%"), with the absolute numbers in a line.
- The cited FRA figure keeps a visible one-line source with the license name linked, and its full
  `OriginCredit` moves into a collapsed native disclosure "Citation and terms" right under it.
- The reforestation loading skeleton mirrors the new strip, so the swap stays aligned.
- The satellite tree cover chart labels each bar with its signed net value, and its tooltip uses
  one unit (million hectares), so it reads without hovering (user feedback, mobile).

## Non-Goals

- No labels on the mangrove gain/loss chart (too many columns; the table gives the values).
- No change to the planted and carbon figures, their labels, lines, methods or sources.
- No change to the order or number of figures, or to which section feeds which figure.
- No change to `OriginCredit` content, the origin payloads, the API or `@eco-metrics/shared`.
- No change to the section credits (`forest-expansion-origin`, `forest-composition-origin`) or
  to any other category.
- No new shared disclosure component and no change to `DataTableDisclosure`.
- No new dependency, design token or theme change.

## Impact

- `apps/web/src/lib/reforestationKeyFigures.ts`: expansion and restoration texts.
- `apps/web/src/components/reforestation/ReforestationKeyFigures.tsx`: source line with the
  linked license and the "Citation and terms" disclosure.
- `apps/web/src/lib/categorySkeletons.ts` and `CategoryDataSkeleton.tsx`: the reforestation
  entry; the `wrapValues` and `credit` options are replaced by a one-line `disclosure` option.
- Unit tests, `apps/web/e2e/reforestation.spec.ts`, and a note in `docs/design-system.md`.
- `apps/web/src/lib/treeCoverChangeChartOption.ts`: bar labels and tooltip unit.
- Delta specs: `reforestation-page` (MODIFIED) and `category-navigation-loading` (MODIFIED).
