/**
 * Categorical chart colors, in the fixed order they were validated in
 * (docs/design-system.md, Color Palettes). Declared as `--chart-N` in
 * `globals.css`; read by name by the theme adapter, never through Tailwind.
 */
export const CHART_COLOR_TOKENS = [
  'chart-1',
  'chart-2',
  'chart-3',
  'chart-4',
  'chart-5',
  'chart-6',
  'chart-7',
  'chart-8',
] as const;

/**
 * Energy mix chart colors, in the order of `ENERGY_SOURCE_IDS`. Declared as `--energy-*` in `globals.css`; read by name by the theme adapter,
 * never through Tailwind. A semantic palette: the order is part of its validation.
 */
export const CHART_ENERGY_TOKENS = [
  'energy-coal',
  'energy-gas',
  'energy-oil',
  'energy-nuclear',
  'energy-hydro',
  'energy-wind',
  'energy-solar',
  'energy-bio',
] as const;

/**
 * Waste treatment colors, in the order of the treatment groups (recycling, composting,
 * incineration, sanitary landfill, other landfill, open dump, uncollected, other). A semantic
 * palette made of existing tokens only: green and teal for recovery, brown for incineration,
 * blue and violet for landfills, amber and red for mismanagement and charcoal for what the
 * source did not separate. The order is part of the palette: every pair, not only the adjacent
 * ones, was checked (docs/design-system.md, Waste treatment and composition).
 */
const CHART_WASTE_TREATMENT_TOKENS = [
  'energy-bio',
  'energy-wind',
  'energy-oil',
  'energy-hydro',
  'energy-nuclear',
  'energy-solar',
  'chart-8',
  'energy-coal',
] as const;

/**
 * Waste composition colors, in the order of the material groups (food and organic, paper and
 * cardboard, plastic, glass, metal, other). Existing tokens only, every pair checked.
 */
const CHART_WASTE_COMPOSITION_TOKENS = [
  'energy-bio',
  'energy-hydro',
  'energy-oil',
  'chart-5',
  'energy-nuclear',
  'energy-gas',
] as const;

/**
 * Tree cover loss colors, in the order of the drivers (permanent agriculture, hard commodities,
 * settlements and infrastructure, shifting cultivation, logging, wildfire, other natural
 * disturbances). A semantic palette made of existing tokens only: yellow and sand for the
 * agricultural drivers, charcoal and violet for mining and built-up land, brown for logging, red
 * for fire and teal for natural disturbances. No cause is green: green reads as forest. The order
 * is the stacking order and part of the palette; every pair was checked
 * (docs/design-system.md, Tree cover loss by cause).
 */
export const CHART_TREE_COVER_LOSS_TOKENS = [
  'chart-4',
  'energy-coal',
  'energy-nuclear',
  'energy-gas',
  'energy-oil',
  'chart-8',
  'energy-wind',
] as const;

/**
 * Plastic waste fate colors, in stacking order (recycled, incinerated, landfilled, mismanaged or
 * littered). Existing tokens only: green for recycling, charcoal for what is burned, violet for
 * landfill and amber for mismanagement. The red and green pair of the waste treatment palette
 * collapses under red-green color blindness, so this set was searched on its own (docs/design-system.md,
 * Plastic pollution page).
 */
export const CHART_PLASTIC_FATE_TOKENS = [
  'energy-bio',
  'energy-coal',
  'energy-nuclear',
  'energy-solar',
] as const;

/**
 * Gain and loss colors of a change around zero drawn as two series (mangrove gain and loss, net
 * tree cover gain and loss), in series order: gain first, loss second. Existing tokens only: the
 * blue of the divergent gain arm and its red-orange loss arm, so polarity reads like the forest
 * change map, and is always doubled by the sign in the axis, tooltip and table.
 */
export const CHART_GAIN_LOSS_TOKENS = ['chart-div-6', 'chart-div-2'] as const;

/**
 * Forest expansion colors, in series order: afforestation, natural expansion, expansion whose
 * split is not reported, and deforestation. Existing categorical tokens only: blue, orange and
 * aqua for the three parts of the expansion, and the red of "loss is warm" for deforestation.
 */
export const CHART_FOREST_EXPANSION_TOKENS = ['chart-1', 'chart-2', 'chart-3', 'chart-8'] as const;

/**
 * IUCN Red List category colors, in the order of `IUCN_CATEGORY_CODES` (LC, NT, VU, EN, CR, EW, EX,
 * DD): seven ordinal steps derived from the sequential heat ramp, least to most intense, and a
 * neutral grey for data deficient. Declared as `--iucn-*` in `globals.css`; read by name by the
 * theme adapter and, through `var()`, by the legend swatches (docs/design-system.md, IUCN Red
 * List categories).
 */
export const CHART_IUCN_TOKENS = [
  'iucn-lc',
  'iucn-nt',
  'iucn-vu',
  'iucn-en',
  'iucn-cr',
  'iucn-ew',
  'iucn-ex',
  'iucn-dd',
] as const;

