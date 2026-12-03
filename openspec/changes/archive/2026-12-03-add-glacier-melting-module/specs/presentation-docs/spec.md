## ADDED Requirements

### Requirement: The glacier melting conventions are recorded

`docs/design-system.md` SHALL gain a "Glacier melting page (glaciers and sea ice)" conventions subsection recording as decided: the order (intro sentence, three key figures, four sections each a card with its own provider state; two sections from one bundled dataset, which are always fresh); the intro and key figures as numbers only, never analogies, each derived from its own section; the rule that a change over a record compares averages and here uses the mean September extent of the first and the latest `SEA_ICE_COMPARISON_WINDOW_YEARS` (10) complete Septembers, named in the method line; metres of water equivalent on the long record's axis with the ice thickness conversion (water equivalent divided by 0.9) in the sentence, tooltip and table; losses drawn as downward bars from a zero baseline and, in the ranking, as positive lengths of "ice lost" with signed values in tooltips and tables; the by-year / cumulative toggle that remounts the chart while its table always shows both views; the one hemisphere toggle that drives both sea ice charts and tables; the zero baseline of the sea ice extent charts (an extent is a magnitude, so a data-following axis would exaggerate the shrinkage) as a deliberate exception to the line-chart rule, and why; `connectNulls` on muted lines only; the complete-year rule for the minimum and maximum chart and its explicit note for the current year; and the note that the Greenland periphery and the Antarctic and subantarctic regions are not the ice sheets. The Visualization Heuristics table, the Chart rules and the color tokens SHALL NOT change, and the "Multi-provider pages" and "Degraded provider states" sections SHALL mention the glacier melting page as a multi-provider page with static sections.

#### Scenario: Conventions are findable

- **WHEN** a reader looks up how the glacier melting page words its sea ice change, scales the sea ice axis, converts ice thickness or treats the current year
- **THEN** `docs/design-system.md` states each as decided

#### Scenario: Nothing pending is settled

- **WHEN** the design system is read after the change
- **THEN** no item it marked pending changed state and no color token was added

### Requirement: Glacier melting data source docs, roadmap, AGENTS and READMEs are updated

`docs/data-sources/glacier-melting.md` SHALL quote the sentence of the WGMS data policy at `https://wgms.ch/data_policy/` ("WGMS data are open access under the requirement of correct citation (see database version), which corresponds to a CC BY 4.0 license by Creative Commons"), give its URL and the verification date 2026-12-02, and note that GlaMBIE is published by WGMS under the same wording and that WGMS and/or the original investigators must be acknowledged. It SHALL list as in use GlaMBIE (DOI, release 2024-07-16, the files used, the license wording and the citation, bundled and how to regenerate), the WGMS reference glacier file (`mb_ref.csv`, columns, the cumulative semantics from 1971, the bare URL without the version parameter and why, the FoG version DOI and the date the citation was last verified, the pre-1970 and sample-size caveats) and the NSIDC Sea Ice Index v4 (the four files, their quirks, public domain); SHALL remove the dead OWID slug `cumulative-mass-balance-of-us-reference-glaciers` and its provider block; SHALL list as discarded, with reasons, the OWID / EPA US reference glaciers, the WGMS FoG per-glacier database, GLIMS polygons, the NSIDC map services, NASA GRACE and the ICESat-2 products (Earthdata login), and OWID snow cover and ice sheet mass balance (ends in 2020). `ROADMAP.md` SHALL update the glacier-melting row of the status text and the coverage matrix to the providers used and the "real data" status line to 10 of 12 categories with no glacier-melting item left pending, in the document's language, with no item IDs added, no ID renumbering needed and no reference to a roadmap item ID in any OpenSpec artifact. `AGENTS.md` SHALL list the `glacier-melting` module and its four endpoints, the `wgms` and `nsidc` provider modules, the two new health indicators in the dependencies list, `glacier-melting.ts` in the shared package, the `glacierMelting*` web files and components, the generator script, and its "E2E never reaches live providers" note SHALL cover the `/wgms` and `/nsidc` fixture routes and base URLs. `README.md`, `apps/api/README.md`, `apps/web/README.md`, `packages/shared/README.md`, `apps/api/.env.example` and the environment tables SHALL list `WGMS_BASE_URL`, `WGMS_CACHE_TTL_SECONDS`, `NSIDC_BASE_URL` and `NSIDC_CACHE_TTL_SECONDS` and the new endpoints.

#### Scenario: Data source doc

- **WHEN** `docs/data-sources/glacier-melting.md` is read
- **THEN** it lists GlaMBIE, WGMS `mb_ref.csv` and NSIDC as in use, contains no `cumulative-mass-balance-of-us-reference-glaciers` the WGMS policy sentence with its URL and the verification date, and lists the discarded sources with reasons

#### Scenario: Licensing

- **WHEN** `docs/data-sources/glacier-melting.md` is read
- **THEN** it quotes the WGMS data policy sentence, links `https://wgms.ch/data_policy/` and states the verification date 2026-12-02

#### Scenario: Roadmap

- **WHEN** `ROADMAP.md` is read
- **THEN** the glacier-melting row names GlaMBIE, WGMS and NSIDC, the real-data status counts 10 of 12 categories, and no `Pxx`, `Dxx` or `Ixx` ID is added or renumbered

#### Scenario: AGENTS.md

- **WHEN** `AGENTS.md` is read
- **THEN** its structure tree lists the new modules, files and script, the dependencies health line names `wgms` and `nsidc`, and the fixture-server note covers the new routes and base URLs

#### Scenario: Env docs and READMEs

- **WHEN** `.env.example`, `README.md` and `apps/api/README.md` are read
- **THEN** the four new variables and the four endpoints are listed and the env docs test passes

#### Scenario: Other docs

- **WHEN** any list of live categories, providers or data sources in the docs is read
- **THEN** it includes the new category and providers, cross-links stay valid and `CHANGELOG.md` is untouched
