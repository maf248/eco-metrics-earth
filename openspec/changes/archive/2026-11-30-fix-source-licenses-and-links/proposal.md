# Proposal: Fix source licenses and links

## Why

A review of every data source on 30 Nov 2026 found one license declared wider than its producer allows (Living Planet Index), one stated without support (Hawaii Ocean Time-series), dead or moved links, and four water footprint entries that cite the wrong publication or name the wrong product.

## What Changes

- Living Planet Index: CC BY-SA 4.0, the producers' license for published trends, with their page as URL.
- Hawaii Ocean Time-series: "Free and open access" and the notice its data page asks for.
- Links: EPA ocean heat (official archived copy), NOAA ocean heat license, World Bank catalog, ERA5, Water Footprint Network and Two Sides (archived copy).
- Water footprint: "Cotton (lint)" becomes "Cotton (seed cotton)", the product its figure measures; leather, shoes and paper cite the reports that hold their figures. No figure changes and no entry is removed.
- New water type `green-blue` for the three entries whose study counts no grey water (coffee, shoes, paper), explained in the page note.

## Capabilities

### Modified Capabilities

- `endangered-species-api`: license and URL of the Living Planet Index origin.
- `data-sources-api`: the water footprint dataset lists 17 publications.
- `water-footprint-api-data` and `water-footprint-table`: the `green-blue` water type and its label.
- `global-temperature-api`: URL of the ERA5 origin.

## Impact

Credits shown on the endangered species, ocean health, waste, water footprint and data sources pages. No endpoint changes; `WaterFootprintWaterType` gains one member.
