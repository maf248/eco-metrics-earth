## MODIFIED Requirements

### Requirement: schema.org Dataset structured data for the CO2 page

The page SHALL server-render exactly one `Dataset` `<script type="application/ld+json">` block describing the data behind the page (the world map, its ranking table and the explorer chart all show this one dataset, so they share this one block and none gets its own) as a schema.org `Dataset`, built from the same BFF payload as the page (no hard-coded years, units or dataset version). It SHALL carry `name` (including the year range), a `description` of 50 to 5000 characters (naming the world map and country ranking as views of the data), `url` (the canonical page URL with trailing slash), `keywords`, `isAccessibleForFree: true`, `license` as defined by `dataset-structured-data` (always a URL, never a license name), `creator` (the provider as an `Organization`), `isBasedOn` (the dataset the provider serves, with its name, version and provider, and the Global Carbon Project from `data.origin` as its producer), `dateModified` (the provider timestamp from `meta.source.lastUpdated`), `temporalCoverage` as an ISO 8601 interval `startYear/endYear`, `spatialCoverage` (a `Place` named World with a whole-Earth `GeoShape` box), `variableMeasured` (one `PropertyValue` per metric with the payload's unit as `unitText`) and `includedInDataCatalog` (the site's `/data-sources/` page). No `distribution` is declared: the site offers no download. The JSON SHALL be serialized with `<` escaped as `\u003c`.

#### Scenario: Dataset in the server-rendered HTML

- **WHEN** the raw HTML of `/co2-emissions/` is fetched
- **THEN** it contains exactly one `application/ld+json` block whose `@type` is `Dataset`, whose `url` ends with `/co2-emissions/` and whose `temporalCoverage` is `1950/<endYear>`

#### Scenario: Fields derive from the payload

- **WHEN** the structured data is built from a payload covering 2020-2024
- **THEN** `name` ends with `2020–2024`, `temporalCoverage` is `2020/2024`, `dateModified` equals `meta.source.lastUpdated` and both `variableMeasured` entries carry the payload units

#### Scenario: Unknown license name

- **WHEN** the API reports a provider license name that is not a Creative Commons license
- **THEN** that name is not declared: `license` has only the URLs of the origins

#### Scenario: Script cannot be closed early

- **WHEN** a value contains `</script>`
- **THEN** the serialized block contains `\u003c/script>` and still parses to the original value

#### Scenario: Validators accept the markup

- **WHEN** the block built from real OWID data is checked with the Schema.org Markup Validator
- **THEN** it reports no errors and no warnings
