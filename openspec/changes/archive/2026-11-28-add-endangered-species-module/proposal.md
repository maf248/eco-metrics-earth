# Proposal: Endangered species module

## Why

`endangered-species` is the only eco-category with a navigation entry, an icon and a data-source document but no data: its page is a "coming soon" placeholder (`noindex`, no home card, no sitemap entry). The data-source research concluded that the usual route, the IUCN Red List API v4, is non-commercial only, so the category was parked.

A second round of research (verified live on 28 Nov 2026) found a commercial-safe route that gives better data than the parked one:

- **GBIF hosts the IUCN Red List as a checklist** ("The IUCN Red List of Threatened Species", datasetKey `19491596-35ae-4a91-9a98-85cf505f1bd3`, DOI 10.15468/0qnb58), published by IUCN itself under **CC BY 4.0**, with a keyless JSON API whose facets give the species count per Red List category, overall and per taxonomic group.
- **Our World in Data** (already integrated) serves the WWF/ZSL **Living Planet Index** (`global-living-planet-index`, CC BY 4.0 in the OWID origin metadata).
- **World Bank Open Data** serves threatened species counts per country for mammals, birds, fish and higher plants (CC BY 4.0, keyless JSON).

Together they support a page with three independent provider sections, which is exactly the shape `ocean-health` established (sectioned page, one endpoint, envelope, snapshot and degraded state per provider).

## Goals

1. Make `endangered-species` a live category with one page of five sections, each under its own `<h2>` and with its own provider state:
   1. **Key figures** (GBIF): species assessed (with the share that is threatened), threatened (CR + EN + VU), extinct (EX) and extinct in the wild (EW), in full numbers with a thousands separator, plus a note that counts cover assessed species only.
   2. **IUCN category breakdown** (GBIF): a donut with LC, NT, VU, EN, CR, EW, EX and DD (DD neutral), and a legend listing every category with its count and share.
   3. **By taxonomic group** (GBIF): eight groups (mammals, birds, amphibians, reptiles, fishes, insects, plants, fungi) as a sorted horizontal bar chart, a toggle between "% threatened" (default) and "Extinct species", an asterisk and footnote on fishes, plants, insects and fungi.
   4. **Living Planet Index** (OWID): a line chart 1970-2022 with the World highlighted with its confidence band and five regions toggled from the legend.
   5. **Threatened species by country** (World Bank): a choropleth for 2022 with the total (mammals + birds + fish + higher plants) by default and a toggle per group.
2. Add **two new live providers** to the API, each with a cached client, a pure parser, a status class that declares its data-source entry, constants with the origin and notice, and a reachability indicator in `GET /api/v1/health/dependencies`: **GBIF** and **World Bank Open Data**. OWID is reused through `OwidProviderStatus.registerCategory` (never a second `owid` entry).
3. Expose **three section endpoints** under `/api/v1/endangered-species/` (`red-list`, `living-planet-index`, `threatened-by-country`), each with its own envelope, snapshot key and `502` contract, so a provider outage only takes its own section down.
4. Add a **new ordinal IUCN category palette** derived from the sequential tokens (light and dark, validated, documented, guarded by the token test).
5. Record the **licensing decision** (the GBIF dataset's own CC BY 4.0 applies although IUCN's general terms forbid commercial use) and the rejected sources in `docs/data-sources/endangered-species.md` and the roadmap.
6. Keep the page accessible and indexable: a table for every chart, key figures as server-rendered text, one `Dataset` JSON-LD built from the sections that are present, a unique title and meta description, a home card and a sitemap entry.

## Non-Goals

- **The Red List Index** (SDG 15.5.1), by any route (OWID, the UN SDG API `ER_RSK_LST`, BirdLife, IUCN): its terms are non-commercial. Excluded and recorded as discarded.
- **IUCN Red List API v4, IUCN Spatial Data and Protected Planet/WDPA**: non-commercial. Not integrated.
- **OWID's IUCN-derived counts** (`number-species-threatened`, `extinct-species-since-1500`): their license is "© IUCN" under IUCN's terms, so GBIF is used instead.
- Per-species pages, per-species population trends, threats, habitats and distribution maps.
- A **year slider** or any other year selector on the map: the year is fixed at 2022 with a visible notice.
- The Living Planet Index's Freshwater, Marine and Terrestrial series, and the `living-planet-index-by-region` chart.
- Any change to the Red List category definitions, any re-weighting of the IUCN numbers, any estimate of the share of described species that is assessed.
- Changing the other categories, the navigation, the category icon or the SEO of any other page.
- Normalising country counts by country area or species richness (a count is shown as a count; the page says so).
- Client-side calls to GBIF or the World Bank (everything goes through the BFF; the CSP does not change) and any new web dependency.
- A snapshot-bucket, deploy-workflow or Cloud Run change: the new providers use the existing snapshot service and default base URLs.

## Impact

**API (`apps/api`)**

- New provider modules `modules/providers/gbif/` and `modules/providers/world-bank/` (client, parser, status, constants, module) and new publishers in `common/publishers/`.
- New category module `modules/endangered-species/` (three services, controller, module, constants), imported in `AppModule`.
- `OwidClient` gains one additive method for charts whose entities have no OWID code (the LPI regions); existing methods are unchanged.
- Two new indicators in `health/` and `DependenciesHealthController`.
- Config: `GBIF_BASE_URL`, `GBIF_CACHE_TTL_SECONDS`, `WORLD_BANK_BASE_URL`, `WORLD_BANK_CACHE_TTL_SECONDS` (validated, documented, with defaults).

**Shared (`packages/shared`)**: `endangered-species.ts` wire types, exported from the root.

**Web (`apps/web`)**: `lib/endangeredSpecies*.ts` (reads with shape guards, key figures, % threatened formula, total rule, structured data, chart and map option builders), `components/endangered-species/`, the new `iucn-*` color tokens in `globals.css` and an `iucnCategory` chart palette, the registry entry, skeleton, metadata, home summary, and the fixture-driven E2E specs. Placeholder-based tests that use `endangered-species` as their placeholder example move to another placeholder.

**Docs**: `docs/design-system.md` (IUCN palette and page conventions), `docs/data-sources/endangered-species.md`, `ROADMAP.md`, `AGENTS.md`, READMEs, `.env.example`.

**Specs**: four new capabilities (`gbif-provider`, `world-bank-open-data-provider`, `endangered-species-api`, `endangered-species-page`) and deltas on `owid-provider-client`, `health-module`, `page-metadata`, `home-page`, `shared-types`, `provider-snapshot-fallback`, `design-tokens` and `presentation-docs`.

**Deploy order** (as for any payload change): API first, then web.
