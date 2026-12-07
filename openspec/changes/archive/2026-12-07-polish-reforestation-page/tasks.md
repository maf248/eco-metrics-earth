## Tasks

Read `docs/design-system.md` only if a class changes (none is expected). No API, data or token change.

- [x] 1. Add `formatThousandHectaresValue(thousands)` to `apps/web/src/lib/formatNumber.ts`: one decimal when `0 < |x| < 10`, whole otherwise, `0` stays "0". Unit-test 0, 0.41, 9.96, 10, 1250 and a negative (scenario: Small thousand-hectare values keep a decimal).
- [x] 2. Route the thousand-hectare formatters through it: `formatThousandHectares` (`forestComposition.ts`), `formatExpansionValue` and `formatExpansionWithUnit` (`forestExpansion.ts`), `formatThousandHectaresText` and `formatSignedThousandHectares` (`treeCoverChange.ts`, keep the real minus sign and `exceptZero`). Update their unit tests with the 410 ha cases (scenarios: Expansion table, Composition for a small entity, Tree cover table).
- [x] 3. Change the `area` option label in `forestComposition.ts` to "Area" (value unchanged). Update unit tests that read "Million hectares" (scenario: Toggle label matches every entity).
- [x] 4. Change `CitedCard` to render `<h3>`; update its tests and add a heading-order check for the Pledges and potential and Planted vs natural sections (scenario: Cited card heading order).
- [x] 5. Reword the Lewis card in `ForestCompositionSection.tsx` from the payload fields `naturalForestGigatonnesCarbon`, `pledgedMixGigatonnesCarbon`, `year` (scenario: Carbon comparison wording).
- [x] 6. Add a `share` prop to `PledgeProgress`, use `Math.round(share * 100)` in the visible text and `aria-valuetext`, and pass `pledges.documentedShare` from `RestorationSection` (scenario: Percent from the payload share).
- [x] 7. In `RestorationSection.tsx` format `potential.topCountries` with a module-level `Intl.ListFormat('en-US', { style: 'long', type: 'conjunction' })` (scenario: Country list).
- [x] 8. In `ForestExpansionSection.tsx` change the table caption to "{n} countries reported an expansion value" (scenario: Caption counts reported zeros).
- [x] 9. Update `apps/web/e2e/reforestation.spec.ts`: the toggle label "Million hectares" becomes "Area" (lines near 269 and 650), and assert the new caption, Lewis wording and h3 card titles where those texts are already checked.
- [x] 10. Gates: `npm run lint`, `npm run typecheck`, unit tests with coverage (`npx nx test web --coverage`, plus the shared and api projects if touched), then scoped E2E: `npx nx e2e web --skipNxCache -- e2e/reforestation.spec.ts --project=chromium-desktop --trace=off`.
- [x] 11. `npx openspec validate polish-reforestation-page --strict` passes.
- [x] 12. After the reviewer verdict and user approval to close: `npx openspec archive polish-reforestation-page --yes` (merges the delta, never copy it over the canonical spec). Do not commit or push without explicit approval.
