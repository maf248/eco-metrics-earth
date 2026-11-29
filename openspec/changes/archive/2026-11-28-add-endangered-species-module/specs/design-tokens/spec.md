## ADDED Requirements

### Requirement: IUCN category chart tokens are guarded like the other chart tokens

The eight IUCN category tokens `--iucn-lc`, `--iucn-nt`, `--iucn-vu`, `--iucn-en`, `--iucn-cr`, `--iucn-ew`, `--iucn-ex` and `--iucn-dd` SHALL follow the chart token rules of "Every token has a consumer and is documented": they are written in hex, are not exposed as Tailwind utilities, their consumer is the chart theme adapter that reads them by name through the `iucnCategory` entry of `CHART_PALETTE_TOKENS` (the legend swatches read the same tokens), each has a light value on `:root` and a dark value under `.dark`, and each is listed in `docs/design-system.md` with its role and both values. They SHALL be derived from the sequential heat ramp (`--chart-seq-1` to `--chart-seq-5`), ordinal from `--iucn-lc` (least intense) to `--iucn-ex` (most intense) with `--iucn-dd` a neutral grey, SHALL use no official IUCN color and no Tailwind palette entry, and SHALL satisfy the validation criteria recorded in the design system: strictly monotonic OKLCH lightness from LC to EX with adjacent gaps of at least 0.06 in each theme, adjacent-pair OKLab delta E x 100 of at least 8 under protanopia, deuteranopia and tritanopia, DD at least 15 from LC unsimulated, and the contrast against the surface listed with every shortfall recorded as an exception. `apps/web/__tests__/designTokens.test.ts` SHALL fail on an IUCN token without a dark value, without a consumer or missing from the document.

#### Scenario: No orphan IUCN tokens

- **WHEN** the guard test compares the declared `--iucn-*` names with the `iucnCategory` palette list
- **THEN** both sets are equal and the list has eight entries in the order LC, NT, VU, EN, CR, EW, EX, DD

#### Scenario: Missing dark value fails

- **GIVEN** an `--iucn-*` token declared on `:root` without a `.dark` value
- **WHEN** the guard test runs
- **THEN** it fails

#### Scenario: Document lists every IUCN token

- **WHEN** the IUCN token table in `docs/design-system.md` is compared with `globals.css`
- **THEN** every `--iucn-*` token appears with its light and dark values

#### Scenario: Ordinal lightness

- **WHEN** the lightness of the seven ordinal tokens LC to EX is computed in each theme
- **THEN** it is monotonic with every adjacent gap of at least 0.06

#### Scenario: No new exception

- **WHEN** `designTokens.test.ts` runs
- **THEN** it passes with the allowlist unchanged
