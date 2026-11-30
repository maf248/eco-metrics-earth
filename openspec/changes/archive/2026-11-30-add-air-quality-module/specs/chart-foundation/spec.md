## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Charts load lazily with a same-height skeleton

A Client Component `LazyEChart` SHALL import `EChart` on demand, on the client only and without a Suspense boundary, so that a chunk already loaded draws at once. It SHALL render `ChartSkeleton` of exactly the chart's height, shaped like the chart it stands for (a series silhouette or a donut), while the chunk loads, and hydration SHALL keep that skeleton even if the chunk arrived first, so the client matches the server HTML, so the layout does not shift when the chart appears. The page itself SHALL remain a Server Component. ECharts SHALL NOT be part of the JavaScript of routes that do not render a chart.

#### Scenario: Skeleton then chart

- **WHEN** `LazyEChart` renders before the chunk resolves
- **THEN** the skeleton is shown with the same height classes as the loaded chart container

#### Scenario: No layout shift

- **WHEN** the chunk resolves and the chart replaces the skeleton
- **THEN** the container height is unchanged

#### Scenario: Other routes do not load ECharts

- **WHEN** the production build output of a placeholder category route (e.g. `/reforestation/`) is inspected
- **THEN** it references no chunk that contains `echarts`
