# chart-foundation Specification

## Purpose

Provide the shared ECharts foundation: chart tokens, token-driven theme adapter, lifecycle wrapper and lazy loading.

## Requirements

### Requirement: ECharts is installed and chart tokens are declared

`apps/web/package.json` SHALL list `echarts` at the exact version `6.1.0` (no range, no `echarts-for-react`). `apps/web/src/app/globals.css` SHALL declare `--chart-1` to `--chart-8` on `:root` (light) and `.dark` (dark) with the hex values recorded in `docs/design-system.md` (Color Palettes), and SHALL NOT map them in `@theme inline`. The sequential ramp `--chart-seq-1` to `--chart-seq-5` and the no-data fill `--chart-no-data` SHALL be declared in both themes with the values recorded in `docs/design-system.md` (Sequential), read by name by the theme adapter and not mapped in `@theme inline`; they were added by the first change that uses them (the world map). Divergent tokens SHALL NOT be declared: the divergent palette stays pending.

#### Scenario: Pinned dependency

- **WHEN** `apps/web/package.json` is read
- **THEN** `echarts` is `6.1.0` exactly and `echarts-for-react` is absent

#### Scenario: Categorical tokens in both themes

- **WHEN** `globals.css` is read
- **THEN** `--chart-1` is `#2a78d6` on `:root` and `#3987e5` under `.dark`, and `--chart-2` to `--chart-8` match the design-system table in both themes

#### Scenario: No unused tokens

- **WHEN** `globals.css` is read
- **THEN** it declares no divergent token, and every `--chart-seq-*` token and `--chart-no-data` is consumed (`CHART_SEQUENTIAL_TOKENS`, `CHART_NO_DATA_TOKEN`)

#### Scenario: No Tailwind utilities for chart tokens

- **WHEN** the `@theme inline` block is read
- **THEN** it contains no `--color-chart-*` entry

### Requirement: Theme adapter converts tokens into an ECharts theme

`apps/web/src/components/charts/chartTheme.ts` SHALL read tokens with `getComputedStyle(document.documentElement).getPropertyValue('--<name>')`, resolve each value (any CSS color syntax, including `oklch()`) to an `rgba()` string by painting it into a 1x1 canvas and reading the pixel back, and build the ECharts theme: the 8 categorical colors as the palette, axis line, axis label and split-line colors from `line`, `fg-muted` and `line-subtle`, tooltip background, border and text from `surface-raised`, `line-strong` and `fg`, legend text from `fg-secondary`. `chartTokens.ts` SHALL export `CHART_COLOR_TOKENS` (the 8 categorical names). Chart options SHALL NOT contain any color literal, `var()` or `oklch()` string.

#### Scenario: Tokens resolve to rgba

- **GIVEN** a canvas stub that returns known pixel data for a given fill style
- **WHEN** the adapter resolves `--chart-1` (`#2a78d6`)
- **THEN** the theme palette's first entry is the matching `rgba(...)` string

#### Scenario: Theme differs between light and dark

- **GIVEN** `:root` custom properties for light and a `.dark` override
- **WHEN** the adapter builds the theme with and without the `dark` class on `<html>`
- **THEN** the palette and surface-derived colors differ accordingly

#### Scenario: Options carry no colors

- **WHEN** the CO2 chart option builder is run
- **THEN** the returned option contains no color property, `var(`, `oklch(`, `#` color literal or `rgb` string

#### Scenario: Zero warnings in jsdom

- **WHEN** the adapter tests run
- **THEN** `HTMLCanvasElement.prototype.getContext` is stubbed and no jsdom "not implemented" error is printed

### Requirement: Shared chart wrapper owns the ECharts instance

