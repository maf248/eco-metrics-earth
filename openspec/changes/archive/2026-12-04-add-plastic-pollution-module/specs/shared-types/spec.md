## ADDED Requirements

### Requirement: Plastic pollution wire types

`packages/shared/src/lib/plastic-pollution.ts` SHALL export from the package root the plastic pollution wire types of the change design, with English doc comments on units (millions of tonnes for the OECD series, tonnes and kilograms per person for the countries), year alignment (index `i` is the year `startYear + i`), the meaning of `null` ("no value", never zero, in the countries payload only), the fact that `mismanaged` includes littered plastic, that the World series is the sum of the 15 regions, and that totals, shares, the funnel, ranks and class assignments are not carried. It SHALL export the runtime constants `PLASTIC_WORLD_REGION_ID` (`world`), `PLASTIC_REGION_IDS` (the 15 OECD codes, in the order of the payloads), `PLASTIC_FATE_IDS` (`recycled`, `incinerated`, `landfilled`, `mismanaged`, in stacking order) and `PLASTIC_SCENARIO_IDS` (`baseline`, `regional-action`, `global-ambition`, in that order), and the types `PlasticPublication`, `PlasticsUseData`, `PlasticApplication`, `PlasticWasteData`, `PlasticLeakageData`, `PlasticGarbagePatch`, `PlasticFloatingEstimate`, `PlasticCountriesData`, `PlasticCountryEntity`, `PlasticOutlookData` and `PlasticScenario`.

#### Scenario: Types are importable from both apps

- **WHEN** `PlasticOutlookData` is imported from `@eco-metrics/shared` in the API and the web app
- **THEN** both type-check

#### Scenario: Exported names and order

- **WHEN** the package root is inspected
- **THEN** it exports the four constants with the values and order above and the eleven types, and the shared coverage thresholds still hold

#### Scenario: Nulls are representable in the countries payload

- **WHEN** a type-level test builds a `PlasticCountryEntity` whose `total`, `perCapita` and `wastePerCapita` are `null`
- **THEN** it type-checks

#### Scenario: Bundled series are not nullable

- **WHEN** a type-level test assigns `null` to an entry of `PlasticWasteData` `recycled` or of a scenario's `leakage`
- **THEN** it fails to type-check

#### Scenario: Envelope typing

- **WHEN** an `ApiResponse<PlasticCountriesData>` with `meta` is declared
- **THEN** it type-checks
