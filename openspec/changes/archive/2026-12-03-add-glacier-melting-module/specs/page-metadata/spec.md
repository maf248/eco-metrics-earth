## MODIFIED Requirements

### Requirement: Category descriptions are unique and honest

`apps/web/src/lib/categoryMetadata.ts` SHALL export a `Record<EcoCategory, string>` of meta descriptions, so a missing `EcoCategory` fails type-checking. Every description SHALL be 110-160 characters, SHALL be unique across categories, and SHALL differ from the site description. The 2 placeholder categories SHALL state that the data is coming ("is coming soon" or "is coming to eco-metrics earth") and SHALL NOT promise data that is not yet available. The placeholder descriptions are:

| Category            | Description                                                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `reforestation`     | Reforestation data is coming to eco-metrics earth: how much forest is being restored or planted, and where it is happening. |
| `plastic-pollution` | Plastic pollution data is coming to eco-metrics earth: how much plastic is produced, wasted and ends up in the ocean.       |

The water-footprint description is defined by the `water-footprint-page` capability, the co2-emissions description by the `co2-emissions-page` capability, the global-temperature description by the `global-temperature-page` capability, the energy-sources description by the `energy-sources-page` capability, the waste-recycling description by the `waste-recycling-page` capability, the ocean-health description by the `ocean-health-page` capability, the deforestation description by the `deforestation-page` capability: "Forest area by country since 1990, a map and ranking of forest change, and tree cover loss by cause. Data from FAO, Global Forest Watch and Our World in Data." the endangered-species description here: "Endangered species: IUCN Red List counts by group, the Living Planet Index and threatened species by country. Data from GBIF, Our World in Data and World Bank." the air-quality description here: "Air pollution by country since 1998: PM2.5 against the WHO guideline, years of life lost, who improved and where it comes from. Data from SatPM and AQLI." and the glacier-melting description here: "Glacier melting data: global ice loss since 2000, losses by region, reference glaciers since 1970 and daily sea ice. Data from WGMS, GlaMBIE and NSIDC." (151 characters) When a category ships real data, its change SHALL replace the placeholder description with one that describes the live content.

#### Scenario: Length bounds

- **WHEN** the unit test iterates over every `EcoCategory`
- **THEN** each description is between 110 and 160 characters inclusive

#### Scenario: Uniqueness

- **WHEN** the unit test collects all category descriptions
- **THEN** the set has 12 distinct values
- **AND** none equals the shared site description

#### Scenario: Placeholder descriptions are honest

- **WHEN** the unit test reads the description of each of the 2 categories without live data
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

#### Scenario: Glacier melting title override

- **WHEN** the page title of `/glacier-melting/` is read
- **THEN** it is "Glacier Melting & Sea Ice Data | eco-metrics earth" and the `<h1>` and the navigation label remain "Glacier Melting"