`apps/web/src/components/charts/EChart.tsx` (a Client Component) SHALL be the only place that creates ECharts instances. It SHALL initialise with `echarts.init(element, undefined, { renderer: 'svg' })` using only tree-shaken imports from `echarts/core` and the modules registered in `echartsSetup.ts` (line chart, grid, tooltip, legend, aria, mark line, SVG renderer; never the canvas renderer), call `setOption(option)` and only then `setTheme(theme)`, observe its container with a `ResizeObserver` and call `resize()` only while the instance is not disposed and the observed box is wider and taller than 0 (a container hidden during a client navigation measures 0 × 0), re-resolve and re-apply the theme with `setTheme` whenever the `dark` class on `<html>` changes (observed with a `MutationObserver`), disable animation under `prefers-reduced-motion: reduce`, and call `dispose()` and disconnect both observers on unmount. It SHALL receive the option as a prop and SHALL NOT embed any chart-specific logic.

#### Scenario: Renders an SVG

- **GIVEN** a container with explicit width and height in jsdom
- **WHEN** `EChart` mounts with a line option
- **THEN** an `<svg>` element is present in the container

#### Scenario: Theme is applied after the option

- **WHEN** the wrapper initialises
- **THEN** `setOption` is called before `setTheme`

#### Scenario: Theme follows the dark class

- **GIVEN** a mounted chart
- **WHEN** the `dark` class is added to `<html>`
- **THEN** the theme is re-resolved and `setTheme` is called with the dark values

#### Scenario: Resize

- **WHEN** the `ResizeObserver` callback fires with a non-zero content box
- **THEN** the chart's `resize()` is called

#### Scenario: A hidden container is not resized

- **WHEN** the `ResizeObserver` callback fires with a 0 × 0 content box, or after the instance was disposed
- **THEN** `resize()` is not called

#### Scenario: Dispose on unmount

- **WHEN** the component unmounts
- **THEN** the instance is disposed and both observers are disconnected

#### Scenario: Reduced motion

- **GIVEN** `prefers-reduced-motion: reduce` matches
- **WHEN** the chart is configured
- **THEN** animation is disabled

#### Scenario: A reference line renders

- **GIVEN** a line option whose series declares a mark line at a value
- **WHEN** `EChart` mounts in jsdom with an explicit size
- **THEN** the SVG contains the reference line and its label text

### Requirement: Charts load lazily with a same-height skeleton

A Client Component `LazyEChart` SHALL import `EChart` on demand, on the client only and without a Suspense boundary, so that a chunk already loaded draws at once. It SHALL render `ChartSkeleton` of exactly the chart's height, shaped like the chart it stands for (a series silhouette or a donut), while the chunk loads, and hydration SHALL keep that skeleton even if the chunk arrived first, so the client matches the server HTML, so the layout does not shift when the chart appears. The page itself SHALL remain a Server Component. ECharts SHALL NOT be part of the JavaScript of routes that do not render a chart.

#### Scenario: Skeleton then chart

- **WHEN** `LazyEChart` renders before the chunk resolves
- **THEN** the skeleton is shown with the same height classes as the loaded chart container

#### Scenario: No layout shift

- **WHEN** the chunk resolves and the chart replaces the skeleton
- **THEN** the container height is unchanged

#### Scenario: Other routes do not load ECharts

- **WHEN** the production build output of a route that renders no chart (e.g. `/privacy/`) is inspected
- **THEN** it references no chunk that contains `echarts`

### Requirement: Mobile-safe, accessible option defaults

A `baseChartOption()` helper SHALL provide the defaults every chart option starts from: `tooltip.confine: true`, `axisLabel.hideOverlap: true` on axes, `legend.type: 'plain'` (a legend wraps onto rows; it never scrolls or pages), `aria.enabled: true`, and a `grid` with `containLabel` and compact paddings. A chart SHALL be paired with a table or text equivalent of its data, and a multi-series chart SHALL show a legend.

#### Scenario: Defaults present

- **WHEN** `baseChartOption()` is called
- **THEN** the returned option has `tooltip.confine` true, `aria.enabled` true and `hideOverlap` on the axis label configuration

#### Scenario: Legend never scrolls

- **WHEN** `baseChartOption()` is called
- **THEN** its legend type is `plain`

