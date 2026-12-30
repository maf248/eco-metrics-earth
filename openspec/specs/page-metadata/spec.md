# page-metadata Specification

## Purpose

Defines the page-level metadata, canonical URLs, and Open Graph fields for home and category pages.

## Requirements

### Requirement: Root layout base metadata

`apps/web/src/app/layout.tsx` SHALL export a `metadata` object of type `Metadata` that includes:

- `openGraph.siteName` set to `"eco-metrics earth"`
- `twitter.card` set to `"summary_large_image"`

#### Scenario: Layout metadata contains site name

- **WHEN** Next.js renders any page using the root layout
- **THEN** the resolved `openGraph.siteName` is `"eco-metrics earth"`

#### Scenario: Layout metadata contains Twitter card type

- **WHEN** Next.js renders any page using the root layout
- **THEN** the resolved `twitter.card` is `"summary_large_image"`

### Requirement: Home page metadata

`apps/web/src/app/page.tsx` SHALL export a `metadata` object of type `Metadata` that includes:

- `title` set to `"eco-metrics earth | Climate, Energy & Environmental Data"` (56 characters, within 50-60), rendered as-is with no template suffix
- `description` set to the shared site description (110-160 characters)
- `alternates.canonical` set to `siteUrl() + "/"`
- `openGraph.title` matching the page `title`
- `openGraph.description` matching the page `description`
- `openGraph.url` set to `siteUrl() + "/"`
- `twitter.title` matching the page `title`
- `twitter.description` matching the page `description`

The Open Graph and Twitter objects SHALL be built with `buildOpenGraph` and `buildTwitter`.

#### Scenario: Home page has canonical URL

- **WHEN** Next.js renders the home page
- **THEN** `<link rel="canonical">` points to the site base URL with a trailing slash

#### Scenario: Home page has Open Graph title

- **WHEN** Next.js renders the home page
- **THEN** `<meta property="og:title">` is present and not empty

#### Scenario: Home title and description

- **WHEN** `/` is requested
- **THEN** `<title>` is `eco-metrics earth | Climate, Energy & Environmental Data`
- **AND** its length is between 50 and 60 characters
- **AND** `<meta name="description">` is the shared site description, 110-160 characters

#### Scenario: Home social metadata matches

- **WHEN** `/` is requested
- **THEN** `og:title` and `twitter:title` equal the `<title>`
- **AND** `og:description` and `twitter:description` equal the meta description

### Requirement: Category page metadata

`apps/web/src/app/[category]/page.tsx` SHALL extend its existing `generateMetadata` function to include:

- `title` set to the category name (via `getCategoryTitle`), except water-footprint (see `water-footprint-page`); the root layout template appends ` | eco-metrics earth`
- `description` set to the category's entry in the per-category description map (see "Category descriptions are unique and honest")
- `alternates.canonical` set to `siteUrl() + "/" + category + "/"`
- `openGraph.title` matching the resolved page title
- `openGraph.description` matching the resolved page description
- `openGraph.url` matching `alternates.canonical`
- `twitter.title` matching the resolved page title
- `twitter.description` matching the resolved page description

#### Scenario: Category page has canonical URL with trailing slash

- **WHEN** Next.js renders the `/air-quality/` category page
- **THEN** `<link rel="canonical">` points to `{siteUrl}/air-quality/`

#### Scenario: Category page Open Graph title matches page title

- **WHEN** Next.js renders any valid category page
- **THEN** `<meta property="og:title">` matches the page title passed to `generateMetadata` (the category name, or the water-footprint title)

#### Scenario: Unknown category has no metadata

- **WHEN** `generateMetadata` is called with a slug not in `ECO_CATEGORIES`
- **THEN** no `alternates.canonical`, `openGraph`, or `twitter` fields are returned (same behaviour as before this change for the invalid-slug case)

#### Scenario: Category description comes from the map

- **WHEN** `generateMetadata` is called for `air-quality`
- **THEN** `description` equals the `air-quality` entry of the description map
- **AND** `openGraph.description` and `twitter.description` equal it

### Requirement: Titles use a pipe separator

Every page title that is composed with the site name SHALL use `|` (space, vertical bar, space) as the separator. The root layout `title.template` SHALL be `%s | eco-metrics earth`. The em dash separator (`—`) SHALL NOT be used in any `<title>`.

#### Scenario: Layout template uses the pipe

- **WHEN** the root layout `metadata.title.template` is read
- **THEN** it is `%s | eco-metrics earth`

