## MODIFIED Requirements

### Requirement: OWID registers the category and the Living Planet Index origin once

The Living Planet Index service SHALL call `OwidProviderStatus.registerCategory('endangered-species', [<WWF and ZSL origin>])` in its constructor and `recordProviderUpdate(updatedAt)` after each fresh assembly, with `updatedAt` from the indicator metadata of the central estimate (`1324884`). The origin SHALL be a static `DataSourceOrigin` constant: producer "World Wildlife Fund and Zoological Society of London", title "Living Planet Index", URL `https://www.livingplanetindex.org/latest_results`, license CC BY-SA 4.0 (the producers' data policy for published trends), citation "WWF (2026) Living Planet Report 2026 - The Science of Hope. WWF, Gland, Switzerland.", a notice crediting WWF and ZSL via Our World in Data, and a disclaimer that "Living Planet Index" is a WWF trademark and that its use does not imply endorsement by WWF or ZSL. The same constant SHALL feed the catalog and `data.origin`. The module SHALL NOT declare a second `owid` entry.

#### Scenario: Single OWID entry

- **WHEN** the catalog is collected with every OWID-backed category
- **THEN** exactly one entry has id `owid`, its categories include `endangered-species` and its origins include the Living Planet Index origin, sorted by producer then title

#### Scenario: Both new providers are listed

- **WHEN** the catalog is collected
- **THEN** it also lists `gbif` and `world-bank`, each with category `endangered-species` and its origins

#### Scenario: Update is recorded only for fresh results

- **GIVEN** a snapshot served because OWID failed
- **WHEN** the endpoint answers
- **THEN** `recordProviderUpdate` was not called for that request