### Requirement: Jest runs ECharts under jsdom

`apps/web/jest.config.cjs` SHALL transform `echarts` and `zrender` (ESM-only) despite `next/jest` ignoring `node_modules`, `jest.setup.ts` SHALL inject an approximate `measureText` through zrender's platform API, and chart tests SHALL initialise with explicit width and height and assert on SVG output. The setup SHALL import only zrender's platform module so tests that do not render charts are not slowed down.

#### Scenario: ECharts imports under Jest

- **WHEN** a unit test imports `echarts/core` and renders a chart
- **THEN** it runs without "Cannot use import statement outside a module" errors

#### Scenario: Text measurement works without canvas

- **WHEN** a chart with axis labels is rendered in jsdom
- **THEN** no canvas-related error or warning is printed

### Requirement: The token guard recognizes chart tokens

`apps/web/__tests__/designTokens.test.ts` SHALL treat `--chart-*` and `--energy-*` as separate chart-token groups: they MUST have a light and a dark value, MUST NOT be required in `@theme inline` or as Tailwind utilities, and MUST equal the names exported by the adapter (`CHART_COLOR_TOKENS` for `--chart-*`, `CHART_ENERGY_TOKENS` for `--energy-*`). All other tokens keep the existing checks, and the palette-utility check SHALL keep failing on palette colors in `src/app` and `src/components`.

#### Scenario: Declared chart tokens pass

- **WHEN** the chart tokens are declared with both values and the adapter lists exactly those names
- **THEN** the token tests pass

#### Scenario: A chart token the adapter does not read fails

- **GIVEN** a `--chart-9` declared in `globals.css` but absent from the adapter lists
- **WHEN** the token tests run
- **THEN** they fail naming the token

#### Scenario: A non-chart token is still guarded

- **GIVEN** a non-chart token declared but never used
- **WHEN** the token tests run
- **THEN** they fail naming the orphan

#### Scenario: Flag classes are not color utilities

- **WHEN** the token tests scan files that contain `fi fi-ar` and other flag classes
- **THEN** no violation is reported

#### Scenario: Declared energy tokens pass

- **WHEN** the eight `--energy-*` tokens are declared with both values and `CHART_ENERGY_TOKENS` lists exactly those names
- **THEN** the token tests pass

#### Scenario: An energy token the adapter does not read fails

- **GIVEN** an `--energy-geothermal` declared in `globals.css` but absent from `CHART_ENERGY_TOKENS`
- **WHEN** the token tests run
- **THEN** they fail naming the token

#### Scenario: Energy tokens need no Tailwind mapping

- **WHEN** the energy tokens are declared but not mapped in `@theme inline`
- **THEN** the suite passes, while an unmapped or unused non-chart token still fails it

### Requirement: Charts can draw a themed reference line

A chart option MAY declare a horizontal reference line (a series `markLine`) with a text label, for example a baseline at zero. The line stroke and the label text colors SHALL come from the chart theme, never from the option: the theme adapter SHALL resolve them from tokens (`CHART_UI_TOKENS`: `referenceLine` from `fg-muted`, `referenceLabel` from `fg-secondary`) and include them in the ECharts theme so they follow light and dark mode through `setTheme`. The mark line component SHALL be registered in `echartsSetup.ts`; its measured gzipped cost SHALL be recorded in `docs/technical/libraries.md`.

#### Scenario: Reference line colors are in the theme

- **GIVEN** a canvas stub and light and dark token values
- **WHEN** the adapter builds the theme in each mode
- **THEN** the theme carries a reference line stroke and label color that differ between the modes

#### Scenario: Options carry no reference line colors

- **WHEN** an option builder that declares a reference line is run
- **THEN** the returned option contains no color property, `var(`, `oklch(`, `#` color literal or `rgb` string

#### Scenario: Reference line repaints with the theme

- **GIVEN** a mounted chart with a reference line
- **WHEN** the `dark` class is added to `<html>`
- **THEN** the reference line stroke and label fill in the SVG change

