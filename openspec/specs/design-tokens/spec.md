# design-tokens Specification

## Purpose

Defines the semantic color token system of `apps/web`: where colors are declared, how a single token resolves to its light or dark value, and how pages and components consume tokens instead of Tailwind palette utilities.

## Requirements

### Requirement: Colors are declared once as semantic tokens

Every color used by pages and components SHALL be a semantic token declared in `apps/web/src/app/globals.css` with one light value and one dark value, except the documented exceptions. The two values MAY be equal for a theme-invariant role (e.g. the focus ring). Each token SHALL be exposed to Tailwind under a single name, so one utility (e.g. `bg-surface`) yields the correct color in both themes.

#### Scenario: One utility renders both theme values

- **GIVEN** an element styled with a token utility (e.g. `bg-surface`)
- **WHEN** the `<html>` element does not have the `dark` class
- **THEN** the element renders the token's light value
- **AND WHEN** the `dark` class is added to `<html>`
- **THEN** the same element renders the token's dark value without any class change on the element

### Requirement: Token values use oklch

Colors in UI token values SHALL be written in `oklch()` notation (with an alpha component where the role is translucent), including colors inside non-color tokens such as shadows. A value taken from Tailwind's palette SHALL match that palette entry exactly. The only exception is the chart tokens (`--chart-1` to `--chart-8`): they SHALL be written in hex, the form in which their values were validated (see `docs/design-system.md`, Color Palettes), because the chart theme adapter resolves any CSS color format.

#### Scenario: Token value format

- **WHEN** the UI token declarations in `globals.css` are read (every token except the chart tokens)
- **THEN** every color inside each light and dark token value (including colors inside shadow values) is written as `oklch()`

#### Scenario: Chart tokens use the validated hex values

- **WHEN** the chart token declarations in `globals.css` are read
- **THEN** each of the 8 chart tokens has a light and a dark hex value equal to the one listed in `docs/design-system.md`

### Requirement: Pages and components use tokens, not palette utilities

Files under `apps/web/src/app/` and `apps/web/src/components/` SHALL NOT use Tailwind palette color utilities (`white`, `black`, or any `<hue>-<shade>`, with or without opacity or variants such as `dark:`, `hover:`, `lg:`) for any color property. They SHALL use token utilities. Keywords that are not colors of the palette (`transparent`, `current`, `inherit`) remain allowed.

#### Scenario: No palette color utilities outside the documented exceptions

- **WHEN** `apps/web/src/app/` and `apps/web/src/components/` are searched for palette color utilities (`bg-`, `text-`, `border-`, `ring-`, `ring-offset-`, `from-`, `via-`, `to-`, `fill-`, `stroke-`, `outline-`, `divide-`, `decoration-`, `placeholder-`, `caret-`, `shadow-` followed by `white`, `black`, or `<hue>-<shade>`)
- **THEN** the only matches are the exceptions documented in `docs/design-system.md`

#### Scenario: Category icon fills are not tokens

- **WHEN** an eco-category icon component renders
- **THEN** its SVG fills remain the hardcoded multicolor values, untouched by the token system

### Requirement: Every token has a consumer and is documented

Each semantic token SHALL be used by at least one page or component, and SHALL be listed in `docs/design-system.md` with its role, light value, and dark value. Tokens SHALL NOT be added speculatively. Chart tokens (the categorical `--chart-*` palette and the `--energy-*` energy mix palette) are not exposed as Tailwind utilities (chart colors never go through Tailwind); their consumer is the chart theme adapter, which reads them by name, and a token counts as used when its name is in the adapter's exported token lists.

#### Scenario: No orphan tokens

- **WHEN** each token name declared in `globals.css` other than the chart tokens is searched for in the files under `apps/web/src/` other than `globals.css`
- **THEN** every token is referenced by at least one utility class or `var()` usage (its own `@theme inline` mapping inside `globals.css` does not count)

#### Scenario: Design system lists every token

- **WHEN** the token table in `docs/design-system.md` is compared with the token declarations in `globals.css`
- **THEN** both contain the same token names with the same light and dark values

#### Scenario: Chart tokens are consumed by the adapter

- **WHEN** the `--chart-*` names declared in `globals.css` are compared with the lists exported by the chart theme adapter
- **THEN** both sets are equal, and each name has both a `:root` and a `.dark` declaration

#### Scenario: Chart tokens need no Tailwind mapping

