## Why

The final review of `/reforestation/` found six small defects in presentation and copy. None changes data or layout, but each misleads or confuses a reader or a screen-reader user.

## Goals

1. The planted vs natural `MeasureToggle` reads "Area | % of forest". Today it reads "Million hectares | % of forest", so for an entity under 1 Mha (drawn and tabulated in thousand hectares) the checked option contradicts the unit. The unit stays in the chart title, axis, tooltip and table.
2. A value in thousand hectares below 10 shows one decimal, so 410 ha reads "0.4" and not "0", which is indistinguishable from a reported zero. A reported 0 stays "0".
3. Cited card headings keep a continuous heading order: `<h3>` under a section `<h2>`, not `<h4>`.
4. The Lewis card sentence names both quantities and units: natural forests would store about 42 GtC by 2100, against 16 GtC for the pledged mix with plantations.
5. The pledge meter percentage uses the payload's `documentedShare`, the same source as the key figure, and no longer recomputes documented over pledged.
6. Copy: the expansion table caption says "N countries reported an expansion value" (it counts reported zeros), and the regeneration potential country list is a proper list with "and" (`Intl.ListFormat`).

## Non-Goals

- No API, payload, JSON data or shared type change.
- No other category page and no shared component other than `CitedCard`'s heading level.
- No design token, color, layout or spacing change.
- No change to the million-hectare formatting, the two-decimal expansion format, the mangrove formats or the percent formats.
- No change to the unit-selection rule (1 Mha threshold) or to the toggle option values (`area`, `share`).

## Impact

- Web only: `apps/web/src/lib/{forestComposition,forestExpansion,treeCoverChange}.ts`, `apps/web/src/components/reforestation/{CitedCard,ForestCompositionSection,ForestExpansionSection,PledgeProgress,RestorationSection}.tsx` and the key figures wiring that passes the meter its share.
- Tests: the unit tests of those modules and `apps/web/e2e/reforestation.spec.ts` (toggle label).
- Canonical spec `reforestation-page`: four requirements MODIFIED (Planted vs natural controls, Expansion values are shown as reported, Pledge meter, Accessibility), one scenario added to each, plus an ADDED requirement for the small-value format and the card copy.
