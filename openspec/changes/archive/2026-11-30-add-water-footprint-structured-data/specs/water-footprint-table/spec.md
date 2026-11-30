## MODIFIED Requirements

### Requirement: Cross-methodology comparability note

A persistent note SHALL be visible on all breakpoints stating that entries are measured on different bases and that values with different water types are not directly comparable, under the heading "How to compare these values". It SHALL be styled and positioned consistently with the existing contextual-equivalents footnote.

This exists because the default sort is water footprint descending across the whole dataset, which places blue-water-only values (Poore & Nemecek) alongside green + blue + grey totals (Mekonnen & Hoekstra) and on-site alongside total life-cycle figures. The ordering is arithmetically correct and semantically misleading without the disclosure.

#### Scenario: Note is visible

- **WHEN** the data renders successfully
- **THEN** the comparability note is present on both the desktop and mobile layouts
