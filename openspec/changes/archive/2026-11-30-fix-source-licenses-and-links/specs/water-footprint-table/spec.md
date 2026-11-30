## MODIFIED Requirements

### Requirement: Water type surfaced per product

Every product row and card SHALL display its measurement scope, rendered from `waterFootprintWaterTypeLabels[product.waterType]` (`'Blue water'`, `'Green + blue'`, `'Green + blue + grey'`, `'Life cycle (on-site)'`, `'Life cycle (total)'`). On desktop this is a "Water type" column; on mobile it is its own line in the card. The column SHALL NOT be sortable — name and water footprint remain the only sort keys.

#### Scenario: Water type on desktop

- **WHEN** the table renders
- **THEN** a "Water type" `columnheader` is present and every row shows its label

#### Scenario: Water type on mobile

- **WHEN** the card list renders
- **THEN** every card shows its water-type label

#### Scenario: Water type is not a sort key

- **WHEN** the user inspects the column headers
- **THEN** only "Product" and "Water footprint" expose sort buttons
