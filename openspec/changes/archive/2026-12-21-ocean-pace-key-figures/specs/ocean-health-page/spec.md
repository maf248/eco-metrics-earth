## ADDED Requirements

### Requirement: A key figure shows that the sea level rise is speeding up

The panel SHALL show, as its own figure derived from the sea level payload, the average rise per year in the first ten and in the last ten complete years of the record, with both periods, and the acceleration as a plain sentence. Each pace SHALL be the least-squares slope of the yearly averages, and the acceleration twice the quadratic coefficient of a least-squares parabola over every complete year. The unit `mm/year²` SHALL NOT appear.

#### Scenario: The rise is speeding up

- **GIVEN** the paces are 2.68 mm per year in 1993–2002 and 3.65 in 2015–2024, and the acceleration is 0.077 mm per year each year
- **WHEN** the key figures render
- **THEN** the figure is labelled "Sea level is rising faster" and shows `2.7 → 3.7` as its value and, under it, "mm per year, 1993–2002 compared with 2015–2024" and "Each year the sea rises about 0.08 mm faster than the year before."
- **AND** assistive technology reads the value as "from 2.7 to 3.7"
- **AND** its source is the NOAA Laboratory for Satellite Altimetry

#### Scenario: The rise is not speeding up

- **GIVEN** the earlier pace is not above zero, the later one is not higher than it, or the acceleration is not above zero, at the decimals shown
- **WHEN** the page renders
- **THEN** neither this figure nor its sentence in the sea level section is shown, and the sea level rise figure is

#### Scenario: Not enough complete years

- **GIVEN** the first ten and the last ten calendar years between the first and the last complete year overlap, or one of those years is not complete
- **WHEN** the page renders
- **THEN** neither this figure nor its sentence is shown

### Requirement: A key figure compares the pace of ocean heating

The panel SHALL show, as its own figure derived from the NOAA series at 0–2000 m of the ocean heat payload, how many times as fast the ocean has gained heat since 2005 as from the first year of that series to 2005, as the largest whole number the ratio exceeds, and the year with the most heat. It SHALL NOT show an energy unit.

#### Scenario: Heating more than twice as fast

- **GIVEN** the NOAA series is −10.17 in 1957, 10.17 in 2005 and 32.53 in 2025, its last and highest value
- **WHEN** the key figures render
- **THEN** the figure is labelled "Ocean heat is building up faster", shows `Over 2×` as its value and, under it, "Since 2005 the ocean has gained heat more than twice as fast as in 1957–2005." and "2025 holds the most heat on record."
- **AND** its source is the NOAA National Centers for Environmental Information, via Our World in Data

#### Scenario: Heating more than three times as fast

- **GIVEN** the ratio is 3.4
- **WHEN** the page renders
- **THEN** the figure shows `Over 3×`, and its text and the sentence of the section say "more than 3 times as fast"

#### Scenario: The last year is not the highest

- **GIVEN** the highest value of the series is in 2024 and the last one in 2025
- **WHEN** the key figures render
- **THEN** the figure names 2024 as the year with the most heat on record

#### Scenario: The comparison cannot be made

- **GIVEN** the NOAA series or its credit is missing, the series has no value in 2005 or no later one, did not rise before 2005, or the ratio is not above 2
- **WHEN** the page renders
- **THEN** neither this figure nor its sentence in the ocean heat section is shown

### Requirement: The sections repeat the pace in one sentence

The sea level section and the ocean heat section SHALL each state the pace of their key figure in one short sentence, with the same values as the panel.

#### Scenario: Sea level sentence

- **GIVEN** the sea level pace figure is shown
- **WHEN** the sea level section renders
- **THEN** it says "The rise is speeding up: from 2.7 mm per year in 1993–2002 to 3.7 mm per year in 2015–2024."

#### Scenario: Ocean heat sentence

- **GIVEN** the ocean heat figure is shown
- **WHEN** the ocean heat section renders with either depth selected
- **THEN** it says that, down to 2,000 m, NOAA's data show the ocean gaining heat more than twice as fast since 2005 as in 1957–2005

### Requirement: The key figures fit narrow columns

No key figure SHALL overflow its column: the large value stays on one line, so it holds only the number, and units and periods go on the lines under it.

#### Scenario: Phone and two-column layouts

- **WHEN** the panel renders at 360 px and at 640 px, where it changes to two columns
- **THEN** every value fits inside its figure and the page has no horizontal scroll

## MODIFIED Requirements

### Requirement: Key figures show ocean warming, sea level rise and acidity

After the daily SST figure the panel SHALL show, as server-rendered text derived from each section's payload, the ocean warming, the sea level rise and the acidity among its headline figures, each naming its period and its source.

#### Scenario: Ocean warming

- **GIVEN** the World anomaly is `+1.10` in 2025, the last year, and the highest World anomaly is `+1.21` in 2024
- **WHEN** the key figures render
- **THEN** the figure shows `+1.10 °C` in 2025 against the 1861–1890 average, and "Warmest year: 2024 (+1.21 °C)"
- **AND** when the last year is itself the highest, the second line says it is the warmest year since the first year of the series