#### Scenario: Category page title uses the pipe

- **WHEN** any category page is requested
- **THEN** its `<title>` ends with ` | eco-metrics earth`

### Requirement: Single shared site description

The site description SHALL be defined once, as the string `Explore open data on CO2, global temperature, energy, forests, oceans, air quality, endangered species, waste and water. Cited sources, free to use.` (148 characters), exported from `apps/web/src/lib/socialMetadata.ts`. The root layout default `description`, the home page `description` and the social image tagline SHALL all use that constant.

#### Scenario: Layout default description

- **WHEN** the root layout `metadata.description` is read
- **THEN** it equals the shared site description

#### Scenario: Social image tagline is aligned

- **WHEN** the social image route renders
- **THEN** its tagline text equals the shared site description

### Requirement: Category descriptions are unique and honest

`apps/web/src/lib/categoryMetadata.ts` SHALL export a `Record<EcoCategory, string>` of meta descriptions, so a missing `EcoCategory` fails type-checking. Every description SHALL be 110-160 characters, SHALL be unique across categories, and SHALL differ from the site description. A category without live data (none ships today) SHALL state that the data is coming ("is coming soon" or "is coming to eco-metrics earth") and SHALL NOT promise data that is not yet available. The water-footprint description is defined by the `water-footprint-page` capability, the co2-emissions description by the `co2-emissions-page` capability, the global-temperature description by the `global-temperature-page` capability, the energy-sources description by the `energy-sources-page` capability, the waste-recycling description by the `waste-recycling-page` capability, the ocean-health description by the `ocean-health-page` capability, the deforestation description by the `deforestation-page` capability: "Forest area by country since 1990, a map and ranking of forest change, and tree cover loss by cause. Data from FAO, Global Forest Watch and Our World in Data." the endangered-species description here: "Endangered species: IUCN Red List counts by group, the Living Planet Index and threatened species by country. Data from GBIF, Our World in Data and World Bank." the air-quality description here: "Air pollution by country since 1998: PM2.5 against the WHO guideline, years of life lost, who improved and where it comes from. Data from SatPM and AQLI." and the glacier-melting description here: "Glacier melting data: global ice loss since 2000, losses by region, reference glaciers since 1970 and daily sea ice. Data from WGMS, GlaMBIE and NSIDC." (151 characters) and the plastic-pollution description here: "Plastic pollution data: use, waste fate, leakage into rivers and the ocean, pollution by country and the 2060 outlook. Data from OECD and Our World in Data." (156 characters) and the reforestation description here: "Reforestation data: planted vs natural forest, forest expansion by country, restoration pledges and mangroves. Data from FAO, Our World in Data and GMW." (152 characters) When a category ships real data, its change SHALL replace the placeholder description with one that describes the live content.

#### Scenario: Length bounds

- **WHEN** the unit test iterates over every `EcoCategory`
- **THEN** each description is between 110 and 160 characters inclusive

#### Scenario: Uniqueness

- **WHEN** the unit test collects all category descriptions
- **THEN** the set has 13 distinct values
- **AND** none equals the shared site description

#### Scenario: Placeholder descriptions are honest

- **WHEN** the unit test reads the description of every category without live data (none ships today; the test uses a record that omits one)
- **THEN** each contains "coming soon" or "coming to eco-metrics earth"

#### Scenario: Missing category fails type-checking

- **GIVEN** a new value is added to `ECO_CATEGORIES`
- **WHEN** `npx nx build web` runs without adding its description
- **THEN** type-checking fails

#### Scenario: Energy sources describes live content

- **WHEN** the description of `energy-sources` is read
- **THEN** it does not contain "coming soon" and names the electricity mix, the sources and Our World in Data

#### Scenario: Waste and recycling describes live content

- **WHEN** the description of `waste-recycling` is read
- **THEN** it does not contain "coming soon" and names recycling, the projections to 2050 and the World Bank

#### Scenario: Ocean health describes live content

- **WHEN** the description of `ocean-health` is read
- **THEN** it does not contain "coming soon" and names sea surface temperature, ocean heat content, sea level, ocean pH and the providers Copernicus, NOAA and Our World in Data

#### Scenario: Deforestation describes live content

- **WHEN** the description of `deforestation` is read
- **THEN** it does not contain "coming" and names forest area, tree cover loss, FAO, Global Forest Watch and Our World in Data
- **AND** it does not state that tree cover loss is deforestation

#### Scenario: Deforestation title override

