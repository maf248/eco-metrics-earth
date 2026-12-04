# Tasks: label-year-axis-ends

Read `AGENTS.md` and `docs/design-system.md` first. Jest uses `it(...)`. English only. Do not
commit.

## Helper

- [x] 1. `apps/web/src/lib/yearAxis.ts`: `buildYearAxis(range, step = 10)` labels and ticks both
      ends and every `step` year at least `max(ceil(step / 2), ceil(span / 8))` years from both
      ends, `hideOverlap` kept with `showMinLabel` and `showMaxLabel`; remove `isDecadeYear`.
      (spec: Year axes label both ends and every decade)
- [x] 2. Unit tests of the helper for every scenario of the delta spec.

## Charts

- [x] 3. Every caller of the helper (CO2, global temperature per country and long-run, energy mix,
      air pollution trend and emissions, forest area, tree cover loss, ocean heat content, SST
      anomaly, glacier mass change, reference glaciers, sea ice extremes, Living Planet Index): no
      builder keeps its own label rule (tree cover loss and glacier mass call the helper with a
      step of 5); update their tests and any snapshot or E2E that asserted decade-only labels.
- [x] 4. Screenshot each affected chart at 360 px and 1280 px in both themes: the last year is
      labelled and no label collides.

## Docs and gates

- [x] 5. `docs/design-system.md`: one year axis rule for all annual charts (chart rule 13).
- [x] 6. `npm run lint`, `npm run build`, the full `npm run test`, the full local E2E (shared chart
      code: every project); `npx openspec validate label-year-axis-ends` passes.
