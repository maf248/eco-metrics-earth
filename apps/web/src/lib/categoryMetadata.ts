import type { EcoCategory } from '@eco-metrics/shared';

import { getCategoryTitle } from './categoryTitle';

/**
 * Meta descriptions per category. Typed as a full record so adding a value to
 * `ECO_CATEGORIES` without its copy fails type-checking.
 *
 * A category without live data must say the data is coming and must not promise data
 * that is not there. When a category ships real data, its change replaces the
 * placeholder with copy describing the live content.
 */
export const CATEGORY_DESCRIPTIONS: Record<EcoCategory, string> = {
  'co2-emissions':
    'CO2 emissions by country since 1950: a world map and ranking of emissions per person, and yearly totals for every country. Data from Our World in Data.',
  'global-temperature':
    "Global temperature by country since 1940: how far each year's surface temperature is from the 1991–2020 average. Data from Our World in Data.",
  'air-quality':
    'Air pollution by country since 1998: PM2.5 against the WHO guideline, years of life lost, who improved and where it comes from. Data from SatPM and AQLI.',
  'waste-recycling':
    'Municipal waste by country: how much each generates per person, how much is recycled, composted or dumped, and projections to 2050. Data from the World Bank.',
  'endangered-species':
    'Endangered species: IUCN Red List counts by group, the Living Planet Index and threatened species by country. Data from GBIF, Our World in Data and World Bank.',
  deforestation:
    'Forest area by country since 1990, a map and ranking of forest change, and tree cover loss by cause. Data from FAO, Global Forest Watch and Our World in Data.',
  wildfires:
    'Wildfires by country: land burned each year since 2012, the year so far, what burns and the CO2 released. Data from GWIS via Our World in Data.',
  'ocean-health':
    'Ocean health data: daily sea surface temperature and its record, ocean heat content, sea level and ocean pH. Data from Copernicus, NOAA and Our World in Data.',
  reforestation:
    'Reforestation data: planted vs natural forest, forest expansion by country, restoration pledges and mangroves. Data from FAO, Our World in Data and GMW.',
  'glacier-melting':
    'Glacier melting data: global ice loss since 2000, losses by region, reference glaciers since 1970 and daily sea ice. Data from WGMS, GlaMBIE and NSIDC.',
  'plastic-pollution':
    'Plastic pollution data: use, waste fate, leakage into rivers and the ocean, pollution by country and the 2060 outlook. Data from OECD and Our World in Data.',
  'energy-sources':
    'Electricity mix by country since 2000: coal, gas, oil, nuclear, hydro, wind, solar and bioenergy, as a share and in TWh. Data from Our World in Data.',
  'water-footprint':
    'Water footprint of food and products: how many liters of green, blue and grey water it takes to produce what we eat and use. Source-cited data.',
};

/**
 * Keyword-bearing page `<title>` overrides for the categories with live data.
 * Kept apart from `getCategoryTitle`, which also drives the `<h1>` and nav
 * labels and must stay short (e.g. `Water Footprint`).
 */
const METADATA_TITLE_OVERRIDES: Partial<Record<EcoCategory, string>> = {
  'air-quality': 'Air Pollution by Country (PM2.5)',
  'waste-recycling': 'Waste Generation & Recycling by Country',
  'co2-emissions': 'CO2 Emissions by Country',
  'global-temperature': 'Global Temperature Anomalies by Country',
  'ocean-health': 'Ocean Temperature, Sea Level & pH Data',
  'glacier-melting': 'Glacier Melting & Sea Ice Data',
  'plastic-pollution': 'Plastic Pollution & Ocean Plastic Data',
  'energy-sources': 'Electricity Mix by Country',
  deforestation: 'Forest Area & Tree Cover Loss by Country',
  wildfires: 'Wildfire Area Burned by Country',
  reforestation: 'Reforestation Data by Country',
  'endangered-species': 'Endangered Species & IUCN Red List Data',
  'water-footprint': 'Water Footprint of Food & Products',
};

export function getCategoryMetadataTitle(category: EcoCategory): string {
  return METADATA_TITLE_OVERRIDES[category] ?? getCategoryTitle(category);
}
