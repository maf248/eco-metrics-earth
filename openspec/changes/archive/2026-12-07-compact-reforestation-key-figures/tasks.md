# Tasks

Read `AGENTS.md` (Known Constraints: use `Write`/`Edit`, no heredocs) and `docs/design-system.md`
first. Do not edit canonical specs under `openspec/specs/`.

- [x] 1. In `apps/web/src/lib/reforestationKeyFigures.ts`, change `deriveExpansionFigure`: value
      `6.78 vs 10.9 Mha` (NBSP before `Mha`), first line `A year; a net loss of 4.12 Mha a year`,
      or `A year` without a net loss; numbers from the payload (scenarios "Expansion figure text",
      "Expansion without a net loss").
- [x] 2. In the same file, change `deriveRestorationFigure`: value the documented share
      (`25%`), lines `252 of about 1,000 Mha pledged is documented` and `In 149 countries`,
      derived from the payload (scenario "Restoration figure text").
- [x] 3. In `ReforestationKeyFigures.tsx`, add `whitespace-nowrap` to values, render the source
      line of a figure with an `origin` as `Source: <source> (<license link>)` using
      `origin.license.name` and `origin.license.url` (scenario "Visible source and license").
- [x] 4. In the same component, replace the credit paragraph by a native
      `<details>` "Citation and terms" right under the source line: `min-h-11` summary, chevron,
      `FOCUS_RING_CLASS_NAME`, theme tokens only, holding
      `OriginCredit` with testId `reforestation-key-figure-expansion-credit`; closed by default,
      content in the DOM (scenarios "Credit in a disclosure", "Citation disclosure by keyboard").
- [x] 5. In `categorySkeletons.ts` and `CategoryDataSkeleton.tsx`, remove `wrapValues` (only the
      reforestation entry uses it; re-check with grep) and replace `credit` by
      `disclosure?: string` drawn as one `min-h-11` bar line; update the reforestation entry
      to the new values, lines, one-line source with the sizing text `(CC-BY-4.0)` (never the literal `CC BY 4.0`, see design) and `disclosure: 'Citation and
  terms'` (scenario "Reforestation figures").
- [x] 6. Unit tests: update `reforestationKeyFigures.test.ts` (new value and lines, no net loss
      case, derived from payload); update the key figures component test (license link text and
      `href`, collapsed `details`, credit text and disclaimer in the DOM, no `<p>` wrapping the
      credit); update `CategoryDataSkeleton.reforestation.test.tsx` (values `whitespace-nowrap`,
      no 6-line credit, one source line and a disclosure line, drop the `wrapValues` test) and
      `CategoryDataSkeleton.test.tsx` if it mentions the options; update snapshots only for
      these changes.
- [x] 7. E2E in `apps/web/e2e/reforestation.spec.ts`: update the `FIGURES` texts, assert the
      license link in the source line, open "Citation and terms" with the keyboard and expect
      the FAO disclaimer in `reforestation-key-figure-expansion-credit`, assert values on one
      line (single line box height) and no horizontal overflow at 360 px; keep axe in both
      themes (scenario "Key figure texts and disclosure"). Keep `@smoke` tagging rules.
- [x] 8. Confirm the reforestation alignment case of `apps/web/e2e/category-navigation.spec.ts`
      is green at 360/768/1024/1280; adjust only skeleton sizing text if it is not.
- [x] 8b. In `apps/web/src/lib/treeCoverChangeChartOption.ts`, label every bar with its signed
      net value in million hectares at the outer end, keep room so no label is clipped at 360 px,
      and print net, gain and loss in million hectares in the tooltip; unit tests (label formatter,
      signs, positions, tooltip unit) and an E2E check that the labels render (scenarios "Bar
      value labels", "One unit in the tooltip").
- [x] 9. Add a note to `docs/design-system.md` (key figures section): values never wrap, a long
      credit goes in a collapsed "Citation and terms" disclosure under a one-line source with the
      linked license, and the skeleton mirrors it with the `disclosure` option.
- [x] 10. Gates: `npx nx lint web`, `npm run typecheck`, unit tests with coverage
      (`npx nx test web --coverage`), scoped E2E
      `npx nx e2e web --skipNxCache -- e2e/reforestation.spec.ts e2e/category-navigation.spec.ts
  e2e/a11y.spec.ts --project=chromium-desktop --trace=off`, the full `npx nx test api`
      (the attribution scan), and the `@smoke` tests in all
      projects (`--grep @smoke`, no `--project` filter).
- [x] 11. `npx openspec validate compact-reforestation-key-figures --strict` passes.
- [x] 12. After user approval, archive with
      `npx openspec archive compact-reforestation-key-figures --yes` (before the commit; never
      copy the delta over canonical specs).
