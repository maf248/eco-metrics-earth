## ADDED Requirements

### Requirement: Name-addressed grapher charts

`OwidClient` SHALL expose `getGrapherNamedSeries(slug, { tab?, entities, columns })` for charts where some entities have no OWID code (for example the regions of the Living Planet Index). It SHALL request the filtered CSV (`csvType=filtered`, `useColumnShortNames=true`, the optional `tab`) with `country` set to the entity names joined by `~`, parse it with the existing RFC 4180 parser, keep each row by its entity name whether or not its `code` is empty, and return per entity (in the order requested) its name, its ascending years and one `number | null` array per requested column, empty cells being `null`. Entity names SHALL be validated before any request against a strict pattern (letters, digits, spaces, hyphens, apostrophes and periods; at least one character; no `~`) and `OwidInvalidParameterError` SHALL be thrown, with no request sent, for an invalid name, an empty list or a duplicate. An entity missing from the response SHALL throw `OwidParseError`; a requested column missing from the header SHALL throw `OwidInvalidParameterError` listing the available columns. The result SHALL be cached under its own namespace and callers SHALL receive a copy. `getGrapherSeries`, `getGrapherDatedSeries` and `parseGrapherTable` SHALL stay unchanged, including skipping rows with an empty `code`.

#### Scenario: Entities without a code are returned

- **GIVEN** a CSV with rows for `World` (code `OWID_WRL`) and `Asia and Pacific` (empty code)
- **WHEN** `getGrapherNamedSeries` is called with both names
- **THEN** both entities are returned, each with its years and column arrays

#### Scenario: Request URL

- **WHEN** the method is called with the names `World` and `Asia and Pacific`
- **THEN** the request URL carries `country=World~Asia and Pacific` (URL-encoded) alongside `csvType=filtered` and `useColumnShortNames=true`

#### Scenario: Empty cells are null

- **GIVEN** a row with an empty `ci_low` cell
- **WHEN** the table is parsed
- **THEN** that entry is `null`

#### Scenario: Invalid name throws before any fetch

- **WHEN** the method is called with `World~Africa` as one name
- **THEN** it throws `OwidInvalidParameterError` and no request is made

#### Scenario: Missing entity

- **GIVEN** a response without one requested entity
- **WHEN** the method is called
- **THEN** it throws `OwidParseError`

#### Scenario: Existing behaviour is unchanged

- **GIVEN** the same CSV
- **WHEN** `getGrapherSeries` is called
- **THEN** the rows without a code are still skipped and the existing tests pass unmodified
