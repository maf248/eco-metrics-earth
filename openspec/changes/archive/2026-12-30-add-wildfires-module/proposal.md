# Add the wildfires category

## Why

Every current category has data, and wildfires is the cheapest of the planned ones: its data comes through Our World in Data (OWID), a provider the project already integrates, from the Global Wildfire Information System (GWIS, Copernicus and the Joint Research Centre) under CC BY 4.0, which allows commercial use. It completes a gap between `deforestation` (fire is one of its causes) and `co2-emissions`.

The user asked for a short page: little information, relevant and easy to read, that shows figures instead of drawing conclusions.

## What Changes

- New page `/wildfires/` with one idea and one chart per section:
  1. **Intro and key figures.** A short question, then the area burned in the latest complete year, in the year before, and in the highest year on record.
  2. **Burned area by country.** World map with a year slider and a toggle between share of land (default) and hectares, a ranking table, and bars per year for the selected place.
  3. **The year so far.** Cumulative area by week: the current year highlighted, the previous year, and a gray band with the range of all earlier years.
  4. **What burns.** One bar for the world, split into savannas, shrublands and grasslands, forests and croplands.
  5. **CO2 from wildfires.** Bars per year since 2003, with a country selector.
  6. A short methodology note.
- Four API endpoints under `/api/v1/wildfires/`, one per section, each with its own snapshot and `502`.
- The OWID client can resolve the current indicator ids of a chart. OWID publishes these datasets under new ids at every monthly update, so an id written in the code would freeze.
- Icons: the burning tree moves from `deforestation` to `wildfires` unchanged, and `deforestation` gets a new icon of a felled forest, drawn in the style of the `reforestation` icon (`assets/deforestation-icon.svg`, chosen by the user).
- `wildfires` joins the navigation (right after `deforestation`), home cards, sitemap, metadata and data sources page.

## Capabilities

### New Capabilities

- `wildfires-api`: the four wildfire endpoints, their payload rules and failure behavior.
- `wildfires-page`: the content, charts, wording rules and states of `/wildfires/`.

### Modified Capabilities

- `owid-provider-client`: resolve the current indicator ids of a chart by column.
- `shared-types`: wildfire wire types.
- `category-icon`: icons of `wildfires` and `deforestation`.
- `provider-snapshot-fallback`: one snapshot per wildfire section.
- `home-page`: the card list gains `wildfires`.
- `category-page-registry`: the registry gains `wildfires`.
- `static-category-pages`: the counts of registered categories go from twelve to thirteen.
- `sitemap`: the count of live categories goes from 12 to 13.
- `page-metadata`: 13 distinct descriptions, and the wildfires title and description.
- `presentation-docs`: wildfires conventions, data source doc and roadmap.

## Non-Goals

- No PM2.5 or smoke section (it repeats the shape of the CO2 series and the topic belongs to `air-quality`), no number of fires (a small one counts as much as a huge one) and no average size per fire.
- No land cover by country: it comes from another measurement and its classes mislead by country (73% of what burned in Canada in 2025 is classed as savanna).
- No explanation of why burned area changes, no forecasts, no comparison with fossil CO2, no analogies.
- No live fire map or alerts, no direct GWIS integration, no other natural disasters.
- No new dependency, environment variable, color token or provider, and no change to `ApiResponse` or to existing payloads.

## Impact

- **API:** `apps/api/src/modules/wildfires/`, one method on `OwidClient`, the import in `AppModule`.
- **Shared:** `ECO_CATEGORIES.WILDFIRES`, `packages/shared/src/lib/wildfires.ts`.
- **Web:** `components/wildfires/`, `lib/wildfires*.ts`, registry, skeleton, metadata, home summary, icons. The navigation of every page gains one item, so navigation and home snapshots change.
- **Tests:** unit tests, OWID fixtures, `e2e/wildfires.spec.ts` and the shared axe, SEO, navigation and data sources specs. One more live page in the E2E warm-up and audits.
- **Docs:** `docs/data-sources/wildfires.md`, `docs/design-system.md`, `docs/architecture.md`, `AGENTS.md`, READMEs, `ROADMAP.md`, Postman collection.
- **Deploy:** API before web. Four more snapshot objects per environment, inside the free tier.