#### Scenario: Registration is shared

- **WHEN** `echartsSetup.ts` is read
- **THEN** it registers the mark line component next to the line chart, grid, tooltip, legend and aria components

### Requirement: Charts can draw a confidence band without naming colors

A chart option MAY draw a confidence band as a pair of stacked line series: an invisible base series at the lower bound (no line, no area, no symbol) and a series holding the interval width (`upper - lower`) with a low-opacity area and no line. The band takes its color from the chart theme palette (the same palette entry as the main series, through series order) and only an opacity is set in the option. The pair SHALL be excluded from the tooltip's series list (the tooltip is formatted by the option's formatter, showing the interval once) and from the `aria` description where ECharts allows. Missing bounds SHALL leave a gap, not zero.

#### Scenario: Band option shape

- **WHEN** a band option is built from `lower` and `upper`
- **THEN** it holds two stacked series whose second one has an area with an `opacity` below 0.5 and no color property

#### Scenario: Band renders in jsdom

- **WHEN** the option is mounted with explicit size
- **THEN** the SVG contains an area path for the band

#### Scenario: Band follows the theme

- **WHEN** the `dark` class is added to `<html>`
- **THEN** the band fill changes with the theme palette

### Requirement: Below-the-fold charts render when they scroll into view

A client component `RenderWhenVisible` SHALL render a same-height skeleton until its container intersects the viewport (`IntersectionObserver`, with a small root margin) and only then mount its children (the lazy chart, so the ECharts chunk request starts then), and SHALL stop observing after the first intersection. When `IntersectionObserver` is unavailable it SHALL render the children immediately. The first chart of a page SHALL NOT use it.

#### Scenario: Hidden until intersecting

- **GIVEN** an `IntersectionObserver` mock that has not reported an intersection
- **WHEN** the component renders
- **THEN** the skeleton is shown and the children are not mounted

#### Scenario: Mounted on intersection

- **WHEN** the mock reports an intersection
- **THEN** the children are mounted and the observer is disconnected

#### Scenario: Fallback without the API

- **GIVEN** `IntersectionObserver` is undefined
- **WHEN** the component renders
- **THEN** the children are mounted immediately

#### Scenario: Same height

- **WHEN** the skeleton is shown
- **THEN** it has the chart's height classes, so mounting the chart causes no layout shift

### Requirement: An energy mix palette is declared and read by the theme adapter

`apps/web/src/app/globals.css` SHALL declare eight tokens `--energy-coal`, `--energy-gas`, `--energy-oil`, `--energy-nuclear`, `--energy-hydro`, `--energy-wind`, `--energy-solar` and `--energy-bio` on `:root` (light) and `.dark` (dark) with the hex values recorded in `docs/design-system.md` (Color Palettes, Energy mix), and SHALL NOT map them in `@theme inline`. `chartTokens.ts` SHALL export `CHART_ENERGY_TOKENS`, the eight names in the order of the shared `ENERGY_SOURCE_IDS` (coal, gas, oil, nuclear, hydro, wind, solar, bioenergy & other renewables). The palette is separate from `--chart-1…8` and SHALL NOT change them. The values SHALL have been validated with the method recorded in the design system: OKLCH lightness band and a chroma floor (neutral coal excepted, recorded), adjacent-pair OKLab ΔE×100 of at least 8 under protanopia, deuteranopia and tritanopia simulation and at least 15 unsimulated, including the wrap-around pair (bioenergy & other renewables next to coal, as the donut draws it), and WCAG contrast against the surface (white in light mode, black in dark mode).

#### Scenario: Tokens in both themes

- **WHEN** `globals.css` is read
- **THEN** each of the eight `--energy-*` tokens has a hex value on `:root` and another under `.dark`, equal to the design-system table

#### Scenario: Order matches the sources

- **WHEN** `CHART_ENERGY_TOKENS` is compared with `ENERGY_SOURCE_IDS`
- **THEN** both have eight entries and the token at index `i` belongs to the source at index `i`

