## MODIFIED Requirements

### Requirement: The intro sentence is derived from the waste payload

The page SHALL open with one two-sentence paragraph built from the `waste` payload, never hard-coded: "Of the plastic we throw away, less than 1 tonne in 10 is recycled. The rest is buried, burned or leaked into nature, and some of it reaches the ocean." The recycled share SHALL be the world recycled waste of the last year divided by the world total of the four fates; below 10% the first clause reads "less than 1 tonne in 10 is recycled", otherwise "{N}% is recycled" with the whole percent. With no shown `waste` payload no intro SHALL be rendered.

#### Scenario: Under a tenth

- **GIVEN** the real `waste` payload (recycled 32.8 of 353.3 Mt in 2019)
- **WHEN** the intro is built
- **THEN** it reads "Of the plastic we throw away, less than 1 tonne in 10 is recycled. The rest is buried, burned or leaked into nature, and some of it reaches the ocean."

#### Scenario: A tenth or more

- **GIVEN** a payload whose last year recycles 12.4%
- **WHEN** the intro is built
- **THEN** its first clause reads "Of the plastic we throw away, 12% is recycled."

#### Scenario: No waste payload

- **GIVEN** no shown `waste` payload
- **WHEN** the page renders
- **THEN** no intro paragraph is rendered