- **WHEN** `designTokens.test.ts` runs with the chart tokens declared but not mapped in `@theme inline`
- **THEN** the suite passes, while an unmapped or unused non-chart token still fails it

#### Scenario: Energy tokens are consumed by the adapter

- **WHEN** the `--energy-*` names declared in `globals.css` are compared with `CHART_ENERGY_TOKENS`
- **THEN** both sets are equal, and each name has both a `:root` and a `.dark` declaration

### Requirement: Remaining exceptions are documented

Any palette color utility or `dark:` variant left in `apps/web/src/app/` or `apps/web/src/components/` SHALL be a non-token effect (e.g. a lit vs. dimmed state indicator) listed in `docs/design-system.md` with the reason it is not a token.

#### Scenario: Exception list matches the code

- **WHEN** the palette color utilities and `dark:` variants remaining in `apps/web/src/app/` and `apps/web/src/components/` are listed
- **THEN** each one corresponds to an entry in the design system's exception list

### Requirement: Token rules are enforced by a unit test

The web unit test suite SHALL include a test that fails when a palette color utility appears in `apps/web/src/app/` or `apps/web/src/components/` outside the exception allowlist, or when a token declared in `globals.css` has no consumer.

#### Scenario: A new palette color fails the suite

- **GIVEN** a component adds `text-gray-400` (or `dark:text-gray-400`)
- **WHEN** `npx nx test web` runs
- **THEN** the token-rules test fails and names the file and the offending class

#### Scenario: An unused token fails the suite

- **GIVEN** a token is declared in `globals.css` but referenced nowhere else under `apps/web/src/`
- **WHEN** `npx nx test web` runs
- **THEN** the token-rules test fails and names the orphan token

### Requirement: Warning tokens exist for notices and degraded states

`apps/web/src/app/globals.css` SHALL declare three semantic tokens, each with a light value on `:root`, a dark value under `.dark` and an `@theme inline` mapping: `warning-surface` (notice background), `warning-line` (notice border) and `warning-fg` (notice text and warning icon). They SHALL be written in `oklch()` like the other UI tokens, SHALL NOT be an error red, and SHALL be consumed by `StaleDataNotice` and `DataUnavailable`. In both themes `warning-fg` SHALL reach a WCAG contrast of at least 4.5:1 on `warning-surface` and at least 3:1 on `surface-raised`, `surface` and `warning-surface`; the measured ratios SHALL be recorded in `docs/design-system.md`.

#### Scenario: Declared in both themes

- **WHEN** `globals.css` is read
- **THEN** each of the three tokens has a `:root` value, a `.dark` value and an `@theme inline` mapping

#### Scenario: Documented

- **WHEN** the Color Tokens table in `docs/design-system.md` is compared with `globals.css`
- **THEN** the three tokens appear with their role, light value and dark value, matching the declarations

#### Scenario: Consumed

- **WHEN** the guard test searches `apps/web/src/` for each token
- **THEN** every warning token is referenced by a component

#### Scenario: Contrast

- **WHEN** the ratios of `warning-fg` over `warning-surface`, `surface` and `surface-raised` are computed for both themes
- **THEN** each meets the thresholds above and the values are listed in the design system doc

#### Scenario: No new exception

- **WHEN** `designTokens.test.ts` runs
- **THEN** it passes with the allowlist unchanged

### Requirement: Divergent chart tokens are guarded like the other chart tokens

The seven divergent tokens `--chart-div-1` … `--chart-div-7` SHALL follow the chart token rules of "Every token has a consumer and is documented": they are not exposed as Tailwind utilities, their consumer is the chart theme adapter that reads them by name, a token counts as used when its name is in the adapter's exported token lists, each has a light value on `:root` and a dark value under `.dark`, and each is listed in `docs/design-system.md` with its role and both values. `apps/web/__tests__/designTokens.test.ts` SHALL fail on a divergent token without a dark value, without a consumer or missing from the document.

#### Scenario: No orphan divergent tokens

- **WHEN** the guard test compares the declared `--chart-div-*` names with the adapter's divergent token list
- **THEN** both sets are equal

#### Scenario: Missing dark value fails

- **GIVEN** a `--chart-div-*` token declared on `:root` without a `.dark` value
- **WHEN** the guard test runs
- **THEN** it fails

#### Scenario: Document lists every divergent token

- **WHEN** the divergent token table in `docs/design-system.md` is compared with `globals.css`
- **THEN** every `--chart-div-*` token appears with its light and dark values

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