- **WHEN** the page title of `/deforestation/` is read
- **THEN** it is "Forest Area & Tree Cover Loss by Country | eco-metrics earth" and the `<h1>` remains "Deforestation"

#### Scenario: Endangered species describes live content

- **WHEN** the description of `endangered-species` is read
- **THEN** it does not contain "coming" and names the IUCN Red List, the Living Planet Index, threatened species by country and the providers GBIF, Our World in Data and World Bank

#### Scenario: Endangered species title override

- **WHEN** the page title of `/endangered-species/` is read
- **THEN** it is "Endangered Species & IUCN Red List Data | eco-metrics earth" and the `<h1>` remains "Endangered Species"

#### Scenario: Air quality describes live content

- **WHEN** the description of `air-quality` is read
- **THEN** it does not contain "coming" and names PM2.5, the WHO guideline, years of life lost, SatPM and AQLI

#### Scenario: Air quality title override

- **WHEN** the page title of `/air-quality/` is read
- **THEN** it is "Air Pollution by Country (PM2.5) | eco-metrics earth" and the `<h1>` remains "Air Quality"

#### Scenario: Glacier melting describes live content

- **WHEN** the description of `glacier-melting` is read
- **THEN** it does not contain "coming" and names global ice loss, losses by region, reference glaciers, sea ice and the providers WGMS, GlaMBIE and NSIDC
- **AND** it is at most 160 characters

#### Scenario: Plastic pollution describes live content

- **WHEN** the description of `plastic-pollution` is read
- **THEN** it does not contain "coming" and names plastics use, waste, leakage into rivers and the ocean, pollution by country, the 2060 outlook and the providers OECD and Our World in Data
- **AND** it is at most 160 characters

#### Scenario: Plastic pollution title override

- **WHEN** the page title of `/plastic-pollution/` is read
- **THEN** it is "Plastic Pollution & Ocean Plastic Data | eco-metrics earth" (58 characters) and the `<h1>` and the navigation label remain "Plastic Pollution"

#### Scenario: Glacier melting title override

- **WHEN** the page title of `/glacier-melting/` is read
- **THEN** it is "Glacier Melting & Sea Ice Data | eco-metrics earth" and the `<h1>` and the navigation label remain "Glacier Melting"

#### Scenario: Reforestation describes live content

- **WHEN** the description of `reforestation` is read
- **THEN** it does not contain "coming" and names planted and natural forest, forest expansion by country, restoration pledges, mangroves and the sources FAO, Our World in Data and GMW
- **AND** it is at most 160 characters

#### Scenario: Reforestation title override

- **WHEN** the page title of `/reforestation/` is read
- **THEN** it is "Reforestation Data by Country | eco-metrics earth" (49 characters) and the `<h1>` and the navigation label remain "Reforestation"

#### Scenario: Wildfires metadata

- **WHEN** the title and description of `/wildfires/` are read
- **THEN** the title is `Wildfire Area Burned by Country | eco-metrics earth`
- **AND** the description is "Wildfires by country: land burned each year since 2012, the year so far, what burns and the CO2 released. Data from GWIS via Our World in Data."

### Requirement: Placeholder category pages are not indexed

The metadata of a category page without live data SHALL declare `robots` as `noindex, follow`, so search engines skip the "coming soon" page but still follow its links. The metadata of a category page with live data SHALL NOT declare `noindex`. The rest of the placeholder's metadata (title, description, canonical, Open Graph, Twitter) SHALL stay as defined by "Category page metadata". When a category ships real data, its page becomes indexable with no further change.

#### Scenario: Placeholder category is noindex, follow

- **GIVEN** a category absent from the registry and the skeleton record (a test double; no category ships without data today)
- **WHEN** its metadata is generated
- **THEN** `robots` is `noindex, follow`
- **AND** its canonical URL and description are still present

#### Scenario: Live category is indexable

- **WHEN** `/co2-emissions/`, `/ocean-health/` or `/reforestation/` is requested
- **THEN** the HTML contains no `robots` meta tag with `noindex`

#### Scenario: Home and data sources stay indexable

- **WHEN** `/` or `/data-sources/` is requested
- **THEN** the HTML contains no `robots` meta tag with `noindex`

### Requirement: Category titles fit a search result

The full `<title>` of every category page, with the ` | eco-metrics earth` suffix, SHALL be at most 60 characters.

#### Scenario: Title length

- **WHEN** the unit test iterates over every `EcoCategory`
- **THEN** the title plus ` | eco-metrics earth` is at most 60 characters
