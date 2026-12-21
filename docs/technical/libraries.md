# Presentational Libraries — Options and Considerations

Reference notes for choosing the chart, map, and table libraries for `apps/web`.

**Status: research catalogue — decisions live in the Presentation Stack section of `docs/design-system.md`.** The decisions this research informed are Apache ECharts 6 for charts and maps (installed with the CO2 emissions page, which is the first real chart) and hand-rolled tables with no table library. This document keeps the candidates, the spike evidence, and what is still to verify — The gate left for the first real chart — interaction across all five Playwright projects — is recorded under Remaining gates below.

_Screening: 16 Sep 2026. Spike (Recharts vs ECharts, disposable, never merged): 24 Oct 2026. Spike (tables: hand-rolled vs TanStack Table 8 and 9, disposable, never merged): 7 Nov 2026._ Version numbers and project-health claims were accurate then and should be re-checked before acting on them.

## Current stack

|                        |                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework              | Next.js 16 (App Router), React 19                                                                                                                                                                                                                                                                                                                 |
| Styling                | Tailwind CSS v4                                                                                                                                                                                                                                                                                                                                   |
| Dark mode              | Class-based — `@custom-variant dark (&:where(.dark, .dark *))` in `apps/web/src/app/globals.css`, `dark` class toggled on `<html>`                                                                                                                                                                                                                |
| Design tokens          | Semantic color tokens: `:root` / `.dark` values mapped through `@theme inline`; no palette colors in UI components. See `docs/design-system.md`                                                                                                                                                                                                   |
| Charts / maps / tables | ECharts 6.1 installed (line chart, reference lines and a stacked-line confidence band; two chart pages: CO2 emissions and global temperature, the latter with two charts); ECharts `map` series for the CO2 per-capita world map, with a pre-projected geometry asset; no table library; the existing `WaterFootprintTable` is hand-rolled markup |
| Unit tests             | Jest + React Testing Library (jsdom); `jest.setup.ts` already polyfills `ResizeObserver`                                                                                                                                                                                                                                                          |
| E2E                    | Playwright, 5 projects: `chromium-desktop`, `firefox-desktop`, `webkit-desktop`, `mobile-chrome`, `mobile-safari`                                                                                                                                                                                                                                 |
| Bundle analysis        | `analyze` target on `web`                                                                                                                                                                                                                                                                                                                         |

## Charts

| Candidate         | License    | Outcome                                                                                                   |
| ----------------- | ---------- | --------------------------------------------------------------------------------------------------------- |
| **ECharts 6.1**   | Apache-2.0 | **Chosen.** Charts and choropleth in one dependency, richest built-in interaction set                     |
| **Recharts 3.10** | MIT        | Runner-up. Native `var(--x)` theming and keyboard navigation, but fewer built-in interactions and no maps |
| **visx 4.0**      | MIT        | Not spiked — total control, materially more work                                                          |

**Ruled out at screening:** ApexCharts (dropped MIT Jun 2025 — dual license keyed to revenue, not commercial-safe), Nivo (~16 months stagnant, still <1.0), Chart.js (canvas fights both CSS-variable theming and jsdom assertions), Observable Plot (no React components).

### Spike evidence (24 Oct 2026)

Same fake OWID-shaped data in both: multi-series line, stacked area, sorted horizontal bar, donut. Production build (`next build --webpack`), measured against the home page.

|                                                    | Recharts 3.10                             | ECharts 6.1                                                                                                                       |
| -------------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Extra JS on the page (gzip)                        | ~127 KB                                   | ~220 KB (line + bar + pie registered)                                                                                             |
| JS execution, 4 charts (Lighthouse mobile, 4× CPU) | 8.0–8.6 s                                 | 4.6–4.7 s                                                                                                                         |
| Total blocking time, 4 charts                      | 1.6–1.9 s                                 | 1.8–1.9 s                                                                                                                         |
| LCP / CLS with `next/dynamic` + skeleton           | ~1.9 s / 0                                | ~2.0–2.6 s / 0                                                                                                                    |
| Theming                                            | `var(--chart-n)` straight in props        | Needs a token → `rgba()` adapter and `setTheme()`; `var()` and `oklch()` unsupported                                              |
| Built-in interactions                              | Tooltip, keyboard tooltip                 | Legend toggle (unstacks areas), series focus, slice select, animated re-sort, map zoom/pan                                        |
| Keyboard inside the chart                          | Yes (`accessibilityLayer`)                | No — `aria` description only                                                                                                      |
| Server-rendered HTML                               | Empty container                           | Empty container (`renderToSVGString` exists but is static and cannot follow the theme)                                            |
| Next 16 production build                           | No hydration or console errors (Chromium) | No hydration or console errors (Chromium)                                                                                         |
| Jest (jsdom)                                       | Works as is                               | Needs ESM transform + `setPlatformAPI({ measureText })`                                                                           |
| Playwright                                         | —                                         | Renders and repaints on theme toggle in Chromium desktop + mobile emulation; the five-project run comes with the first real chart |