#### Scenario: Sea level rise

- **GIVEN** 1993 is the first complete year, with an average of −19.26 mm, and 2024 the last one, with 81.86 mm
- **WHEN** the key figures render
- **THEN** the figure shows `+10 cm` (the change rounded to whole centimetres), the 1993 average to the 2024 average, and the published trend
- **AND** with fewer than two complete years the sea level figure is left out

#### Scenario: Ocean acidity

- **GIVEN** the first yearly pH average is 8.109 (1989) and the latest is 8.042 (2024)
- **WHEN** the key figures render
- **THEN** the figure shows `+17%` (the change in hydrogen ion concentration, `10^(first − latest) − 1`, rounded to a whole percent), pH 8.11 to 8.04, 1989–2024, at Hawaii
- **AND** a pH that rose shows a negative percentage and says "less acidic"

#### Scenario: Each figure names its source

- **WHEN** the key figures render
- **THEN** each figure ends with its source: Copernicus Climate Pulse, the Met Office Hadley Centre via Our World in Data, the NOAA National Centers for Environmental Information via Our World in Data (ocean heat), the NOAA Laboratory for Satellite Altimetry (both sea level figures), and the Hawaii Ocean Time-series via Our World in Data

### Requirement: Each section degrades independently

Each section SHALL render through `ProviderBackedContent` under its own heading, so a provider outage shows the stale notice or the unavailable state for that section only. A section whose read fails for any other reason SHALL be hidden entirely (see `category-page-registry`).

#### Scenario: One provider unavailable

- **GIVEN** the NOAA LSA read resolves `provider-unavailable` and the others resolve data
- **WHEN** the page renders
- **THEN** the sea level section shows the unavailable state naming NOAA Laboratory for Satellite Altimetry under its heading
- **AND** the other sections and the key figures render normally and the page does not throw

#### Scenario: Copernicus unavailable

- **GIVEN** the Copernicus read resolves `provider-unavailable`
- **WHEN** the page renders
- **THEN** the daily chart's slot shows one unavailable state and no daily chart section is rendered
- **AND** the key figures panel shows the other five figures and the other four sections render

#### Scenario: Stale section

- **GIVEN** the OWID anomaly payload is stale and 14 days old
- **WHEN** the page renders
- **THEN** the stale notice appears above that section only

#### Scenario: Copernicus freshness override

- **GIVEN** a stale Copernicus payload 3 days old
- **WHEN** the page renders
- **THEN** the stale notice appears once above the daily chart (silent threshold of 2 days), and the SST figure still names its own date

#### Scenario: Our own BFF failing still throws

- **GIVEN** every section read fails for a reason other than a provider outage
- **WHEN** the page loads
- **THEN** the error propagates as in every other category

#### Scenario: One section read fails

- **GIVEN** the sea level read rejects for a reason other than a provider outage and the others resolve data
- **WHEN** the page renders
- **THEN** no sea level section (heading or content) and neither of the two sea level key figures is rendered
- **AND** the other sections and figures render normally and the page does not throw

#### Scenario: Healthy providers show no degraded UI

- **WHEN** the page renders with all payloads fresh
- **THEN** no `stale-data-notice` and no `data-unavailable` element exists

### Requirement: The key figures panel shows only the figures with data

The panel SHALL sit between the intro and the daily chart and show the figures of every section whose payload is shown (fresh or under a stale notice), in the order SST, warming, ocean heat, sea level rise, sea level pace, acidity; it SHALL NOT be rendered when no figure is available.

#### Scenario: One provider unavailable

- **GIVEN** the NOAA LSA section is unavailable
- **WHEN** the page renders
- **THEN** the panel shows the other four figures and neither of the two sea level figures

#### Scenario: Every provider unavailable

- **GIVEN** every section is unavailable
- **WHEN** the page renders
- **THEN** no key figures panel is rendered

#### Scenario: One-sentence intro

- **WHEN** the page renders
- **THEN** the intro is one sentence listing the daily sea surface temperature and the ocean's annual warming, stored heat, sea level and pH

### Requirement: Each key figure states its method

Every figure of the key figures panel SHALL carry a one-line note on how it is calculated, as server-rendered text between its lines and its source.

#### Scenario: One note per figure

- **GIVEN** the five sections have data
- **WHEN** the key figures render
- **THEN** the daily figure says its anomaly compares the day with the average of the same calendar day
- **AND** the warming figure says it is an annual average against the pre-industrial reference period of the dataset
- **AND** the sea level figure says it uses the first and last complete years of satellite data with the annual signal removed
- **AND** the sea level pace figure says it is calculated by this site from NOAA's satellite data
- **AND** the ocean heat figure says it compares the average yearly heat gain down to 2,000 m and that values before 2005 are five-year averages
- **AND** the acidity figure says it is the change in hydrogen ion concentration

#### Scenario: Note of the trend comes from the payload

- **GIVEN** `trend.note` is `no glacial isostatic adjustment correction`
- **WHEN** the sea level figure renders
- **THEN** its note contains that text