#### Scenario: Categorical palette untouched

- **WHEN** `globals.css` is read
- **THEN** `--chart-1` to `--chart-8` have the same values as before this change

#### Scenario: No Tailwind utilities for energy tokens

- **WHEN** the `@theme inline` block is read
- **THEN** it contains no `--color-energy-*` entry

#### Scenario: The recorded values pass the validator

- **WHEN** the adjacent pairs of the stacking order (and the bioenergy-to-coal wrap pair) are measured with the recorded method
- **THEN** every pair is at least 8 under each simulated deficiency and at least 15 unsimulated, in light and in dark

### Requirement: Charts choose a palette by name

`buildChartTheme` SHALL accept an optional palette name, `'categorical'` (default, the 8 `--chart-*` colours) or `'energyMix'` (the 8 `--energy-*` colours), and put the chosen colours in the theme's `color` array; every other part of the theme (axes, tooltip, legend, reference line) SHALL be unchanged. `EChart`, `LazyEChart` and `ChartPanel` SHALL accept an optional `palette` prop and pass it through; `EChart` SHALL re-apply the theme with the same palette when the `dark` class on `<html>` changes. Chart options SHALL still name no colour: a series takes the palette colour at its index, so a chart that always lists its series in the same order always paints the same entity with the same colour.

#### Scenario: Default palette is categorical

- **WHEN** `buildChartTheme` runs without a palette
- **THEN** the theme's `color` entries resolve `--chart-1…8`

#### Scenario: Energy palette resolves the energy tokens

- **GIVEN** a canvas stub returning known pixel data
- **WHEN** `buildChartTheme` runs with `'energyMix'`
- **THEN** the theme's `color` array has eight entries matching `--energy-coal` … `--energy-bio` and the axis, tooltip and legend colours equal those of the categorical theme

#### Scenario: Palette survives a theme switch

- **GIVEN** a mounted `EChart` with `palette="energyMix"`
- **WHEN** the `dark` class is added to `<html>`
- **THEN** `setTheme` is called with the dark energy colours, not the categorical ones

#### Scenario: Existing charts are unchanged

- **WHEN** the CO2 and global temperature charts render without a `palette` prop
- **THEN** they use the categorical palette exactly as before

### Requirement: The pie chart registers where it is used

The shared setup (`echartsSetup.ts`) SHALL NOT register `PieChart`. A dedicated lazy entry for pie charts SHALL register `PieChart` on the shared `echarts` instance as a side effect of its own module and reuse the `EChart` wrapper, and a `LazyPieEChart` Client Component SHALL load that entry on demand through `lazyChart`, on the client only, with the same same-height skeleton as `LazyEChart`. Routes without a donut SHALL NOT download the pie code.

#### Scenario: Pie renders in jsdom

- **GIVEN** the pie entry mounted with an explicit size and a donut option
- **WHEN** it renders
- **THEN** the SVG contains the slice paths

#### Scenario: The cartesian setup stays pie-free

- **WHEN** `echartsSetup.ts` is read
- **THEN** it does not import `PieChart`

#### Scenario: Skeleton then pie

- **WHEN** `LazyPieEChart` renders before the chunk resolves
- **THEN** the skeleton is shown with the same height classes as the loaded chart

### Requirement: Wrapped legends reserve room by chart width

`apps/web/src/components/charts/wrappedLegend.ts` SHALL export `wrappedLegend(labels, reserve)`, which returns a `plain` legend at the bottom of the chart (centred, `roundRect` icons, explicit padding, item size and item gap), the option `reserve` returns for a one-row legend height, and an ECharts `media` list that starts with a query-less default entry holding the one-row reserve (ECharts reverts to it when a chart widens past every query) followed by one `{ query: { maxWidth }, option }` entry per extra row, ordered from the widest `maxWidth` to the narrowest. The number of rows at a width SHALL be estimated by packing the items greedily from a per-character width table (printable ASCII at 12 px, each entry the widest of DejaVu Sans, Liberation Sans and Arial, any other character counted as the widest entry), so the estimate is never narrower than the legend ECharts draws in common system sans-serif fonts. The helper SHALL be pure and name no colour.