Reading: ECharts downloads more but executes less, so on a real page it does not perform worse than Recharts; the download is deferred with `next/dynamic`. Blocking time grows with the number of charts in either library, hence the few-charts-per-page rule.

Sources for the ECharts theming limits: [apache/echarts#16044](https://github.com/apache/echarts/issues/16044) and [#19743](https://github.com/apache/echarts/issues/19743) (CSS variables, closed as not planned), [#19604](https://github.com/apache/echarts/issues/19604) (modern color syntax, open).

### Reference line (mark line) cost

The global temperature page is the second chart page and the first to need a horizontal reference line, so `MarkLineComponent` is registered in `echartsSetup.ts`. Measured on 25 Oct 2026 by bundling the shared setup (line chart, grid, tooltip, legend, aria, SVG renderer) with webpack in production mode with and without the component: **+5.5 KB gzipped** (183.4 KB to 188.9 KB for the whole ECharts core setup). This is a standalone measurement, not the Next `analyze` target, which could not run while a development server held `.next`. ECharts takes the line stroke and label colors from a `markLine` entry of the theme, which was verified in jsdom (including after `setTheme` on a dark-class change); the option names no color. The confidence band of the long-run chart uses no further component: it is two stacked line series (`stackStrategy: 'all'` so negative bounds stack), colored through the theme by sharing the main series' name.

## Maps — interactive world choropleth

| Candidate                    | License    | Outcome                                                                                            |
| ---------------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| **ECharts geo** (`map`)      | Apache-2.0 | **Chosen** with the charts: `visualMap` classes, hover/select, tooltip, zoom/pan built in          |
| **react-simple-maps 5.0**    | MIT        | Not needed. Revived 28 Aug 2026 after ~3 years dormant — would have required its own POC           |
| **d3-geo + topojson-client** | ISC        | **Build-time only** (root devDependencies): TopoJSON → GeoJSON → Equal Earth, never in the browser |

**Ruled out:** react-leaflet (Hippocratic-2.1 — not commercial-safe; wrapper inactive since Dec 2024), MapLibre GL v6 (WebGL untestable in jsdom, 251KB gz, overkill for per-country fills).

**Spike findings:** `world-atlas` 110m renders well in ECharts once projected with `d3-geo` (Equal Earth); unprojected, antimeridian-crossing countries smear across the map. A map page adds ~74 KB gzipped over a chart page (map module + visualMap ~30 KB, 110m geometry ~37 KB, `d3-geo` ~6 KB).

**Closed (map spike, Nov 2026; shipped with the CO2 per-capita world map):**

- **Source and licence:** `world-atlas` 2.0.2 (ISC packaging of Natural Earth, public domain), pinned as a root devDependency with `topojson-client`, `d3-geo`, `d3-geo-projection` and `i18n-iso-countries`. None of them reaches the browser.
- **Resolution — hybrid.** Measured gzipped as projected GeoJSON: 110m alone 44 KB (drops ~60 small territories: Singapore, Bahrain, Malta, Caribbean and Pacific islands…), an algorithmically simplified "50m lite" 51 KB (rejected: visibly jagged coastlines), full 50m 303 KB. Shipped: 110m plus the 63 territories only 50m has, Antarctica removed — 239 regions, 51.6 KB gzipped.
- **Crosswalk:** resolved at generation time, not at runtime. ISO numeric → alpha-3 with `i18n-iso-countries`, `OWID_KOS` for Kosovo; four regions have no code (N. Cyprus, Somaliland, Indian Ocean Ter., Siachen Glacier) and render as no data. Each feature has a unique `key` the series matches by: matching by a shared `null` code left all but one code-less region with ECharts' default fill. French Guiana is part of France's feature (Natural Earth), so it shows France's value.
- **Delivery:** a static asset (`apps/web/public/geo/world-countries.json`, regenerated with `npm run geo:world`), fetched once per page load and registered once; projecting in the browser would ship `d3-geo` + `topojson-client` (~10 KB gzipped) and CPU work for an output that never changes.
- **Measured cost (production build):** the map series and piecewise `visualMap` add two lazy chunks of 23.3 KB and 13.1 KB gzipped, loaded only by a page with a map, plus the 51.6 KB geometry — about 88 KB gzipped, all after first paint (the map card shows its skeleton meanwhile).

## Flags

Country flags appear in the country combobox. Flags are images, so they are outside the color-token rules; emoji flags are not an option (Windows renders them as two letters).

| Candidate                            | License | Outcome                                                                                                                 |
| ------------------------------------ | ------- | ----------------------------------------------------------------------------------------------------------------------- |
| **flag-icons 7.9.0**                 | MIT     | **Chosen.** SVG flags through CSS classes (`fi fi-ar`); includes `xk` (Kosovo); the browser fetches only rendered flags |
| `circle-flags`, `country-flag-icons` | MIT     | Not evaluated — remain candidates if asset weight becomes a problem                                                     |

**Measured weights of `flag-icons` 7.9.0:** stylesheet 29 KB minified (about 8.7 KB gzipped in the production build); 278 4:3 SVGs, 2.17 MB raw and about 685 KB gzipped as an archive; largest file `sh-ta.svg`, 188 KB (`rs.svg` and `bo.svg` follow). The production build emits both the 4:3 and the 1:1 variants referenced by the stylesheet as hashed static media (556 files), but only the variants of rendered elements are requested. The package has no `exports` map, so `flag-icons/css/flag-icons.min.css` resolves directly.

**Trap:** opening a listbox with every flag rendered would request all of them (about 2.2 MB), so `CountryFlag` renders a flag in a list only when its row intersects the listbox viewport. The stylesheet is imported by the component, but Next bundles CSS per route entry, so it also ships with the other `[category]` pages (about 8.7 KB gzipped); it does not load on the home or data-sources pages.

## Tables

**Decided: hand-rolled tables, no table library.** In the spike, the planned world map's country × year table (216 countries, search, year selector, three sortable columns) built by hand and with TanStack Table 8.21.3 and 9.3.1 behaved identically, with no axe violations in any of them.

- **No gain:** markup, `aria-sort`, the live status and the comparators (locale name order, search ignoring diacritics) are ours either way; a library would only replace the sort and filter state.
- **Cost:** the route ships 3.2 KB of JS gzipped by hand, against 14.3 KB with v9 and 16.2 KB with v8, for the same behavior.
- **Friction:** TanStack's `sortUndefined` only handles `undefined`, while a missing value here is `null`.
- **v8 ruled out:** no release since Apr 2025, and it calls `Date.now()` during render in development, which Next 16 reports as an error.

**When to reconsider** (TanStack Table v9 first): pagination or virtualization, multi-column sorting, column visibility or resizing, grouping, row selection, or server-side sorting and filtering.

**Not spiked:** AG Grid Community 36 (~150–300 KB gzipped, and its DOM competes with hand-rolled Tailwind tables).

**Ruled out at screening:** MUI X DataGrid (drags MUI Core + emotion into a Tailwind-only app), Glide Data Grid (canvas, peers not published for React 19), react-data-grid (perpetual beta since 2022).

## Remaining gates

- **Chart interaction across the five Playwright projects — passed (24 Oct 2026).** The CO2 emissions page (first real ECharts chart, SVG renderer) ran in `chromium-desktop`, `firefox-desktop`, `webkit-desktop`, `mobile-chrome` and `mobile-safari`: chart render, country selection, metric toggle, keyboard flow on the combobox, theme repaint and axe, with no console errors or hydration warnings. This closes the gate the spike left open (it covered Chromium only). Firefox, WebKit and the two mobile projects run the `@smoke` subset; the interaction cases run on `chromium-desktop`.
- **Flag requests:** after opening the 217-option country list, the page requests only the flags of the rows in view (asserted below 40 requests in E2E), not the full set.

## Evaluation gates

Every candidate is judged with evidence, not intuition:

- **License** is commercial-safe. A failure here ends the evaluation immediately.
- **React 19 / Next 16 App Router** compatibility, with no SSR crash or hydration mismatch.
- **Theming** integrates with the token mechanism of `docs/design-system.md`.
- **Testability** in jsdom + RTL, and deterministic interaction in Playwright across all five browser projects.
- **Accessibility**, maintenance health, and **measured** bundle impact via the `analyze` target — measured, not estimated.

Practices that carry over to any future spike:

- **Choose the SVG renderer over canvas** wherever the library offers a choice. Canvas output is invisible to both jsdom assertions and Playwright locators.
- **POC code is disposable.** Keep it on a local branch outside `main`/`develop`, out of `apps/web/src/app/` in anything that ships, and delete it once the conclusions are recorded here.
- **Do not build into `.next` while `next dev` is running** — it clobbers the dev server. Stop it, or point `distDir` elsewhere with a temporary, uncommitted `next.config.ts` tweak.
