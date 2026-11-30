## MODIFIED Requirements

### Requirement: Home lists the categories with live data

The home page SHALL render, under an `<h2>`, one card per category with live data and none
for a category without it. Cards SHALL follow the order of the main navigation. Each card
SHALL show the category icon (decorative), the category's keyword-bearing title as an
`<h3>`, a short description, and a call to action link `Explore <category name>` whose
destination is the category URL with a trailing slash. The whole card SHALL be clickable
through that single link.

#### Scenario: Only live categories have a card

- **WHEN** the home page is rendered
- **THEN** it has one card for each of `air-quality`, `waste-recycling`, `endangered-species`, `global-temperature`, `deforestation`, `ocean-health`, `co2-emissions`, `energy-sources` and `water-footprint`, in that order
- **AND** no card or link for any placeholder category inside the page content

#### Scenario: Card content and link

- **WHEN** the card of `co2-emissions` is read
- **THEN** it has an `<h3>` with `CO2 Emissions by Country`, a short description and a link named `Explore CO2 Emissions` to `/co2-emissions/`

#### Scenario: Ocean health card

- **WHEN** the card of `ocean-health` is read
- **THEN** it has an `<h3>` with `Ocean Temperature, Sea Level & pH Data`, the summary "Daily sea surface temperature and its record, plus ocean heat, sea level rise and ocean acidification." and a link named `Explore Ocean Health` to `/ocean-health/`

#### Scenario: Endangered species card

- **WHEN** the card of `endangered-species` is read
- **THEN** it has an `<h3>` with `Endangered Species & IUCN Red List Data`, the summary "How many species are threatened or extinct, by group and country, and how wildlife populations have changed since 1970." (at most 120 characters) and a link named `Explore Endangered Species` to `/endangered-species/`

#### Scenario: A category that ships data joins the home

- **GIVEN** a category gains live data and its card description
- **WHEN** the home page is rendered
- **THEN** its card appears at its position in the navigation order, with no change to the home page itself

### Requirement: Home declares site structured data

The home page SHALL embed one JSON-LD script with a schema.org `WebSite` (name, canonical
home URL, the shared site description, `inLanguage: "en"`, and its publisher) and an
`Organization` (name, canonical home URL, an absolute URL of a raster logo and `sameAs` with the public
repository). URLs SHALL
be built from the configured site URL.

#### Scenario: WebSite and Organization are present

- **WHEN** the JSON-LD of `/` is parsed
- **THEN** it contains a `WebSite` whose `url` is the site URL with a trailing slash and whose `name` is `eco-metrics earth`
- **AND** an `Organization` with the same `url` and an absolute `logo` URL
- **AND** the `WebSite` publisher references that `Organization`
