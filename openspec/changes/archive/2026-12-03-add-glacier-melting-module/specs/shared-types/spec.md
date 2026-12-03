## ADDED Requirements

### Requirement: Glacier melting wire types

`packages/shared/src/lib/glacier-melting.ts` SHALL export from the package root the glacier melting wire types of the change design, with English doc comments on units, year alignment (index `i` is the year `startYear + i`), the 366-slot calendar-day alignment of the sea ice series, the meaning of `null` ("no observation", never zero) and the fact that cumulative sums, sea level equivalents, regional totals and percent changes are not carried. It SHALL export the runtime constants `GLACIER_GT_PER_MM_SEA_LEVEL` (362, gigatonnes of glacier mass per millimetre of sea level rise), `ICE_TO_WATER_RATIO` (0.9, the density of ice relative to water used to turn metres of water equivalent into metres of ice) and `SEA_ICE_HEMISPHERE_IDS` (`arctic`, `antarctic`, in that order), and the types `GlacierPublication`, `GlacierGlobalMassChangeData`, `GlacierRegion`, `GlacierRegionsData`, `ReferenceGlaciersData`, `SeaIceHemisphereId`, `SeaIceDay`, `SeaIceHemisphere` and `SeaIceData`.

#### Scenario: Types are importable from both apps

- **WHEN** `SeaIceData` is imported from `@eco-metrics/shared` in the API and the web app
- **THEN** both type-check

#### Scenario: Exported names and order

- **WHEN** the package root is inspected
- **THEN** it exports the three constants with the values and order above and the nine types, and the shared coverage thresholds still hold

#### Scenario: Nulls are representable in the sea ice series

- **WHEN** a type-level test builds a `SeaIceHemisphere` whose `years[].values` and `climatology` contain `null`
- **THEN** it type-checks

#### Scenario: Static and live reads are not nullable

- **WHEN** a type-level test assigns `null` to an entry of `ReferenceGlaciersData.annual` or of `GlacierGlobalMassChangeData.gt`
- **THEN** it fails to type-check

#### Scenario: Envelope typing

- **WHEN** an `ApiResponse<ReferenceGlaciersData>` with `meta` is declared
- **THEN** it type-checks
