## Technical approach

1. **Toggle label.** In `lib/forestComposition.ts` change the `area` option label from "Million hectares" to "Area". The option values stay. The unit is already in the chart title, axis, tooltip and table, which this change does not touch.

2. **Small thousand-hectare values.** Add one helper in `lib/formatNumber.ts`, `formatThousandHectaresValue(thousands: number)`: when `0 < |thousands| < 10` it returns one decimal (`0.4`), otherwise whole (`1,250`); an exact `0` returns `"0"`. Use it in the thousand-hectare branches of:
   - `formatThousandHectares` (`forestComposition.ts`, composition table, tooltip and axis labels of small entities);
   - `formatExpansionValue` and `formatExpansionWithUnit` (`forestExpansion.ts`, expansion table, ranking and period tooltips);
   - `formatThousandHectaresText` (`treeCoverChange.ts`);
   - `formatSignedThousandHectares` (`treeCoverChange.ts`), keeping `signDisplay: 'exceptZero'` and the real minus sign, so a gain of 410 ha reads `+0.4` and a loss `−0.4`.

   The threshold is checked on the unrounded value, so 9.96 prints "10.0"; this is accepted and avoids a second rounding rule. Million-hectare formats and the `0.087` style of `formatMegahectares` are untouched. Axis tick labels keep whatever formatter the chart uses today for thousand units, routed through the same helper only where they already call `formatThousandHectares`.

3. **Heading level.** `CitedCard` renders `<h3>` instead of `<h4>`. Its callers sit under a section `<h2>` (Pledges and potential, Planted vs natural). In the Pledges section the satellite sub-heading is already `<h3>`, so the order stays continuous. Check that no other `h3` precedes the cards in the Planted vs natural section.

4. **Lewis sentence.** In `ForestCompositionSection.tsx` replace the tail with: "{share}% of the area pledged for restoration is set to become commercial plantations. Natural forests would store about {naturalForestGigatonnesCarbon} GtC by {year}, against {pledgedMixGigatonnesCarbon} GtC for the pledged mix with plantations." Fields: `plantationShare`, `naturalForestGigatonnesCarbon` (42), `pledgedMixGigatonnesCarbon` (16), `year` (2100), from `reforestation-cited-figures.json`. The source notice only states the 45% definition, and the wording above restates the payload fields without adding a claim. Units use a non-breaking space.

5. **Meter share.** `PledgeProgress` gets a `share` prop (the payload's `documentedShare`, 0 to 1) and prints `Math.round(share * 100)` in the visible text and `aria-valuetext`. The bar fill and the marker keep their geometry from documented and pledged. `RestorationSection` passes `pledges.documentedShare`.

6. **Copy.** The expansion caption becomes "{n} countries reported an expansion value." The regeneration potential list uses a module-level `new Intl.ListFormat('en-US', { style: 'long', type: 'conjunction' })`, giving "Brazil, Indonesia, China, Mexico, and Colombia" (en-US serial comma).

## Alternatives considered

- Keep "Million hectares" and switch it to "Thousand hectares" for small entities: the option values and a live label swap make the toggle's accessible name change under the user; "Area" is stable.
- Always show one decimal in thousand hectares: needless noise on 1,250 thousand ha and a wider table; rejected.
- Hide or footnote small values instead of a decimal: loses data; rejected.
- Add a `compact` Intl notation for small values: formats 410 as "410", not a fix.
- Keep the `h4` and add a hidden `h3`: extra markup for a problem the heading level solves.

## Risk assessment

- **Snapshot and text assertions** on thousand-hectare cells (for example "0") may change. Mitigation: grep the unit and E2E tests for the cells touched and update them with the new scenarios.
- **Width of the "0.4" cells** in the tabular tables is narrower than most neighbors; no layout risk.
- **Heading order in other pages**: `CitedCard` is used only under reforestation; confirm with a grep before changing it.
- **Axe**: the heading change removes a skipped-level finding; the E2E axe test runs in both themes.
- **Intl.ListFormat** is available in Node 24 and all supported browsers; the page renders server and client with the same locale, so no hydration mismatch.
