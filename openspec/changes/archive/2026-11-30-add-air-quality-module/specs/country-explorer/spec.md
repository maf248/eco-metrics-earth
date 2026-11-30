## MODIFIED Requirements

### Requirement: A generic country explorer shell owns the selection and the layout

`apps/web/src/components/CountryExplorer.tsx` (a Client Component) SHALL accept `heading`, `entities` (any array of objects with `code`, `name` and `iso2`), an optional `intro` node under the heading, an optional `controls` node and a render function `children(entity)`. It SHALL own the selected-code state (default `OWID_WRL`, falling back to the first entity when the code is absent) unless the caller controls it with `code` and `onCodeChange`, render the bordered card section labelled by its `h2`, the `CountryCombobox` (label "Country") and the `controls` slot on one responsive row, and then render `children(entity)` for the selected entity. It SHALL NOT fetch, read or write the URL, history or storage, and SHALL NOT know any category. Chart title, chart, live region, attribution and table are supplied by the caller through `children`.

#### Scenario: Default selection is World

- **GIVEN** entities including `OWID_WRL`
- **WHEN** the shell renders
- **THEN** `children` receives the World entity and the combobox shows "World"

#### Scenario: Changing the country re-renders the children

- **WHEN** the user selects Argentina
- **THEN** `children` is called with the Argentina entity and no request is made

#### Scenario: Controls slot

- **GIVEN** a `controls` node
- **WHEN** the shell renders
- **THEN** the node is rendered on the same row as the combobox

#### Scenario: No URL state

- **WHEN** the selection changes
- **THEN** `location` and `history` are unchanged

#### Scenario: Controlled selection

- **GIVEN** `code` and `onCodeChange`
- **WHEN** the user selects Argentina
- **THEN** `onCodeChange` is called with `ARG` and the shown entity is the one of `code`