#### Scenario: One row when wide

- **GIVEN** the eight energy source labels
- **WHEN** `wrappedLegend` runs
- **THEN** the root reserve is computed for one row and no media query applies above the widest breakpoint

#### Scenario: More rows when narrow

- **WHEN** the media list is read
- **THEN** each successive entry has a smaller `maxWidth` and reserves a taller legend than the previous one

#### Scenario: Widening reverts the reserve

- **GIVEN** a chart rendered narrow enough for a three-row legend
- **WHEN** it is resized wide enough for one row
- **THEN** the media list's query-less default restores the one-row reserve

#### Scenario: Legend stays clear of the plot

- **GIVEN** the energy sources page at 375 px wide in every E2E browser project (real fonts)
- **WHEN** the stacked area and the donut have rendered
- **THEN** each legend shows all eight sources on more than one row, inside the chart, with no pager, and starts at least 8 px below the year labels or the ring

### Requirement: Chart boxes use the card width on mobile

`ChartSkeleton.tsx` SHALL export `chartBoxClassName(variant)`, used by both the skeleton and the loaded chart of `lazyChart`, so the two never differ. Every box SHALL bleed 12 px into each side of its card's padding below the `sm` breakpoint (`-mx-3 sm:mx-0`). A `series` box SHALL be `h-72 sm:h-96`; a `donut` box SHALL be `h-96` at every width.

#### Scenario: Skeleton and chart share the box

- **WHEN** a lazy chart renders its skeleton and then its chart
- **THEN** both carry the classes of `chartBoxClassName` for their variant

#### Scenario: Donut is taller on mobile

- **WHEN** `chartBoxClassName('donut')` is called
- **THEN** it contains `h-96` and `-mx-3`, and no `h-72`

### Requirement: A sequential palette and a no-data color are declared and themed

