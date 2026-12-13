## Why

A content audit of every category found copy that misstates what a missing value means or reads poorly:

- The energy sources footnote says "a blank value means the source reported no generation", but a `null` generation means the provider has no value for that source and year (not zero), and the tables show it as an em dash, not a blank.
- The tree cover loss table note says "a dash means the source lists no loss for that cause", which reads as zero loss, while the payload contract states that `null` is no value, never 0.
- The plastic pollution intro repeats "ends up" twice in one sentence.

## What Changes

- Energy sources: the methodology footnote states that a dash (—) means the provider has no value for that source and year.
- Deforestation: the tree cover loss table note reads "A dash means the source has no value for that cause and year."
- Plastic pollution: the intro's second sentence reads "The rest is buried, burned or leaked into nature, and some of it reaches the ocean."

Copy only: no data, payload, layout or behavior changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `energy-sources-page`: the footnote wording of missing values.
- `deforestation-page`: the tree cover loss table note.
- `plastic-pollution-page`: the intro sentence.

## Impact

- `apps/web`: `EnergySourcesContent.tsx`, `TreeCoverLossSection.tsx`, `plasticWaste.ts` and the matching skeleton text in `categorySkeletons.ts`, with their unit and E2E assertions.
- Docs: `docs/design-system.md` and `docs/data-sources/energy-sources.md` quote the new wording.
