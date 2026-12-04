# Design

Read first: `AGENTS.md` ("Adding an OWID-backed category", "Multi-provider categories use sectioned
pages", "Provider snapshots", "E2E never reaches live providers", Known Constraints),
`docs/design-system.md` (all of "Multi-provider pages and overlay charts", "Degraded provider
states", Chart rules, the glacier melting and deforestation conventions),
`docs/data-sources/plastic-pollution.md`, and the archived changes
`2026-12-03-add-glacier-melting-module` (bundled dataset, generator, sectioned page) and
`2026-11-30-add-air-quality-module` (OWID live plus bundled datasets, monthly check).

## Context

Every source was checked at its origin on 4 December 2026. The code-relevant facts were re-verified
against the live responses while writing this change (marked "verified").

| Data                                                                                           | Source                                                                                              | Access                                                                                                            | Rights                   |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------ |
| Plastics use, waste by fate, leakage to the environment, rivers and ocean, 15 regions, to 2019 | OECD, _Global Plastics Outlook_ (2022), dataflows `DSD_PU@DF_PU`, `DSD_PW@DF_PW`, `DSD_PL@DF_PL`    | OECD SDMX API, no key, **bundled** (6 flows, 0.4 to 1.3 MB each as CSV)                                           | CC BY 4.0                |
| Projections 2019 to 2060, three scenarios                                                      | OECD, _Policy Scenarios to 2060_ (2022), `DSD_PU_P@DF_PU_P`, `DSD_PW_P@DF_PW_P`, `DSD_PL_P@DF_PL_P` | Same API, **bundled**                                                                                             | CC BY 4.0                |
| Plastic pollution by country, 2020 (total, per person, waste generation per person)            | Cottom et al. 2024, _Nature_ 633, doi:10.1038/s41586-024-07758-6                                    | OWID charts `plastic-pollution` (indicator 1134064) and `plastic-waste-vs-pollution` (1134067, 1134053); **live** | CC BY 4.0 (CC0 on Dryad) |
| Great Pacific Garbage Patch                                                                    | Lebreton et al. 2018, _Sci Rep_ 8:4666, doi:10.1038/s41598-018-22939-w                              | Cited figures, **bundled**                                                                                        | CC BY 4.0                |
| Floating plastic in the ocean (methodology note)                                               | Kaandorp et al. 2023, _Nat Geosci_ 16:689, doi:10.1038/s41561-023-01216-0                           | Cited figure, **bundled**                                                                                         | CC BY 4.0                |

Facts verified on 4 December 2026:

- All six OECD flows answer `200` without a key, version `1.0`, with `last-modified: 2024-07-26`
  and the same bytes on two consecutive requests. The flows carry the annotation
  `NonProductionDataflow: true` (see Risks). `DF_PL_2019` also answers but is not used (Decision 4).
- Historical flows have **no `W` (World) row** for the by-region measures; the 15 regions are `CAN`,
  `USA`, `EUOECD`, `OECDA_O`, `OECDS`, `OECDEXEU`, `EUXOECD`, `ESXOECD_O`, `CHN`, `IND`, `A8`, `F98`,
  `F_O`, `O6`, `S_O`. The use **by application, polymer and primary or secondary** (`PU_APP`,
  `PU_POLYM`, `PU_TYPE`) exists **only as `W`** (World): there is no regional breakdown of it. The
  projections carry `W` rows by scenario; the **regional projections exist for the Baseline only**.
- 2019 world values (sums of the 15 regions): plastics use 459.7 Mt (primary 430.6, secondary
  29.1; packaging 142.6, building and construction 76.9); waste 353.3 Mt = landfilled 173.8,
  incinerated 67.3, mismanaged 78.3 plus littered 1.07 (79.3 together), recycled 32.8 (9.3%); in
  2000 the waste was 156.2 Mt with 3.7% recycled; aquatic leakage 6.10 Mt, transport to oceans
  1.66 Mt a year, stock in rivers and lakes 109.4 Mt and in the oceans 30.4 Mt.
- 2060 (`W` rows): Baseline waste 1,014.1 Mt, leakage 44.2 Mt, ocean stock 145.0 Mt, use 1,230.6 Mt;
  Regional Action waste 836.7, leakage 20.1, ocean stock 123.2, use 1,018.1; Global Ambition waste
  679.5, leakage 6.4, ocean stock 103.2, use 827.1.
- Cottom et al. through OWID: 2020 only, 241 country-code entities sum to 52.09 Mt (World:
  52.106 Mt); the largest totals are India 9.28, Nigeria 3.53, Indonesia 3.35, China 2.81 and
  Pakistan 2.57 Mt; the largest per person are Vanuatu 25.2, Haiti 23.4 and South Sudan 20.8 kg.

## Decisions

### 1. Five endpoints, five sections, one provider state each

| Endpoint (`/api/v1/plastic-pollution/...`) | Section                         | Provider                                 | Kind                                         |
| ------------------------------------------ | ------------------------------- | ---------------------------------------- | -------------------------------------------- |
| `plastics-use`                             | Plastics use                    | OECD                                     | static (bundled), no `502`                   |
| `waste`                                    | What happens to plastic waste   | OECD                                     | static (bundled), no `502`                   |
| `leakage`                                  | Leakage to nature and the ocean | OECD (and Lebreton et al. cited figures) | static (bundled), no `502`                   |
| `countries`                                | By country                      | OWID (Cottom et al.)                     | live, snapshot `plastic-pollution-countries` |
| `outlook`                                  | Outlook to 2060                 | OECD                                     | static (bundled), no `502`                   |

One envelope, `meta.source`, snapshot (live only) and `502` per endpoint, one `ProviderPageState`
per section, registered with `defineSectionedProviderCategoryPage` (`plasticsUse`, `waste`,
`leakage`, `countries`, `outlook`). The four OECD endpoints read slices of one bundled file; they
are separate endpoints so each section has its own state and the wire contract follows the glacier
melting and air quality precedent. Static endpoints never answer `502` and carry no `stale`.

### 2. The open point: why historical `PL_MLW` (19.18 Mt) differs from the projections' 2019 (22.06 Mt)

**Evidence (verified 4 December 2026, from the six CSVs):**

- Historical `PL_MLW` ("Plastic Leakage from Mismanaged and Littered Waste", `TOTAL`), sum of the 15
  regions in 2019: **19.177 Mt**.
- The projections' 2019 leakage, `PL_PROJECTION` of `W`, Baseline: `TOTAL` 22.062 =
  `MACROPLASTICS` 19.378 + `MICROPLASTICS` 2.684. The sum of the 15 regions of
  `PL_REGION_PROJECTION` gives the same three numbers (22.062, 19.377, 2.682).
- `DF_PL_2019` (leakage by source, 2019) has `TOTAL_MACROPLASTIC` 19.44 =
  `MISMANAGED` 18.106 + `LITTERING` 1.070 + `MARINE_ACTIVITIES` 0.264, and `TOTAL_MICROPLASTIC` 2.684.
- 18.106 + 1.070 = 19.176, which is `PL_MLW` to within rounding. The littered waste of `DF_PW` in 2019
  is 1.070 Mt, the same number as `LITTERING`.
- The aquatic measures are continuous across the two dataflows: 2019 leakage to water 6.09622
  (historical) versus 6.09622 (projection `W`), stock in oceans 30.408747 versus 30.408751.

**Conclusion.** `PL_MLW` is the **macroplastic leakage from mismanaged waste and littering only**:
it leaves out microplastics (2.68 Mt: tyres, textiles, pellets, paints and others, which do not
come from waste) and, in the macro total, marine activities (0.26 Mt, 2019 of `DF_PL_2019`). The
projections' `TOTAL` is **macro plus micro**. The remaining 0.2 Mt between 19.18 and 19.38 is the
projection model's own 2019 macro value (it differs by under 1% per region), not a different
quantity.

**Decision.** One definition of "leaked to the environment" on the whole page: **the projections'
`TOTAL` (macroplastics plus microplastics), 22.1 Mt in 2019**, taken from `DSD_PL_P` (Baseline
2019, by region and for the world) for the 2019 figure and from the scenarios for 2060, and
**always shown with its macro and micro parts** (19.4 and 2.7 Mt). The historical `PL_MLW` series
is **not used and not bundled**: it is a different, narrower measure that would put 19.2 next to
22.1 for the same year, and the OECD publishes no annual history of the total. Consequences:

- Leakage to the environment is a single year (2019) in section 3 and a 2019 to 2060 line in section
  5; there is no 1990 to 2019 leakage line. The history shown in section 3 is the **aquatic**
  stock and flows (`PL_AQ_O`, 2000 to 2019), which are continuous with the projections.
- Where the page says "22 Mt" it names 2019 and the OECD; the first point of every outlook line is
  the same 2019 number as the key figure (Baseline 22.06; the two policy scenarios start at 22.08,
  both 22.1 Mt rounded to one decimal, which the table shows).
- The funnel (Decision 6) is built so no step contradicts another.
- A test asserts, on the committed file, that the 2019 total equals macro plus micro within 0.01 Mt,
  that the 15 regions add up to the world within 0.01 Mt and that the Baseline 2019 outlook point
  equals the section 3 value.

### 3. Bundled OECD dataset and its generator

`scripts/generate-plastic-pollution-data.mjs` (`npm run data:plastic-pollution -- --retrieved
YYYY-MM-DD`) downloads the six dataflows itself from the OECD SDMX API (no key, no local folder:
`https://sdmx.oecd.org/public/rest/data/OECD.ENV.EEI,<dataflow>,1.0/all?dimensionAtObservation=AllDimensions&format=csvfilewithlabels`),
with the same retry rule as the check scripts (429 and 5xx retried, anything else an error), and
writes `apps/api/src/modules/plastic-pollution/data/plastic-pollution-oecd.json`. Pieces:

- `scripts/lib/plastic-pollution-source.mjs` (with `.d.mts`): the source identity, no file or
  network access, so Jest can import it: the agency (`OECD.ENV.EEI`), the six dataflows (id,
  version `1.0`), the expected CSV header of each, the region codes with their English labels, the
  scenario codes and ids, the end-of-life fate codes and the `lastModified` of the release
  (`2024-07-26`), and `contentHash` per dataflow (SHA-256 of the sorted data lines).
- `scripts/lib/plastic-pollution-transform.mjs` (pure, with `.d.mts`): CSV parsing (quoted cells),
  per-flow validation, assembly of the output. Rows are sorted by their keys, so **the same input
  gives the same bytes**. The generator also records each flow's `contentHash` in the output
  (`sources`), which the monthly check compares with a fresh download.

The transform **fails the run, naming the dataflow, region or year**, when: a flow's header is not
the expected one; a required measure or code is missing; a region is not one of the 15; a value is
not a finite number; a series is not contiguous over its expected years (use 1990 to 2019, waste
and aquatic 2000 to 2019, outlook 2019 to 2060); the regions do not add up to the OECD's own `W`
row where one exists (use by application, polymer and type versus the sum of the regional use,
and the projections' `W` against the sum of the regions) by more than 0.5% in any year; waste
fates do not add up to the `TOTAL` fate within 0.01 Mt; or a flow is empty.

**World** is computed as the sum of the 15 regions for every historical by-region series (the
historical flows have no `W` row) and documented under "Computed by eco-metrics earth" in the data
source doc. For the use breakdown (application, polymer, primary and secondary) and for the
projections the OECD's own `W` rows are used, after the check above that they agree with the
regional sums. Where the page needs a World value that exists both ways (2019 waste), the numbers
are equal to three significant figures (waste 353.29 Mt both ways).

### 4. What is bundled (and what is not)

- **Not used:** `DSD_PL_2019@DF_PL_2019` (leakage by source: tyres, textiles, and so on) and the
  historical `PL_MLW`. The macro and micro totals needed come from `DSD_PL_P` and match
  `DF_PL_2019` for micro exactly and for macro within the 0.26 Mt of marine activities (Decision
  2); the by-source split is a microplastics story, out of scope. The monthly check compares the
  six used dataflows only, and reports any other plastics-family dataflow of the agency (id with a
  `PL`, `PU`, `PW` or `PLC` segment) that is not on its known-ignored list (the 2019 snapshots and
  the two greenhouse gas lifecycle flows), so a new edition or flow is noticed.
- **Not bundled:** polymer breakdown (`PU_POLYM`) and the regional use by application (it does not
  exist). The charts use application and primary versus secondary only, which are the two the page
  tells. Polymers are recorded as a deliberate omission in the data source doc.
- **Plastics use projections** (`DF_PU_P`): the world total per scenario (`PU_TYPE_PROJECTION`
  `TOTAL`, 2019 to 2060) is bundled for one sentence of the outlook section. It is not a fourth
  toggle metric (the toggle is the three the user decided).

### 5. Payloads

All year-aligned arrays have index `i` for the year `startYear + i`; `null` means no value, never
zero, in the `countries` payload only: the OECD series (use, waste, leakage, outlook) are dense and
contain no `null`. Millions of tonnes (Mt), 3 decimals (the source's own precision), except where stated.

| Endpoint       | Content                                                                                                                                                                                                                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plastics-use` | `startYear` 1990, `endYear` 2019, `unit` `Mt`, `dataset` (title, citation), `world` (`use[]`, `primary[]`, `secondary[]`), `applications`: `{ id, name, values[] }` for the 13 applications (the `TOTAL` is the world `use`), `origin` (no regional use: the section has no region selector)                  |
| `waste`        | `startYear` 2000, `endYear` 2019, `unit`, `dataset`, `regions`: `{ id, name, recycled[], incinerated[], landfilled[], mismanaged[] }` for World (computed) then the 15, `origin`. `mismanaged` is the OECD's mismanaged **plus littered** (Decision 7). The total is not carried                              |
| `leakage`      | `startYear` 2000, `endYear` 2019, `unit`, `dataset`, `regions`: `{ id, name, toWater[], toOcean[], riversStock[], oceanStock[] }` for World then the 15; `environment`: `{ year: 2019, regions: [{ id, macro, micro }] }` (World first); `garbagePatch` and `floatingPlastic` cited figures (below); `origin` |
| `countries`    | `year` 2020, `unit` `t`, `perCapitaUnit` `kg`, `dataset`, `origin` (Cottom et al.), `openBurningShare` (cited), `entities`: `{ code, total, perCapita, wastePerCapita }` for World and every allowlisted country, each value a number or `null`                                                               |
| `outlook`      | `startYear` 2019, `endYear` 2060, `unit`, `dataset`, `scenarios`: three, in the order `baseline`, `regional-action`, `global-ambition`, each `{ id, name, waste[], leakage[], leakageMacro[], leakageMicro[], oceanStock[], use[] }`, `origin`                                                                |

Notes:

- **Derived values are not in the payload.** Totals, shares (recycled %), the funnel, the macro and
  micro percentage, regional ranks, the growth factor and the class assignment of the map are pure
  functions in the web (`lib/plasticPollution*.ts`), like the glacier and air quality figures.
- **Cited figures** live in a second bundled file,
  `apps/api/src/modules/plastic-pollution/data/plastic-pollution-cited-figures.json`, edited by
  hand (it is not generated), validated at startup, and served inside the payloads that show them:
  - `garbagePatch` (Lebreton et al. 2018): `massTonnes` 79,000 (lower bound) with `rangeTonnes`
    [45,000, 129,000], `areaKm2` 1,600,000, `fishingNetShare` 0.46 (at least), `microplasticPieceShare`
    0.94, `microplasticMassShare` 0.08, `years` 2015 to 2016, with the citation and DOI.
  - `floatingPlastic` (Kaandorp et al. 2023): `massTonnes` 3,200,000, `year` 2020, citation and DOI.
  - `cottomOpenBurningShare` 0.57 (Cottom et al. 2024), citation and DOI.
    Each figure carries its own `origin` (producer, citation, DOI, license URL), so the page names
    it next to the number and `/data-sources/` lists it. Values are checked against the papers at
    implementation (task 2.4) and the check date is recorded in the data source doc.
- **Size.** The OECD file is the few hundred kilobytes of 16 regions times a handful of series
  times 20 to 42 years; the scenarios add 3 times 42 values per series. Well under the 2 MB Next
  fetch cache limit, and no payload exceeds about 60 kB.
- **Region labels** are a developer constant in the API (`plastic-pollution.constants.ts`) built
  from the OECD's own labels with short English names: World; Canada; United States; EU countries
  in the OECD; Other OECD America; OECD Asia; OECD Europe outside the EU; EU countries outside
  the OECD; Other non-OECD Eurasia; China; India; Latin America; Middle East and North Africa;
  Other Africa; Australia and New Zealand; Other Asia. The payload carries `id` (the OECD code, and
  `world`) and the name; names never come from the file. The page does not list members of a
  region (the OECD's membership is documented at the source).

### 6. Section 3: the funnel is consistent by construction

Funnel for one year (2019, the last year of the file; the section says "2019"): five steps with
their values, for the region selected.

1. **Plastic waste** (`waste`: the four fates summed): 353 Mt in the world.
2. **Mismanaged or littered** (`mismanaged`): 79 Mt.
3. **Larger pieces leaked to nature** (`environment.macro`): 19 Mt.
4. **Reached rivers, lakes and the ocean** (`toWater`): 6.1 Mt.
5. **Reached the ocean that year** (`toOcean`): 1.7 Mt.

Beside step 3, outside the chain, a side note: "plus 2.7 Mt of microplastics (from tyres, textiles
and other sources, not from waste): 22 Mt leaked to nature in all". Every step of the chain is part
of the step before it; the 22 Mt total (macro plus micro) is not a step, because its microplastic
part does not come from mismanaged waste, and putting 22 under 79 would say it did (review fix: the
first draft had `macro + micro` as step 3). The OECD defines step 4 as leakage "from mismanaged
waste and litter" (macroplastics), consistent with a macro step 3. Rules that keep it honest: the
values decrease from step 1 to step 5 for World and for every region (verified on 4 December 2026
for all 15 regions) and the unit test asserts it on the committed file; steps 2 and 3 are different
measures (waste that is badly managed versus what actually escapes), and the labels say so. Values:
whole Mt from 10 Mt, one decimal from 1 to 10 Mt, two significant figures under 1 Mt (small regions
reach 0.002 Mt, which one decimal would print as 0.0). The funnel is a strip of five
figures with connecting arrows drawn in text and CSS (a `<ol>` read in order), not an ECharts
funnel (an ECharts funnel would draw widths for numbers that span three orders of magnitude, so
the small steps would be invisible, and the strip carries the exact numbers as text).

Below the strip: an **area chart of the accumulated stock** in rivers and lakes and in the ocean,
2000 to 2019, for the selected region (two series, first two palette slots, `RenderWhenVisible`),
with a `YearDataTable` (year, to water, to the ocean, stock in rivers and lakes, stock in the
ocean). Then the **Great Pacific Garbage Patch card**: "At least 79,000 tonnes (45,000 to 129,000)
of plastic float in the patch, over 1.6 million km2", "at least 46% of the mass is fishing nets",
"microplastics are 94% of the pieces but 8% of the mass", each number from the payload, with the
Lebreton et al. credit (`OriginCredit`). The card is a static fact card, not a chart, and not tied
to the region selector (it says so by sitting under its own `<h3>`).

### 7. Section 2: how `LIT` (littered) maps into the four fates

The OECD waste fates are `REC`, `INC`, `LAN`, `MIS` and `LIT`, which add up to `TOTAL` (verified:
32.83 + 67.30 + 173.84 + 78.26 + 1.07 = 353.29). The **projection** flows have no `LIT` code:
their `MIS` is 79.29 Mt in 2019, against 78.26 + 1.07 = 79.33 in the historical flow. So in the
OECD's own projection data littered waste is inside "mismanaged". Decision: **`LIT` is folded
into `mismanaged`** (label "Mismanaged or littered"), giving four stacked fates that add to the
total, consistent with the outlook and with the funnel's step 2 (79.3). A note under the chart
says the series includes littered plastic, in the OECD's wording, without a number (littered
waste is not carried separately in the payload).

**Chart.** 100% stacked bars (`LazyColumnEChart`) per year 2000 to 2019, order bottom to top:
recycled, incinerated, landfilled, mismanaged or littered. A region selector (a `MeasureToggle`
radio group is too wide for 16 options, so a native `<select>` labelled "Region", World default,
keyboard operable, with a polite live region announcing the change) drives chart and table. Nothing
relies on color alone: every series has a text legend, and the last bar carries direct value labels
(share, whole percent) on each segment. The tooltip prints the year, each fate in Mt and in percent.
Table: `YearDataTable`, year, the four fates in Mt, total, recycled share.

Choropleth-style semantic colors are not used; the four fates use categorical slots with the
`good` meaning only where the palette already has it. The coder reads `docs/design-system.md`
(Waste treatment palette) and reuses the waste treatment tokens (recycled, incinerated, landfill,
other) if they map without implying a different story; if they do not, the existing categorical
tokens are used. No new token either way.

### 8. Section 4: Cottom et al. through OWID

- `PlasticCountriesService` on `OwidClient`: `getGrapherSeries('plastic-pollution', { column:
'plas_em', tab: 'chart', country: <allowlist> })` and `getGrapherSeries('plastic-waste-vs-pollution',
{ column: 'plas_em_per_cap' / 'pwg_per_cap', tab: 'chart', country: <allowlist> })`, plus
  `getIndicatorMetadata(1134064)` (and a check of the units of the other two). **Chart tab check
  (verified 4 December 2026):** `plastic-pollution` is a map-first chart whose default selection is
  five countries; without `tab`, or with `tab=map`, the CSV holds every entity (256 rows, 241 with
  a 3-letter country code) and ignores `country`, while `tab=chart` returns only the countries
  asked for. `plastic-waste-vs-pollution` is a scatter plot whose CSV holds every entity with or
  without `country`. Both use short column names `plas_em`, `plas_em_per_cap`, `pwg_per_cap`
  (verified). The coder passes the explicit allowlist and the explicit tab, and the builder keeps
  only allowlisted codes (and World), so the answer never depends on the chart's default tab or
  selection. The exact column names, the units (`t`, `kg/person`) and the year (2020 for every
  row) are asserted; a unit or year that changed is a `ProviderDataError`.
- Pure exported builder `buildPlasticCountriesData`: allowlisted countries plus World, each value
  `null` when blank (never zero), year 2020, `origin` Cottom et al. (static constant
  `COTTOM_ORIGIN`, registered through `registerCategory('plastic-pollution', [COTTOM_ORIGIN])` on
  `OwidProviderStatus`, never a second `owid` catalog entry), `recordProviderUpdate` after each
  fresh result. The service returns `ProviderSnapshotService.resolve('plastic-pollution-countries',
() => this.assemble())`; the controller passes `fetchedAt` and `stale` to `buildOwidEnvelope`.
  Missing World total or fewer than 150 countries with a total is a `ProviderDataError`.
- **Fixtures:** `apps/web/e2e/fixtures/owid/plastic-pollution.csv`,
  `plastic-waste-vs-pollution.csv` and the metadata JSON of the three indicators, trimmed to the
  entities the page needs, with the README of capture date, URLs and hand edits; routes on the
  fixture server. API test fixtures captured once from the exact URLs.
- **Note on the page** (decision: Cottom only here, with a note): "This estimate also counts
  plastic burned in the open, so it is higher than the OECD's 22 Mt: about 52 Mt in 2020, of which
  about 57% was burned in the open." The 52 comes from the World entity of the payload, the 57%
  from `openBurningShare`; neither is hard-coded in copy.
- **Map and classes.** The existing `ChoroplethMap` with the `sequential` ramp (the yellow to red
  of the CO2 map: five fixed classes plus "No data", text legend with `MapLegend`). Two class sets
  (one per measure), fixed, chosen from the distribution of the 2020 values (verified 4 December
  2026; the middle class is thin on purpose because the distribution is bimodal: countries that
  manage their waste emit under 1 kg per person, the rest 5 to 25):

  | Measure    | Class upper bounds        | Labels                                                     | Countries per class (approx.) |
  | ---------- | ------------------------- | ---------------------------------------------------------- | ----------------------------- |
  | Per person | 1, 5, 10, 15 kg           | `< 1 kg`, `1–5 kg`, `5–10 kg`, `10–15 kg`, `≥ 15 kg`       | 88, 11, 53, 60, 26            |
  | Total      | 10, 100, 500 and 1,000 kt | `< 10 kt`, `10–100 kt`, `100–500 kt`, `0.5–1 Mt`, `≥ 1 Mt` | 126, 43, 48, 16, 8            |

  Named constants (`PLASTIC_MAP_CLASS_BREAKS`), documented in the design system with the counts.
  The counts are re-verified against the allowlisted countries at implementation; if a class holds
  fewer than 5 countries the breaks are reconsidered before shipping. A `MeasureToggle` "Total /
  Per person" (default per person, because totals map population; the label says which) switches
  the measure. A sortable ranking table (`SortHeader`, `aria-sort`, rank): country, total, per
  person, plastic waste per person; default sort by the selected measure; ranks follow the sort.
  A note says totals show which countries pollute most and per-person values show where waste
  is managed worst. The map has an `aria` description, a text legend and the ranking table as its
  data table (keyboard reachable, the class is also in the table through the value). No country is
  highlighted and none is selected by default.

### 9. Section 5: scenarios

Line chart (`LazyEChart`), one line per scenario (three categorical slots, text legend, end-of-line
labels), 2019 to 2060, a `MeasureToggle` "Plastic waste / Leaked to nature / Accumulated in the
ocean" (the three metrics decided; default leaked to nature). The value axis starts at zero (they
are magnitudes: see Decision 12). World only: the OECD publishes the policy scenarios for the world
and the regional projections for the Baseline only, so the **region selector does not apply to
this section** and a sentence says so. Table: `YearDataTable` at every fifth year (2019, 2020,
2025, ..., 2060) with the three scenarios for the selected metric. A sentence states, from the
payload, the 2060 values of the three scenarios for the selected metric and the Baseline growth of
plastics use (459.7 to 1,230.6 Mt, 2.7 times). Scenario names are the OECD's, shortened:
"Baseline", "Regional Action" (OECD: "Region Action policy scenario") and "Global Ambition".
A note says the 2019 start of the two policy scenarios differs from the Baseline by under 0.1%
(22.08 versus 22.06 Mt), a model artifact, and that these are scenarios, not forecasts.

### 10. The page

Order: intro, key figures, five sections, methodology note, related links. Every section is a card
with its own `<h2>` carrying the keyword ("Plastics use", "What happens to plastic waste",
"Plastic leakage into nature and the ocean", "Plastic pollution by country", "Plastic pollution
outlook to 2060") and its own provider state (`ProviderSection`, shared with the glacier melting and ocean health pages): a stale
notice under its heading, an outage replaces its body, a failed read renders nothing. A section
whose region selector exists keeps its own selection (no shared state across the cards: the sections
are independent provider states, and a shared selector would couple them).

**Intro** (derived from the `waste` payload, never hard-coded; the user's sentence adjusted, see
below): "Of the plastic we throw away, less than 1 tonne in 10 is recycled. The rest is buried,
burned or ends up in nature, and some of it ends up in the ocean." The first clause is built from
the world recycled share of the last year: below 10% it reads "less than 1 tonne in 10 is
recycled", otherwise "N% is recycled" (whole percent). **Wording change to flag:** the requested
sentence said "less than 1 in 10 pieces". The OECD data is in tonnes, not pieces, so "pieces"
would claim something the data does not measure; "tonne" states what is measured. With no `waste`
payload no intro is rendered.

**Key figures** (a panel of three, numbers only, each derived from its own section payload; a
section without a payload contributes no figure; none when none; the `OceanKeyFigures` format:
label, value, one or two lines, a method line, the source):

1. _Plastic waste that gets recycled_ (`waste`): **9%** (2019: `recycled / total` of the world
   rounded to a whole percent). Lines: "32.8 Mt of 353 Mt of plastic waste in 2019; it was 4% in
   2000". Method: the OECD's estimate for 2019, recycled after losses at sorting and recycling.
   (The 2000 share is from the same payload.) Source: OECD.
2. _Plastic that leaks into nature each year_ (`leakage`): **22 Mt** (2019, macro plus micro).
   Lines: "19.4 Mt larger pieces and 2.7 Mt microplastics"; "6.1 Mt of it reaches rivers, lakes and
   the ocean". Method: the OECD's modelled estimate of 2019, mismanaged and littered waste plus
   microplastic sources, not counting plastic burned in the open. Source: OECD.
3. _Plastic already in the ocean_ (`leakage`): **30 Mt** (the 2019 stock in oceans). Lines: "109
   Mt more in rivers and lakes"; "1.7 Mt more reached the ocean in 2019". Method: the stock
   the OECD model has accumulated by 2019; other estimates differ (see the methodology note). Source:
   OECD.

Figures 2 and 3 come from the same section, so a failed `leakage` read takes both away. The numbers
on 4 December 2026 are the ones above; tests pin them with the real data, never constants in copy.

**Methodology note** (server-rendered text, after the sections): what the OECD estimates are
(model estimates for 15 regions, 2019 the latest year, not measurements), that leakage is not
counted the same way by Cottom et al. (open burning, section 4), that "estimates of plastic in
the ocean vary widely: the OECD puts the accumulated stock at about 30 Mt in 2019, while Kaandorp
et al. estimate about 3.2 Mt of buoyant plastic in 2020; floating plastic is only part of all
plastic in the ocean", the World-is-a-sum rule, the data dates and a link to `/data-sources/`.
The Kaandorp figure is read from the `leakage` payload (`floatingPlastic`), cited with its
`OriginCredit`, and appears only here.

**Cross-links.** A `RelatedCategoryLinks` component (server-renderable, `NavigationLink` with
trailing-slash hrefs, titles from `getCategoryTitle`, no BFF data) at the end of the page lists
`waste-recycling` ("how much municipal waste countries generate and recycle") and `ocean-health`
("how the ocean's temperature, sea level and acidity are changing"). The two target pages gain the
same component with `plastic-pollution`. It renders nothing for a category that is not live.

**Metadata.** The `<title>` override keeps the canonical rule that the whole title is at most 60
characters (`Category titles fit a search result`): the requested "Plastic Pollution by Country &
Ocean Plastic Data" is 49 characters, 69 with the ` | eco-metrics earth` suffix, so it **cannot
be used**. Decision (user, 4 Dec 2026): **"Plastic Pollution & Ocean Plastic Data"** (38, 58
with the suffix). The `<h1>` and the navigation label stay "Plastic Pollution". "By country"
is carried by the description and the section headings. The live description (replacing the
placeholder; 110 to 160 characters, unique, names the data and the producers):
"Plastic pollution data: use, waste fate, leakage into rivers and the ocean, pollution by country and the 2060 outlook. Data from OECD and Our World in Data."
The home card summary: "How much plastic we use, what happens to the waste, how much reaches the ocean and which countries pollute most." (112 characters). The exact strings and counts are pinned by tests.

**Structured data.** One `Dataset` built with `buildMultiProviderDatasetJsonLd` from the sections
that are shown: `variableMeasured` per shown section, `isBasedOn` the providers and origins present
(OECD, Our World in Data, Cottom et al., Lebreton et al.), each a `CreativeWork` with its license
URL (all CC BY 4.0, so the page license is CC BY 4.0), `temporalCoverage` from the earliest start
to the latest end of the shown sections (1990 to 2060). An unavailable or failed section
contributes nothing; with none, no `Dataset`.

**Provider freshness and sitemap date.** The OECD sections are always fresh and dated
`meta.source.lastUpdated` = `2024-07-26` (the `last-modified` of the release); `countries` uses the
OWID defaults and is dated by its indicator metadata (`2026-01-14` at capture). The sitemap
`lastModified` is the latest of the section dates.

### 11. Accessibility and review

Every chart has its data table (`YearDataTable` / `RowDataTable` in a `DataTableDisclosure`) and an
`aria.label.description` of its own; the map has the ranking table. Nothing relies on color alone:
stacked series have a text legend and last-bar labels, map classes have a text legend, scenario
lines have end labels. Toggles are `MeasureToggle` radio groups and the region selector is a
labelled native `<select>`; both announce changes in a polite live region. Targets keep 44 px.
Both themes and 360 px are reviewed; the axe E2E runs in both themes.

### 12. Chart axis rules

The use, waste and outlook charts are magnitudes: value axes start at zero (the same exception as
the sea ice extent, documented in the design system). The 100% stack is bounded 0 to 100. The
stock area chart starts at zero. Nothing is interpolated: the countries values that are `null` leave no mark on the map.

### 13. Monthly source check

`scripts/check-plastic-pollution-source.mjs` and `.github/workflows/plastic-pollution-data-check.yml`
(cron `41 9 1 * *`, `workflow_dispatch`, `contents: read`, `issues: write`, deduplicated by exact
title `Plastic pollution datasets: new OECD data available`, never pushes or deploys), pattern of
`check-air-quality-source.mjs` and `air-quality-data-check.yml`. It reports a finding when, for the
OECD agency: a used dataflow is missing or has a newer version than the recorded one (from the
dataflow list `https://sdmx.oecd.org/public/rest/dataflow/OECD.ENV.EEI/all/latest?references=none`);
a downloaded flow's CSV header differs from the recorded one (structure); the SHA-256 of a flow's
sorted data lines differs from the recorded `contentHash` (data); its `last-modified` is later
than the recorded `lastModified` (both validated as `YYYY-MM-DD` or parsed with `Date.parse`, and
compared as dates; the generator normalizes the header the same way); or the list holds a
plastics-family dataflow (id with a `PL`, `PU`, `PW` or `PLC` segment) that is neither used nor in
the known-ignored list (`DSD_PL_2019`, `DSD_PU_2019`, `DSD_PW_2019`, `DSD_GHG_PLC`,
`DSD_GHG_PLC_P`). A network error or HTTP failure exits non-zero (the failed
scheduled run notifies the owner). It sets `changed=true|false` in `$GITHUB_OUTPUT` and writes the
issue body with the findings and the update steps (`npm run data:plastic-pollution -- --retrieved
YYYY-MM-DD`, review the diff, update the identity, run the tests). The detection logic is a pure
function in `scripts/lib/plastic-pollution-source.mjs` (`detectSourceChanges`), tested with
fixtures. The workflow file and the script are listed in the API `test` inputs when a test reads
them.

### 14. Health

No new indicator: the OECD data is bundled and has no live call, and Cottom et al. is read through
OWID, which already has its `HEAD` indicator in `GET /api/v1/health/dependencies`. The dependencies
body is unchanged and the module needs no provider status class of its own.

### 15. Catalog entries

- OWID's entry gains the category `plastic-pollution` and the origin Cottom et al. 2024 (the same
  constant that feeds the payload).
- The OECD data is a static dataset (`kind: 'dataset'`), entry `plastic-pollution-oecd`, with the
  two publications (_Global Plastics Outlook_ and _Policy Scenarios to 2060_, citations with DOIs
  copied from the OECD dataset pages at implementation), `publishedYear` 2022, `entryCount` the 15
  regions, license `CC BY 4.0` with the URL `https://creativecommons.org/licenses/by/4.0/` and the
  terms URL `https://www.oecd.org/termsandconditions`.
- Lebreton et al. 2018 and Kaandorp et al. 2023 are publications (citation with the year in
  parentheses, validated at construction): entries `plastic-pollution-great-pacific-garbage-patch`
  and `plastic-pollution-floating-plastic`, `entryCount` 1 each, CC BY 4.0. All through
  `@DataSourceContributor()` in the one static datasets service of the module.

## Alternatives considered

- **Use `PL_MLW` as the history of leakage and say it is macro only.** Rejected: 19.2 beside 22.1
  for 2019 invites the question the page cannot answer in a sentence; one definition everywhere is
  safer (Decision 2).
- **Add `LIT` as a fifth fate.** Rejected: the projections fold it into mismanaged; it is 0.3% of
  waste in 2019, so a fifth segment would be invisible.
- **Fetch OECD at runtime through a provider module.** Rejected: six dataflows of up to 1.3 MB
  each for a frozen 2022 edition of a dataset marked non-production; bundling follows the user's
  decision and the glacier precedent, with a monthly check for change.
- **ECharts funnel for the leakage steps.** Rejected: the steps span 353 to 1.7, so the bottom
  would be invisible and a plain strip carries exact numbers as text.
- **One shared region selector for sections 2 and 3.** Rejected for now: the sections are
  independent provider states in independent cards, and a shared selector needs a client context
  that couples them. Two selectors cost one control each; confirmed by the user.
- **Regional outlook.** Rejected: the policy scenarios are published for the world only.
- **Show Cottom and OECD leakage side by side in the key figures.** Rejected (decision 2A): one
  global story, Cottom only in section 4 with a note.
- **Use OWID's `global-plastics-production`.** Rejected: mixes CC BY-NC Geyer data.

## Risks

- **The OECD flows are annotated `NonProductionDataflow`.** They could move or disappear. Mitigation:
  the data is bundled, so the page keeps working; the monthly check flags a missing or changed
  flow; the data source doc says how to regenerate or replace it.
- **A frozen 2022 edition.** The data ends in 2019 and the page says so in every section's
  period, the methodology note and the sitemap date; nothing is described as current.
- **Model estimates, not measurements.** Said in the methodology note; the key figures name the
  source and year.
- **Two estimates that differ (OECD 22 Mt, Cottom 52 Mt, Kaandorp 3.2 Mt).** Each is named with
  what it counts; the note explains the difference once.
- **OWID changes a chart's default tab or selection.** Mitigation: explicit tab and allowlist,
  strict unit, year and column checks, snapshot fallback.
- **A thin map class.** The per-person 1 to 5 kg class holds about 11 countries; documented, and
  reconsidered if the real allowlist leaves it under 5.
- **Cited figures age or are mis-transcribed.** Checked against the papers at implementation, the
  date recorded in the data source doc, citation and DOI served with each number.
- **Region labels read as country lists.** The page names regions as the OECD does and never lists
  members.
- **Deploy order.** The API deploys before the web for the new payloads (AGENTS.md, Known
  Constraints).

## Resolved questions (user, 4 Dec 2026)

1. **Title:** "Plastic Pollution & Ocean Plastic Data" (58 characters with the suffix).
2. **Intro:** "less than 1 tonne in 10" (the data is in tonnes), with the payload-derived fallback.
3. **Region selectors:** one per section (waste fate and leakage), independent.
4. **`DSD_PL_2019`:** not fetched; the monthly check treats it as known-ignored and reports any
   other new plastics-family dataflow.
5. **Plastics use projection:** `DF_PU_P` feeds the outlook sentence; the metric toggle keeps its
   three metrics.

## Implementation notes

Decisions taken while implementing, where the real data or the code differed from the text above.

1. **Largest per person is Cambodia, not Vanuatu.** The real 2020 response puts Cambodia first
   (25.2 kg); the context line above misnames it. Tests and docs say Cambodia, and nothing in the
   page names a leader in prose.
2. **Whole percents are plain per-fate rounding.** Largest-remainder rounding made mismanaged 23%
   against the spec's 9, 19, 49 and 22. Plain `Math.round` per fate gives exactly those four (they
   add to 99, within rounding), so the last-bar labels use it.
3. **`PlasticCountryEntity` extends `CountryEntity`** (code, iso2, name) so the map and the other
   country consumers reuse the existing helpers.
4. **The funnel's third step is the larger pieces (19 Mt)** with the microplastics as a side note
   (22 Mt in all), as in the reviewed spec.
5. **Map classes were re-verified on the real data** and every class holds at least five countries:
   per person 74, 11, 51, 58, 22; total 126, 44, 48, 16, 8.
6. **The `plasticFates` chart palette** first reused existing tokens without a CVD check; it was
   replaced after visual review and is now validated (see note 12).
7. **E2E OWID fixtures are copies of the API test fixtures** (243 real entities) because the API
   rejects fewer than 150 countries; trimming to a handful of entities was not possible.
8. **Placeholder examples moved to `reforestation`,** the only placeholder left. The navigation
   specs that need a placeholder destination now start on a live page.
9. **Helper components not named in the tasks:** `PlasticCredit` (producer, license and citation
   block), `FunnelStrip` and `GarbagePatchCard` (own files), kept small and server-renderable
   where they hold no state.
10. **The section card is one shared component,** `components/ProviderSection.tsx`, replacing the
    identical `PlasticSection`, `GlacierSection` and `OceanSection`; markup is unchanged.
11. **Chart polish after visual review (360 px and desktop, both themes).** Plastic time axes use
    the shared `buildYearAxis` (change `label-year-axis-ends`) so the first and last year are
    labelled (a decade next to an end is dropped; step 5 on the waste stack). The y axis unit name uses `yAxisUnitName` with `grid.top` 30 so it is not clipped.
    The applications bars use short axis labels (`PLASTIC_APPLICATION_AXIS_LABELS`); full names
    stay in the tooltip and table. The outlook end names show only above 520 px (media query, the
    right margin goes back to the plot below it). The waste stack percents sit beside the last bar.
12. **`plasticFates` is no longer the four `wasteTreatment` tokens.** Replacing only the
    incinerated color cannot separate the four fates: the green (recycled) and the red
    (mismanaged or littered) collapse under red-green color blindness whatever sits between them
    (OKLab ΔE×100 1.3 deuteranopia dark, 5.1 protanopia light). The four slots were searched
    together over all existing chart and energy tokens: `energy-bio`, `energy-coal`,
    `energy-nuclear`, `energy-solar` (recycled, incinerated, landfilled, mismanaged or littered).
    Lowest ΔE×100 over every pair, normal / protan / deutan / tritan: light 21.8 / 16.3 / 16.0 /
    15.7, dark 27.1 / 15.7 / 21.5 / 16.1. No new token. `plasticFatesPalette.test.ts` enforces 15.
13. **`leakageMacro` and `leakageMicro` stay on the wire.** The page does not read them, but the
    API's boot validation checks `macro + micro` against the Baseline leakage from the same
    bundled file that is served as is; dropping them would need a separate projection step and a
    regenerated file for no gain.
14. **The funnel receives waste figures, not the payload.** `deriveFunnelWaste` reduces the waste
    payload to the total and the mismanaged value of every region in the funnel's year, and
    `buildFunnel` takes that. The funnel's `side` is always present.
15. **The outlook note reads both policy starts.** Regional Action and Global Ambition both start
    from 22.081 Mt (Baseline 22.062 Mt); the note says "Both policy scenarios start from 22.08 Mt"
    and falls back to listing both values if they ever differ. The metric toggle uses the labels
    "Waste", "Leaked to nature" and "In the ocean" in a one-row `compact` `MeasureToggle`.
16. **Copy and a11y decisions.** One phrasing, "leaked to nature". A non-breaking space precedes
    every user-visible `Mt` and `kt`. The two region selects keep the visible label "Region" and
    differ by screen reader only words. The secondary-use sentence moved below the use chart and its
    table so the skeleton matches. The recycled key figure label carries its year from the payload.
    `OECD_TERMS_URL` was removed: `OECD_PUBLISHER.sourceUrl` is the only definition. The World
    entry of `environment.regions` is found by id and the web guard requires it.