`globals.css` SHALL declare `--chart-seq-1` … `--chart-seq-5` and `--chart-no-data` with light values on `:root` and dark values under `.dark`, not mapped in `@theme inline`. The theme adapter SHALL read them by name and add to the ECharts theme a visual map default (`visualMap.inRange.color` = the five steps, low to high) and map series defaults (`map.itemStyle.areaColor` = no-data, border from `line-strong`, emphasis and select border from `fg` with the region's own fill kept). The token guard SHALL recognise these tokens as used. Map options SHALL NOT name a color.

#### Scenario: Theme carries the map colors

- **WHEN** the theme is built
- **THEN** it has `visualMap.inRange.color` with five resolved colors in token order and `map.itemStyle.areaColor` resolved from `--chart-no-data`

### Requirement: Maps register where they are used and load lazily

A lazy map entry SHALL register the map series and the piecewise visual map only in the chunk loaded by `LazyMapEChart`, so pages without a map never download them. `ChartSkeleton` SHALL offer a `map` variant whose box keeps the world geometry's aspect ratio, shared with the loaded chart's box. The world geometry SHALL be fetched from a static asset once per page load and registered once.

#### Scenario: Skeleton and chart share the box

- **WHEN** the map variant's box class is computed
- **THEN** the skeleton and the loaded chart use the same class, whose aspect ratio matches the asset's `aspect` within 0.01

### Requirement: The chart wrapper exposes its instance

`EChart` SHALL accept an optional `onReady(chart)` callback, called once after the first option and theme are applied, so a component can read and change the view (zoom, selection). The lazy chart SHALL pass it through.

#### Scenario: onReady is called once

- **WHEN** an `EChart` with `onReady` mounts and then receives a new option
- **THEN** `onReady` was called exactly once, with the instance

### Requirement: Series can take a muted role from the theme

The chart theme adapter SHALL expose a resolved `mutedLine` color built from an existing design token (`line-strong`, at a low opacity validated on both surfaces), and the lazy chart wrapper SHALL apply it to every series an option builder flags `muted: true`, before `setOption` and again whenever the theme changes. An option builder SHALL write only the flag, never a color, so chart options still name no color. A muted series SHALL NOT take a palette position away from the unflagged series.

#### Scenario: Muted series take the adapter color

- **GIVEN** an option with series flagged `muted: true`
- **WHEN** the chart mounts in light and in dark mode
- **THEN** those series' line color is the resolved `mutedLine` of the active theme

#### Scenario: Palette positions are unaffected

- **GIVEN** two unflagged series and several muted ones
- **WHEN** the chart mounts
- **THEN** the unflagged series take the first two palette colors

#### Scenario: Theme change re-applies the role

- **WHEN** the `dark` class on `<html>` toggles
- **THEN** the muted series update to the other theme's color

#### Scenario: Options stay color-free

- **WHEN** the unit test scans the ocean-health option builders' output
- **THEN** no string in it is a color

### Requirement: A divergent palette is declared and themed

`globals.css` SHALL declare `--chart-div-1` … `--chart-div-7` with light values on `:root` and dark values under `.dark`, in hex, not mapped in `@theme inline`, ordered from the loss end to the gain end with `--chart-div-4` as the neutral middle class. The two arms SHALL have equal step counts and the middle SHALL NOT be a hue; it SHALL be separated from `--chart-no-data` by an OKLab ΔE×100 of at least 15 in both themes. Lightness SHALL be monotonic towards the middle on each arm with every adjacent gap at least 0.06 OKLCH L, rising towards the middle in the light theme and falling towards it in the dark theme (the dark middle is the darkest class, the outer classes the brightest), and adjacent classes SHALL be separated by an OKLab ΔE×100 of at least 8 under protanopia, deuteranopia and tritanopia simulation. The theme adapter SHALL read the tokens by name; `chartTokens.ts` SHALL list them as the ramp `divergent` in `CHART_RAMP_TOKENS`; `ChoroplethMap`, `MapLegend` and the chart theme SHALL accept `ramp: 'divergent'` alongside `good` and `heat`; and the token guard SHALL recognise them as used. Map options SHALL NOT name a color. The validation results and any recorded exception SHALL be written in `docs/design-system.md`.

#### Scenario: Tokens are declared in both themes

- **WHEN** `globals.css` is parsed
- **THEN** `--chart-div-1` to `--chart-div-7` exist on `:root` and under `.dark`

#### Scenario: Theme carries the divergent colors

- **WHEN** the theme is built and the ramp `divergent` is selected
- **THEN** the visual map `inRange.color` has seven resolved colors in token order, and `map.itemStyle.areaColor` is still resolved from `--chart-no-data`

#### Scenario: Palette checks

- **WHEN** the palette validator is run on the seven classes in each theme
- **THEN** the lightness, adjacent-separation, CVD and middle-versus-no-data checks listed above pass, or each exception is recorded in `docs/design-system.md`

#### Scenario: Legend follows the ramp

- **WHEN** `MapLegend` is rendered with `ramp: 'divergent'` and seven class labels
- **THEN** it paints seven swatches from the divergent tokens in order, then a "No data" swatch from `--chart-no-data`

### Requirement: Bar series stack by name and keep their palette slot

An option builder SHALL be able to draw stacked bars: one `bar` series per entity in the fixed palette order, `stack` shared, every entity always present in the option (so a color follows its entity when values are `null`), a `null` value drawing no segment, and the value axis starting at zero. `bar` SHALL register where it is used.

#### Scenario: Stack with a null value

- **GIVEN** a builder input where one series has `null` in a year
- **WHEN** the option is built
- **THEN** all series are present with the same `stack` value, the `null` produces no segment and the other series keep their palette positions

### Requirement: A semantic tree cover loss palette is selectable

`chartTokens.ts` SHALL export `CHART_TREE_COVER_LOSS_TOKENS`, an ordered list of seven existing tokens (no new CSS custom property) in the stacking order of the tree cover loss drivers, selectable with the chart `palette` value `treeCoverLoss` and listed in `CHART_PALETTE_TOKENS`. No token SHALL be green and Wildfire SHALL be red. Every pair of the palette SHALL be checked in both themes, unsimulated and under protanopia, deuteranopia and tritanopia, and the results and exceptions SHALL be written in `docs/design-system.md`. Option builders SHALL NOT name a color.

#### Scenario: Palette resolved in stacking order

- **WHEN** the chart theme is built with the palette `treeCoverLoss`
- **THEN** its series colors are the seven resolved tokens in the order of `CHART_TREE_COVER_LOSS_TOKENS`

### Requirement: A guideline ramp is selectable

`CHART_RAMP_TOKENS` SHALL include a `guideline` ramp of six existing tokens: `chart-seq-good-2` followed by `chart-seq-1` to `chart-seq-5`, for a quantity whose first class meets a recommended level. It SHALL declare no new token, and the map legend SHALL read the same tokens. Its colour-vision validation SHALL be recorded in the design system.

#### Scenario: Six classes

- **WHEN** the theme is built with the `guideline` ramp
- **THEN** the visual map has six colours, the first one green

### Requirement: A year slider can be played

`YearSlider` SHALL accept an optional playback control (state and toggle) rendered as a labelled 44 px button beside it, and `useYearPlayback` SHALL advance the year at a fixed interval while playing, clear its timer when it stops or unmounts and never start by itself. A slider without playback SHALL be unchanged.

#### Scenario: No playback

- **WHEN** `YearSlider` renders without the control
- **THEN** its markup is the same as before

#### Scenario: Unmount while playing

- **GIVEN** playback running
- **WHEN** the component unmounts
- **THEN** the timer is cleared

### Requirement: Year axes label both ends and every decade

Every chart whose category axis is a year range (CO2, per-country temperature, the long-run global series and every other annual chart) SHALL build that axis with one shared helper that keeps every year as a category and labels, and ticks, the first year, the last year and the multiples of a step (10 by default, so decades) that sit far enough from both ends (at least half a step, rounded up, and at least an eighth of the range, so the overlap guard never has to choose between an end and its neighbour at 375 px), with the overlap guard kept and the end labels forced on, so the reader always sees where the series starts and ends and labels stay readable at 375 px. Reference-line labels SHALL be short, placed clear of the data line and never clipped at 375 px.

#### Scenario: Short ranges label only their ends

- **GIVEN** a year axis from 1948 to 1952
- **WHEN** the axis is built
- **THEN** all five years are categories and only 1948 and 1952 are labelled and ticked (1950 is closer than five years to both ends)

#### Scenario: Both ends are labelled

- **GIVEN** a year axis from 1990 to 2019
- **WHEN** the axis is built
- **THEN** 1990, 2000, 2010 and 2019 are labelled and ticked, and no other year is

#### Scenario: A decade next to an end is dropped

- **GIVEN** a year axis from 1950 to 2024
- **WHEN** the axis is built
- **THEN** 1950, 1960, 1970, 1980, 1990, 2000, 2010 and 2024 are labelled, and 2020, four years from the end, is not

#### Scenario: A long range keeps more clearance

- **GIVEN** a year axis from 1850 to 2024
- **WHEN** the axis is built
- **THEN** 1850, every decade from 1880 to 2000, and 2024 are labelled; 1860, 1870, 2010 and 2020, each less than 22 years from an end, are not

#### Scenario: A custom step

- **GIVEN** a year axis from 2000 to 2019 built with a step of 5
- **WHEN** the axis is built
- **THEN** 2000, 2005, 2010, 2015 and 2019 are labelled

#### Scenario: One helper for all year charts

- **WHEN** the CO2, per-country temperature, long-run global and every other annual chart option is built
- **THEN** its x axis comes from the shared helper
