## ADDED Requirements

### Requirement: Endangered species wire types

`packages/shared/src/lib/endangered-species.ts` SHALL export from the package root the endangered species wire types of the change design, with English doc comments on units, ordering, year alignment, the meaning of `null` ("not reported") and the fact that no total or percentage is carried. It SHALL export the runtime constants `IUCN_CATEGORY_CODES` (`LC`, `NT`, `VU`, `EN`, `CR`, `EW`, `EX`, `DD`, in that order), `SPECIES_GROUP_IDS` (`mammals`, `birds`, `amphibians`, `reptiles`, `fishes`, `insects`, `plants`, `fungi`, in that order) and `THREATENED_GROUP_IDS` (`mammals`, `birds`, `fish`, `plants`), and the types `IucnCategoryCode`, `IucnCategoryCounts`, `SpeciesGroupId`, `RedListGroup`, `RedListData`, `LivingPlanetIndexRegion`, `LivingPlanetIndexData`, `ThreatenedGroupId`, `ThreatenedCountry` and `ThreatenedByCountryData`.

#### Scenario: Types are importable from both apps

- **WHEN** `RedListData` is imported from `@eco-metrics/shared` in the API and the web app
- **THEN** both type-check

#### Scenario: Exported names and order

- **WHEN** the package root is inspected
- **THEN** it exports the three constants with the orders above and the nine types, and the shared coverage thresholds still hold

#### Scenario: Nulls are representable

- **WHEN** a type-level test builds a `ThreatenedCountry` with `plants: null` and a `LivingPlanetIndexRegion` with `null` entries
- **THEN** it type-checks

#### Scenario: Counts are never null

- **WHEN** a type-level test assigns `null` to an `IucnCategoryCounts` entry
- **THEN** it fails to type-check

#### Scenario: Envelope typing

- **WHEN** an `ApiResponse<RedListData>` with `meta` is declared
- **THEN** it type-checks