/**
 * Sequential (choropleth) classes, low to high, in the order they were validated
 * (docs/design-system.md, Color Palettes). Declared as `--chart-seq-N` in `globals.css`;
 * the theme adapter gives them to the visual map, the map legend reads them with `var()`.
 */
export const CHART_SEQUENTIAL_TOKENS = [
  'chart-seq-1',
  'chart-seq-2',
  'chart-seq-3',
  'chart-seq-4',
  'chart-seq-5',
] as const;

/**
 * Good-is-high sequential classes (a share where more is better), low to high: one green
 * family, validated like the heat ramp. Declared as `--chart-seq-good-N` in `globals.css`.
 */
export const CHART_SEQUENTIAL_GOOD_TOKENS = [
  'chart-seq-good-1',
  'chart-seq-good-2',
  'chart-seq-good-3',
  'chart-seq-good-4',
  'chart-seq-good-5',
] as const;

/**
 * Divergent classes of a change around zero, from the loss end to the gain end: a warm loss arm
 * (dark red to light orange), a neutral middle class and a cool gain arm (light to dark blue),
 * three steps each side. Declared as `--chart-div-N` in `globals.css`; validated in
 * docs/design-system.md (Divergent).
 */
export const CHART_DIVERGENT_TOKENS = [
  'chart-div-1',
  'chart-div-2',
  'chart-div-3',
  'chart-div-4',
  'chart-div-5',
  'chart-div-6',
  'chart-div-7',
] as const;

/**
 * Classes of a measure with a guideline: one green class that meets it, then the five heat steps
 * above it. Existing tokens only; validated in docs/design-system.md (Guideline).
 */
export const CHART_GUIDELINE_TOKENS = ['chart-seq-good-2', ...CHART_SEQUENTIAL_TOKENS] as const;

/**
 * Which ramp a choropleth uses: `heat` (yellow to dark red; more is worse or a neutral
 * quantity), `good` (greens; more is better), `divergent` (loss to gain around zero) or
 * `guideline` (green up to a guideline, heat above it).
 */
export type ChartRamp = 'heat' | 'good' | 'divergent' | 'guideline';

export const CHART_RAMP_TOKENS: Record<ChartRamp, readonly string[]> = {
  heat: CHART_SEQUENTIAL_TOKENS,
  good: CHART_SEQUENTIAL_GOOD_TOKENS,
  divergent: CHART_DIVERGENT_TOKENS,
  guideline: CHART_GUIDELINE_TOKENS,
};

/** Fill of a map region without a value. Declared as `--chart-no-data` in `globals.css`. */
export const CHART_NO_DATA_TOKEN = 'chart-no-data';

/** Which colour palette a chart takes its series colours from. */
export type ChartPalette =
  | 'categorical'
  | 'energyMix'
  | 'wasteTreatment'
  | 'wasteComposition'
  | 'plasticFates'
  | 'treeCoverLoss'
  | 'gainLoss'
  | 'forestExpansion'
  | 'iucnCategory';

export const CHART_PALETTE_TOKENS: Record<ChartPalette, readonly string[]> = {
  categorical: CHART_COLOR_TOKENS,
  energyMix: CHART_ENERGY_TOKENS,
  wasteTreatment: CHART_WASTE_TREATMENT_TOKENS,
  wasteComposition: CHART_WASTE_COMPOSITION_TOKENS,
  plasticFates: CHART_PLASTIC_FATE_TOKENS,
  treeCoverLoss: CHART_TREE_COVER_LOSS_TOKENS,
  gainLoss: CHART_GAIN_LOSS_TOKENS,
  forestExpansion: CHART_FOREST_EXPANSION_TOKENS,
  iucnCategory: CHART_IUCN_TOKENS,
};

export type ChartColorToken = (typeof CHART_COLOR_TOKENS)[number];

/** UI tokens the chart theme takes its axis, tooltip, legend and reference-line colors from. */
export const CHART_UI_TOKENS = {
  axisLine: 'line',
  axisLabel: 'fg-muted',
  splitLine: 'line-subtle',
  tooltipBackground: 'surface-raised',
  tooltipBorder: 'line-strong',
  tooltipText: 'fg',
  legendText: 'fg-secondary',
  referenceLine: 'fg-muted',
  referenceLabel: 'fg-secondary',
  mapBorder: 'line-strong',
  mapEmphasisBorder: 'fg',
} as const;

export type ChartUiTokenRole = keyof typeof CHART_UI_TOKENS;

/**
 * Token of the muted series role: the line of a series that gives context without competing
 * with the highlighted ones (for example the earlier years of a multi-year overlay). It is the
 * structural `line-strong` border token, so no new color exists; the theme adapter resolves it
 * and the chart wrapper applies it to series flagged `muted: true`.
 */
export const CHART_MUTED_LINE_TOKEN = 'line-strong';
