# Design

## Context

Both figures are pure functions over payloads the page already receives, next to `deriveSeaLevelRise` in `lib/oceanHealthKeyFigures.ts`. NOAA publishes a trend in the sea level file but no acceleration, so the site calculates it and the note says so.

Values with the data published on 21 Dec 2026: sea level 2.68 mm/year in 1993–2002, 3.65 in 2015–2024, acceleration 0.077 mm/year²; ocean heat 0.42 per year in 1957–2005 and 1.12 in 2005–2025 (10²² J), 2.6 times.

## Decisions

- **Sea level pace.** Input: the averages of the complete calendar years `deriveSeaLevelRise` already uses. Each pace is the slope of a least-squares line over ten consecutive complete years, the first ten and the last ten of the record, which must not overlap. A slope over ten years depends less on one odd year than a difference of two.
- **Acceleration.** Twice the quadratic coefficient of a least-squares parabola over every complete year, the usual method, with years centred on their mean for numerical stability. It is shown with two decimals and as a sentence, never as `mm/year²`.
- **Ocean heat.** The NOAA series at 0–2000 m, the only source that continues after 2020 and the deeper of the two layers. The pace of each period is the change between its end years divided by its length.
- **The split year is 2005**, a named constant: NOAA's 0–2000 m yearly file starts in 2005, and the earlier values are five-year averages. The note tells the reader.
- **"Over N×" rounds down.** The ratio is 2.6 with a split in 2005, and between 2.1 and 2.6 with a split in any year from 2003 to 2007 and an end in 2024 or 2025, so the figure states only the whole number it exceeds. The text says "twice" for 2 and "N times" above it. Below "over 2×" the figure is left out.
- **"As fast", not "faster".** "2× faster" can be read as three times the pace.
- **The claims are conditional.** The sea level figure needs, after rounding, a sea that was already rising, a higher later pace and a positive acceleration; the heat figure needs a positive pace before 2005. Otherwise neither the figure nor the sentence is rendered, so the copy cannot contradict new data.
- **Short values.** The value line does not wrap: in bold system text "2.7 → 3.7 mm per year" is 378 px wide at the phone size and "Over 2× as fast" 313 px at the size used from 640 px, wider than their columns. The value is only the number ("2.7 → 3.7", "Over 2×") and the unit opens the next line.
- **The arrow is hidden from assistive technology**, which gets "from 2.7 to 3.7" as visually hidden text.
- **No experimental label in the panel.** The section already shows NOAA's disclaimer under its chart, and the existing sea level figure follows the same rule.
- **Source line of the heat figure**: the NOAA origin of the payload, via Our World in Data.
- **The sentences reuse the derived values**, so panel and sections cannot disagree. The heat sentence names its depth and source because it stays the same when the depth toggle changes.

## Risks / Trade-offs

- The sea level file ended in February 2025 and NOAA labels it for experimental use → the figure names its years, and the section keeps its end note and the disclaimer. Another published series (University of Colorado, to 2026) gives 2.8 and 3.8 mm per year, so the message does not depend on this file.
- The first years of satellite data (TOPEX, 1993–1998) may have an instrument drift; Copernicus leaves them out of its trend → the acceleration without them is higher (0.095), and it stays between 0.070 and 0.088 when any single year is dropped, so the claim does not rest on them.
- NOAA does not correct for glacial isostatic adjustment → it is a constant rate, so it moves both paces by the same amount and leaves the acceleration unchanged.
- A year that loses a month of data inside either ten-year window hides the figure → preferred to comparing unequal periods.
- With the complete E2E fixture all five missions have values, so the E2E check that a mission without values is dropped goes away → an API unit test covers it.
- Six figures make the panel taller on phones → the texts stay at two short lines and a note.
